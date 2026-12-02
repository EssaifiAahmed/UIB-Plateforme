import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreatePaiementDto } from "./dto/create-paiement.dto";
import { UpdatePaiementDto } from "./dto/update-paiement.dto";

@Injectable()
export class PaiementsService {
  private readonly logger = new Logger(PaiementsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePaiementDto, personneId?: number) {
    await this.ensurePaymentValidationColumns();
    return this.prisma.$transaction(async (tx) => {
      const [dossier, currentAgent] = await Promise.all([
        tx.dossierFinancier.findUnique({ where: { id_dossier: dto.dossier_id } }),
        dto.agent_finance_id
          ? tx.agentFinance.findUnique({ where: { id_agent_fin: dto.agent_finance_id } })
          : personneId
            ? tx.agentFinance.findUnique({ where: { personne_id: personneId } })
            : tx.agentFinance.findFirst(),
      ]);

      if (!dossier) throw new BadRequestException(`Dossier financier #${dto.dossier_id} introuvable.`);
      if (!currentAgent) throw new BadRequestException("Agent finance introuvable pour l'utilisateur connecté.");

      if (dto.reference) {
        const existingRef = await tx.paiement.findUnique({ where: { reference: dto.reference } });
        if (existingRef) {
          throw new ConflictException(`La référence ${dto.reference} existe déjà.`);
        }
      }

      this.logger.log(`Création d'un paiement pour le dossier #${dto.dossier_id}`);
      const paiement = await tx.paiement.create({
        data: {
          dossier_id: dto.dossier_id,
          agent_finance_id: currentAgent.id_agent_fin,
          montant: dto.montant,
          mode_paiement: dto.mode_paiement ?? "CASH",
          reference: dto.reference,
          recu_url: dto.recu_url,
        },
      });

      // Business Rule: Update DossierFinancier status
      await this.updateDossierStatus(tx, dto.dossier_id);
      await tx.$executeRaw`
        UPDATE "Paiement"
        SET statut_validation = 'VALIDE'
        WHERE id_paiement = ${paiement.id_paiement}
      `;

      return paiement;
    });
  }

  async findAll(page: number, limit: number) {
    await this.ensurePaymentValidationColumns();
    const safePage = Number.isFinite(Number(page)) && Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Number(limit) : 20;
    const skip = (safePage - 1) * safeLimit;

    const [data, total] = await Promise.all([
      this.prisma.paiement.findMany({
        skip,
        take: safeLimit,
        orderBy: { date_paiement: "desc" },
        include: {
          dossier: {
            include: {
              etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
            },
          },
          agent_finance: { include: { personne: { select: { nom: true, prenom: true } } } },
        },
      }),
      this.prisma.paiement.count(),
    ]);

    return {
      data,
      meta: { total, page: safePage, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) },
    };
  }

  async findOne(id: number) {
    await this.ensurePaymentValidationColumns();
    const paiement = await this.prisma.paiement.findUnique({
      where: { id_paiement: id },
      include: {
        dossier: {
          include: {
            etudiant: { include: { personne: true } },
            annee: true,
          },
        },
        agent_finance: { include: { personne: true } },
      },
    });

    if (!paiement) {
      throw new NotFoundException(`Paiement #${id} introuvable`);
    }

    return paiement;
  }

  async update(id: number, dto: UpdatePaiementDto) {
    await this.ensurePaymentValidationColumns();
    await this.findOne(id);

    if (dto.dossier_id) {
      const dossier = await this.prisma.dossierFinancier.findUnique({ where: { id_dossier: dto.dossier_id } });
      if (!dossier) throw new BadRequestException(`Dossier financier #${dto.dossier_id} introuvable.`);
    }

    if (dto.agent_finance_id) {
      const agent = await this.prisma.agentFinance.findUnique({ where: { id_agent_fin: dto.agent_finance_id } });
      if (!agent) throw new BadRequestException(`Agent finance #${dto.agent_finance_id} introuvable.`);
    }

    if (dto.reference) {
      const existingRef = await this.prisma.paiement.findFirst({
        where: { reference: dto.reference, id_paiement: { not: id } },
      });
      if (existingRef) {
        throw new ConflictException(`La référence ${dto.reference} existe déjà.`);
      }
    }

    this.logger.log(`Mise à jour du paiement #${id}`);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.paiement.update({
        where: { id_paiement: id },
        data: {
          ...(dto.dossier_id !== undefined && { dossier_id: dto.dossier_id }),
          ...(dto.agent_finance_id !== undefined && { agent_finance_id: dto.agent_finance_id }),
          ...(dto.montant !== undefined && { montant: dto.montant }),
          ...(dto.mode_paiement !== undefined && { mode_paiement: dto.mode_paiement }),
          ...(dto.reference !== undefined && { reference: dto.reference }),
          ...(dto.recu_url !== undefined && { recu_url: dto.recu_url }),
        },
      });
      await this.updateDossierStatus(tx, updated.dossier_id);
      return updated;
    });
  }

  async remove(id: number) {
    await this.ensurePaymentValidationColumns();
    const paiement = await this.findOne(id);

    this.logger.log(`Suppression du paiement #${id}`);
    return this.prisma.$transaction(async (tx) => {
      const removed = await tx.paiement.delete({ where: { id_paiement: id } });
      await this.updateDossierStatus(tx, paiement.dossier_id);
      return removed;
    });
  }

  private async updateDossierStatus(tx: any, dossierId: number) {
    await this.ensurePaymentValidationColumns(tx);
    const dossier = await tx.dossierFinancier.findUnique({
      where: { id_dossier: dossierId },
    });
    if (!dossier) return;

    const allPaiements = await tx.paiement.findMany({
      where: { dossier_id: dossierId, annule: false },
    });
    const paymentIds = allPaiements.map((p: any) => p.id_paiement);
    const statuses = paymentIds.length
      ? await tx.$queryRaw<any[]>`
          SELECT id_paiement, statut_validation
          FROM "Paiement"
          WHERE id_paiement = ANY(${paymentIds})
        `
      : [];
    const statusByPayment = new Map(statuses.map((row: any) => [row.id_paiement, row.statut_validation || "VALIDE"]));
    const totalPaye = allPaiements.reduce((acc: number, p: any) => {
      return statusByPayment.get(p.id_paiement) === "EN_ATTENTE" || statusByPayment.get(p.id_paiement) === "REFUSE"
        ? acc
        : acc + Number(p.montant);
    }, 0);
    const montantNet = Number(dossier.montant_net);

    let newStatus = "EN_ATTENTE";
    if (totalPaye >= montantNet) newStatus = "SOLDE";
    else if (totalPaye > 0) newStatus = "PARTIELLEMENT_PAYE";

    await tx.dossierFinancier.update({
      where: { id_dossier: dossierId },
      data: { statut: newStatus as any },
    });
  }

  private async ensurePaymentValidationColumns(client: any = this.prisma) {
    await client.$executeRaw`
      ALTER TABLE "Paiement"
        ADD COLUMN IF NOT EXISTS statut_validation TEXT NOT NULL DEFAULT 'VALIDE',
        ADD COLUMN IF NOT EXISTS motif_validation TEXT
    `;
  }
}
