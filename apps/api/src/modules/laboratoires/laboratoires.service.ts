import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateLaboratoireDto } from "./dto/create-laboratoire.dto";
import { UpdateLaboratoireDto } from "./dto/update-laboratoire.dto";

@Injectable()
export class LaboratoiresService {
  private readonly logger = new Logger(LaboratoiresService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateLaboratoireDto) {
    // Validate both parent relations exist
    const [universite, campus] = await Promise.all([
      this.prisma.universite.findUnique({
        where: { id_univ: dto.universite_id },
      }),
      this.prisma.campus.findUnique({
        where: { id_campus: dto.campus_id },
      }),
    ]);

    if (!universite) {
      throw new BadRequestException(
        `Université #${dto.universite_id} introuvable`,
      );
    }

    if (!campus) {
      throw new BadRequestException(`Campus #${dto.campus_id} introuvable`);
    }

    this.logger.log(
      `Création laboratoire "${dto.nom}" (campus #${dto.campus_id}, univ #${dto.universite_id})`,
    );
    return this.prisma.laboratoire.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.laboratoire.findMany({
        skip,
        take: limit,
        orderBy: { id_labo: "asc" },
        include: {
          universite: {
            select: { id_univ: true, nom_complet: true, acronyme: true },
          },
        },
      }),
      this.prisma.laboratoire.count(),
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

  async findOne(id: number) {
    const labo = await this.prisma.laboratoire.findUnique({
      where: { id_labo: id },
      include: {
        universite: true,
      },
    });

    if (!labo) {
      throw new NotFoundException(`Laboratoire #${id} introuvable`);
    }

    return labo;
  }

  async update(id: number, dto: UpdateLaboratoireDto) {
    await this.findOne(id);

    if (dto.universite_id) {
      const universite = await this.prisma.universite.findUnique({
        where: { id_univ: dto.universite_id },
      });
      if (!universite) {
        throw new BadRequestException(
          `Université #${dto.universite_id} introuvable`,
        );
      }
    }

    if (dto.campus_id) {
      const campus = await this.prisma.campus.findUnique({
        where: { id_campus: dto.campus_id },
      });
      if (!campus) {
        throw new BadRequestException(`Campus #${dto.campus_id} introuvable`);
      }
    }

    this.logger.log(`Mise à jour laboratoire #${id}`);
    return this.prisma.laboratoire.update({
      where: { id_labo: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression laboratoire #${id}`);
    return this.prisma.laboratoire.delete({
      where: { id_labo: id },
    });
  }
}
