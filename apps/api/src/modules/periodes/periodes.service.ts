import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreatePeriodeDto } from "./dto/create-periode.dto";
import { UpdatePeriodeDto } from "./dto/update-periode.dto";


@Injectable()
export class PeriodesService {
  private readonly logger = new Logger(PeriodesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreatePeriodeDto) {
    if (dto.date_fin <= dto.date_debut) {
      throw new BadRequestException("La date de fin doit être strictement après la date de début.");
    }

    const annee = await this.prisma.anneeUniversitaire.findUnique({
      where: { id_annee: dto.annee_id },
    });

    if (!annee) {
      throw new BadRequestException(`Année universitaire #${dto.annee_id} introuvable.`);
    }

    this.logger.log(`Création de la période "${dto.nom}" pour l'année #${dto.annee_id}`);
    return this.prisma.periode.create({
      data: {
        annee_id: dto.annee_id,
        nom: dto.nom,
        type: dto.type,
        date_debut: dto.date_debut,
        date_fin: dto.date_fin,
      },
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.periode.findMany({
        skip,
        take: limit,
        orderBy: [{ annee_id: "desc" }, { date_debut: "asc" }],
        include: {
          annee: {
            select: { id_annee: true, libelle: true },
          },
        },
      }),
      this.prisma.periode.count(),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findByAnnee(anneeId: number) {
    return this.prisma.periode.findMany({
      where: { annee_id: anneeId },
      orderBy: { date_debut: "asc" },
    });
  }

  async findOne(id: number) {
    const periode = await this.prisma.periode.findUnique({
      where: { id_periode: id },
      include: {
        annee: true,
      },
    });

    if (!periode) {
      throw new NotFoundException(`Période #${id} introuvable`);
    }

    return periode;
  }

  async update(id: number, dto: UpdatePeriodeDto) {
    const existing = await this.findOne(id);

    const checkDateDebut = dto.date_debut || existing.date_debut;
    const checkDateFin = dto.date_fin || existing.date_fin;

    if (checkDateFin <= checkDateDebut) {
      throw new BadRequestException("La date de fin doit être strictement après la date de début.");
    }

    if (dto.annee_id) {
      const annee = await this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: dto.annee_id },
      });
      if (!annee) {
        throw new BadRequestException(`Année universitaire #${dto.annee_id} introuvable.`);
      }
    }

    this.logger.log(`Mise à jour de la période #${id}`);
    return this.prisma.periode.update({
      where: { id_periode: id },
      data: {
        ...(dto.annee_id && { annee_id: dto.annee_id }),
        ...(dto.nom && { nom: dto.nom }),
        ...(dto.type && { type: dto.type }),
        ...(dto.date_debut && { date_debut: dto.date_debut }),
        ...(dto.date_fin && { date_fin: dto.date_fin }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la période #${id}`);
    return this.prisma.periode.delete({
      where: { id_periode: id },
    });
  }
}
