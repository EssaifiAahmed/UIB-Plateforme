import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDossierFinancierDto } from "./dto/create-dossier-financier.dto";
import { UpdateDossierFinancierDto } from "./dto/update-dossier-financier.dto";

@Injectable()
export class DossiersFinanciersService {
  private readonly logger = new Logger(DossiersFinanciersService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDossierFinancierDto) {
    const [etudiant, annee] = await Promise.all([
      this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
    ]);

    if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);

    if (dto.bourse_id) {
      const bourse = await this.prisma.bourse.findUnique({ where: { id_bourse: dto.bourse_id } });
      if (!bourse) throw new BadRequestException(`Bourse #${dto.bourse_id} introuvable.`);
    }

    const existing = await this.prisma.dossierFinancier.findUnique({
      where: {
        etudiant_id_annee_id: {
          etudiant_id: dto.etudiant_id,
          annee_id: dto.annee_id,
        },
      },
    });

    if (existing) {
      throw new ConflictException("Un dossier financier existe déjà pour cet étudiant et cette année.");
    }

    this.logger.log(`Création d'un dossier financier pour l'étudiant #${dto.etudiant_id}`);
    return this.prisma.dossierFinancier.create({
      data: {
        etudiant_id: dto.etudiant_id,
        annee_id: dto.annee_id,
        bourse_id: dto.bourse_id,
        montant_total: dto.montant_total,
        montant_bourse: dto.montant_bourse ?? 0,
        montant_net: dto.montant_net,
        statut: dto.statut ?? "EN_ATTENTE",
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.dossierFinancier.findMany({
        skip,
        take: limit,
        orderBy: { id_dossier: "desc" },
        include: {
          etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
          annee: { select: { libelle: true } },
          paiements: { orderBy: { date_paiement: "desc" } },
          _count: { select: { paiements: true } },
        },
      }),
      this.prisma.dossierFinancier.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const dossier = await this.prisma.dossierFinancier.findUnique({
      where: { id_dossier: id },
      include: {
        etudiant: { include: { personne: true } },
        annee: true,
        bourse: true,
        paiements: {
          include: {
            agent_finance: { include: { personne: { select: { nom: true, prenom: true } } } },
          },
          orderBy: { date_paiement: "desc" },
        },
      },
    });

    if (!dossier) {
      throw new NotFoundException(`Dossier financier #${id} introuvable`);
    }

    return dossier;
  }

  async update(id: number, dto: UpdateDossierFinancierDto) {
    await this.findOne(id);

    if (dto.etudiant_id) {
      const etudiant = await this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } });
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    }

    if (dto.annee_id) {
      const annee = await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } });
      if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    }

    if (dto.bourse_id) {
      const bourse = await this.prisma.bourse.findUnique({ where: { id_bourse: dto.bourse_id } });
      if (!bourse) throw new BadRequestException(`Bourse #${dto.bourse_id} introuvable.`);
    }

    this.logger.log(`Mise à jour du dossier financier #${id}`);
    return this.prisma.dossierFinancier.update({
      where: { id_dossier: id },
      data: {
        ...(dto.etudiant_id !== undefined && { etudiant_id: dto.etudiant_id }),
        ...(dto.annee_id !== undefined && { annee_id: dto.annee_id }),
        ...(dto.bourse_id !== undefined && { bourse_id: dto.bourse_id }),
        ...(dto.montant_total !== undefined && { montant_total: dto.montant_total }),
        ...(dto.montant_bourse !== undefined && { montant_bourse: dto.montant_bourse }),
        ...(dto.montant_net !== undefined && { montant_net: dto.montant_net }),
        ...(dto.statut !== undefined && { statut: dto.statut }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du dossier financier #${id}`);
    return this.prisma.dossierFinancier.delete({ where: { id_dossier: id } });
  }
}
