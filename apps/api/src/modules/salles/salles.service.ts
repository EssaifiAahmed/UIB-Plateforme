import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateSalleDto } from "./dto/create-salle.dto";
import { UpdateSalleDto } from "./dto/update-salle.dto";
import { TypeSalle } from "@prisma/client";

@Injectable()
export class SallesService {
  private readonly logger = new Logger(SallesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSalleDto) {
    const campus = await this.prisma.campus.findUnique({
      where: { id_campus: dto.campus_id },
    });

    if (!campus) {
      throw new BadRequestException(`Campus #${dto.campus_id} introuvable.`);
    }

    this.logger.log(`Création de la salle "${dto.nom}" sur le campus #${dto.campus_id}`);
    return this.prisma.salle.create({
      data: {
        campus_id: dto.campus_id,
        nom: dto.nom,
        type: dto.type as TypeSalle,
        capacite: dto.capacite,
        batiment: dto.batiment,
        etage: dto.etage,
        est_hors_service: dto.est_hors_service ?? false,
      },
    });
  }

  async findAll(page: number, limit: number, campusId?: number) {
    const skip = (page - 1) * limit;

    const whereClause = {
      ...(campusId ? { campus_id: campusId } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.salle.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: [{ campus_id: "asc" }, { nom: "asc" }],
        include: {
          campus: {
            select: { nom: true },
          },
        },
      }),
      this.prisma.salle.count({ where: whereClause }),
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
    const salle = await this.prisma.salle.findUnique({
      where: { id_salle: id },
      include: {
        campus: true,
      },
    });

    if (!salle) {
      throw new NotFoundException(`Salle #${id} introuvable`);
    }

    return salle;
  }

  async update(id: number, dto: UpdateSalleDto) {
    await this.findOne(id);

    if (dto.campus_id) {
      const campus = await this.prisma.campus.findUnique({
        where: { id_campus: dto.campus_id },
      });
      if (!campus) {
        throw new BadRequestException(`Campus #${dto.campus_id} introuvable.`);
      }
    }

    this.logger.log(`Mise à jour de la salle #${id}`);
    return this.prisma.salle.update({
      where: { id_salle: id },
      data: {
        ...dto,
        type: dto.type as TypeSalle | undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la salle #${id}`);
    return this.prisma.salle.delete({
      where: { id_salle: id },
    });
  }
}
