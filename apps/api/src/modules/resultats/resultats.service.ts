import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateResultatDto } from "./dto/create-resultat.dto";
import { UpdateResultatDto } from "./dto/update-resultat.dto";


@Injectable()
export class ResultatsService {
  private readonly logger = new Logger(ResultatsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateResultatDto) {
    const [etudiant, deliberation] = await Promise.all([
      this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } }),
      this.prisma.deliberation.findUnique({ where: { id_deliberation: dto.deliberation_id } }),
    ]);

    if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    if (!deliberation) throw new BadRequestException(`Délibération #${dto.deliberation_id} introuvable.`);

    // Check composite unique: one result per student per deliberation
    const existing = await this.prisma.resultat.findUnique({
      where: {
        etudiant_id_deliberation_id: {
          etudiant_id: dto.etudiant_id,
          deliberation_id: dto.deliberation_id,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        "Cet étudiant a déjà un résultat pour cette délibération.",
      );
    }

    this.logger.log(`Enregistrement du résultat pour Étudiant #${dto.etudiant_id}`);
    return this.prisma.resultat.create({
      data: {
        etudiant_id: dto.etudiant_id,
        deliberation_id: dto.deliberation_id,
        moyenne_s1: dto.moyenne_s1,
        moyenne_s2: dto.moyenne_s2,
        moyenne_annuelle: dto.moyenne_annuelle,
        decision: dto.decision,
        mention: dto.mention,
        est_compense: dto.est_compense ?? false,
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.resultat.findMany({
        skip,
        take: limit,
        orderBy: { id_resultat: "desc" },
        include: {
          etudiant: {
            include: { personne: { select: { nom: true, prenom: true } } },
          },
          deliberation: {
            select: { semestre: true, annee: { select: { libelle: true } } },
          },
        },
      }),
      this.prisma.resultat.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByEtudiant(etudiantId: number) {
    return this.prisma.resultat.findMany({
      where: { etudiant_id: etudiantId },
      include: {
        deliberation: {
          include: {
            annee: { select: { libelle: true } },
            filiere: { select: { nom: true, code: true } },
            niveau: { select: { nom: true } },
          },
        },
      },
      orderBy: { deliberation_id: "desc" },
    });
  }

  async findOne(id: number) {
    const resultat = await this.prisma.resultat.findUnique({
      where: { id_resultat: id },
      include: {
        etudiant: { include: { personne: true } },
        deliberation: {
          include: { annee: true, filiere: true, niveau: true },
        },
      },
    });

    if (!resultat) {
      throw new NotFoundException(`Résultat #${id} introuvable`);
    }

    return resultat;
  }

  async update(id: number, dto: UpdateResultatDto) {
    await this.findOne(id);

    this.logger.log(`Mise à jour du résultat #${id}`);
    return this.prisma.resultat.update({
      where: { id_resultat: id },
      data: {
        ...(dto.moyenne_s1 !== undefined && { moyenne_s1: dto.moyenne_s1 }),
        ...(dto.moyenne_s2 !== undefined && { moyenne_s2: dto.moyenne_s2 }),
        ...(dto.moyenne_annuelle !== undefined && { moyenne_annuelle: dto.moyenne_annuelle }),
        ...(dto.decision !== undefined && { decision: dto.decision }),
        ...(dto.mention !== undefined && { mention: dto.mention }),
        ...(dto.est_compense !== undefined && { est_compense: dto.est_compense }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du résultat #${id}`);
    return this.prisma.resultat.delete({ where: { id_resultat: id } });
  }
}
