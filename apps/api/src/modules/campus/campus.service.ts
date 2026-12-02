import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateCampusDto } from "./dto/create-campus.dto";
import { UpdateCampusDto } from "./dto/update-campus.dto";

@Injectable()
export class CampusService {
  private readonly logger = new Logger(CampusService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCampusDto) {
    // Validate that the parent universite exists
    const universite = await this.prisma.universite.findUnique({
      where: { id_univ: dto.universite_id },
    });

    if (!universite) {
      throw new BadRequestException(
        `Université #${dto.universite_id} introuvable`,
      );
    }

    this.logger.log(
      `Création campus "${dto.nom}" pour université #${dto.universite_id}`,
    );
    return this.prisma.campus.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.campus.findMany({
        skip,
        take: limit,
        orderBy: { id_campus: "asc" },
        include: {
          universite: {
            select: { id_univ: true, nom_complet: true, acronyme: true },
          },
          ecoles: {
            include: {
              ecole: {
                select: { id_ecole: true, nom: true, type: true },
              },
            },
          },
          _count: {
            select: { ecoles: true, salles: true, etudiants: true },
          },
        },
      }),
      this.prisma.campus.count(),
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
    const campus = await this.prisma.campus.findUnique({
      where: { id_campus: id },
      include: {
        universite: true,
        ecoles: { include: { ecole: true } },
        salles: true,
      },
    });

    if (!campus) {
      throw new NotFoundException(`Campus #${id} introuvable`);
    }

    return campus;
  }

  async update(id: number, dto: UpdateCampusDto) {
    await this.findOne(id);

    // If changing universite, validate it exists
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

    this.logger.log(`Mise à jour campus #${id}`);
    return this.prisma.campus.update({
      where: { id_campus: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression campus #${id}`);
    return this.prisma.campus.delete({
      where: { id_campus: id },
    });
  }
}
