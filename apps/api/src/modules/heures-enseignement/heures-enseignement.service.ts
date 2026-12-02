import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateHeuresEnseignementDto } from "./dto/create-heures-enseignement.dto";
import { UpdateHeuresEnseignementDto } from "./dto/update-heures-enseignement.dto";

@Injectable()
export class HeuresEnseignementService {
  private readonly logger = new Logger(HeuresEnseignementService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateHeuresEnseignementDto) {
    const [prof, annee] = await Promise.all([
      this.prisma.professeur.findUnique({ where: { id_prof: dto.prof_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
    ]);

    if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
    if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);

    const existing = await this.prisma.heuresEnseignement.findUnique({
      where: {
        prof_id_annee_id: {
          prof_id: dto.prof_id,
          annee_id: dto.annee_id,
        },
      },
    });

    if (existing) {
      throw new ConflictException("Les heures d'enseignement pour ce professeur et cette année existent déjà.");
    }

    this.logger.log(`Enregistrement des heures pour le professeur #${dto.prof_id}`);
    return this.prisma.heuresEnseignement.create({
      data: {
        prof_id: dto.prof_id,
        annee_id: dto.annee_id,
        total_cm: dto.total_cm ?? 0,
        total_td: dto.total_td ?? 0,
        total_tp: dto.total_tp ?? 0,
        total_heures: dto.total_heures ?? 0,
        charge_min_atteinte: dto.charge_min_atteinte ?? false,
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.heuresEnseignement.findMany({
        skip,
        take: limit,
        orderBy: { id_heure: "desc" },
        include: {
          prof: { include: { personne: { select: { nom: true, prenom: true } } } },
          annee: { select: { libelle: true } },
        },
      }),
      this.prisma.heuresEnseignement.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const heures = await this.prisma.heuresEnseignement.findUnique({
      where: { id_heure: id },
      include: {
        prof: { include: { personne: true } },
        annee: true,
      },
    });

    if (!heures) {
      throw new NotFoundException(`Enregistrement d'heures #${id} introuvable`);
    }

    return heures;
  }

  async update(id: number, dto: UpdateHeuresEnseignementDto) {
    await this.findOne(id);

    if (dto.prof_id) {
      const prof = await this.prisma.professeur.findUnique({ where: { id_prof: dto.prof_id } });
      if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
    }

    if (dto.annee_id) {
      const annee = await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } });
      if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    }

    this.logger.log(`Mise à jour des heures #${id}`);
    return this.prisma.heuresEnseignement.update({
      where: { id_heure: id },
      data: {
        ...(dto.prof_id !== undefined && { prof_id: dto.prof_id }),
        ...(dto.annee_id !== undefined && { annee_id: dto.annee_id }),
        ...(dto.total_cm !== undefined && { total_cm: dto.total_cm }),
        ...(dto.total_td !== undefined && { total_td: dto.total_td }),
        ...(dto.total_tp !== undefined && { total_tp: dto.total_tp }),
        ...(dto.total_heures !== undefined && { total_heures: dto.total_heures }),
        ...(dto.charge_min_atteinte !== undefined && { charge_min_atteinte: dto.charge_min_atteinte }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression des heures #${id}`);
    return this.prisma.heuresEnseignement.delete({ where: { id_heure: id } });
  }
}
