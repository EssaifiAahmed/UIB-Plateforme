import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAnneeUniversitaireDto } from "./dto/create-annee-universitaire.dto";
import { UpdateAnneeUniversitaireDto } from "./dto/update-annee-universitaire.dto";

@Injectable()
export class AnneesUniversitairesService {
  private readonly logger = new Logger(AnneesUniversitairesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateAnneeUniversitaireDto) {
    const existing = await this.prisma.anneeUniversitaire.findUnique({
      where: { libelle: dto.libelle },
    });

    if (existing) {
      throw new ConflictException(
        `Une annee universitaire avec le libelle "${dto.libelle}" existe deja.`,
      );
    }

    this.logger.log(`Creation de l'annee universitaire "${dto.libelle}"`);
    if (dto.est_active) {
      return this.prisma.$transaction(async (tx) => {
        await tx.anneeUniversitaire.updateMany({ data: { est_active: false } });
        return tx.anneeUniversitaire.create({
          data: {
            libelle: dto.libelle,
            date_debut: dto.date_debut,
            date_fin: dto.date_fin,
            est_active: true,
          },
        });
      });
    }

    return this.prisma.anneeUniversitaire.create({
      data: {
        libelle: dto.libelle,
        date_debut: dto.date_debut,
        date_fin: dto.date_fin,
        est_active: false,
      },
    });
  }

  async findAll(page: number, limit: number) {
    const safePage = Number(page) || 1;
    const safeLimit = Number(limit) || 50;
    const skip = (safePage - 1) * safeLimit;

    const [data, total] = await Promise.all([
      this.prisma.anneeUniversitaire.findMany({
        skip,
        take: safeLimit,
        orderBy: { date_debut: "desc" },
        include: {
          _count: {
            select: { periodes: true },
          },
        },
      }),
      this.prisma.anneeUniversitaire.count(),
    ]);

    return {
      data,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async findOne(id: number) {
    const annee = await this.prisma.anneeUniversitaire.findUnique({
      where: { id_annee: id },
      include: {
        periodes: {
          orderBy: { date_debut: "asc" },
        },
      },
    });

    if (!annee) {
      throw new NotFoundException(`Annee universitaire #${id} introuvable`);
    }

    return annee;
  }

  async update(id: number, dto: UpdateAnneeUniversitaireDto) {
    await this.findOne(id);

    if (dto.libelle) {
      const existing = await this.prisma.anneeUniversitaire.findUnique({
        where: { libelle: dto.libelle },
      });
      if (existing && existing.id_annee !== id) {
        throw new ConflictException(
          `Une annee universitaire avec le libelle "${dto.libelle}" existe deja.`,
        );
      }
    }

    this.logger.log(`Mise a jour de l'annee universitaire #${id}`);
    const data = {
      ...(dto.libelle && { libelle: dto.libelle }),
      ...(dto.date_debut && { date_debut: dto.date_debut }),
      ...(dto.date_fin && { date_fin: dto.date_fin }),
      ...(dto.est_active !== undefined && { est_active: dto.est_active }),
    };

    if (dto.est_active === true) {
      return this.prisma.$transaction(async (tx) => {
        await tx.anneeUniversitaire.updateMany({
          where: { id_annee: { not: id } },
          data: { est_active: false },
        });
        return tx.anneeUniversitaire.update({ where: { id_annee: id }, data });
      });
    }

    return this.prisma.anneeUniversitaire.update({
      where: { id_annee: id },
      data,
    });
  }

  async activate(id: number) {
    await this.findOne(id);
    this.logger.log(`Activation de l'annee universitaire #${id}`);

    return this.prisma.$transaction(async (tx) => {
      await tx.anneeUniversitaire.updateMany({
        where: { id_annee: { not: id } },
        data: { est_active: false },
      });
      return tx.anneeUniversitaire.update({
        where: { id_annee: id },
        data: { est_active: true },
      });
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de l'annee universitaire #${id}`);
    return this.prisma.anneeUniversitaire.delete({
      where: { id_annee: id },
    });
  }
}
