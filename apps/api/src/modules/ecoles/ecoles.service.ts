import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateEcoleDto } from "./dto/create-ecole.dto";
import { UpdateEcoleDto } from "./dto/update-ecole.dto";

@Injectable()
export class EcolesService {
  private readonly logger = new Logger(EcolesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateEcoleDto) {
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
      `Création école "${dto.nom}" pour université #${dto.universite_id}`,
    );
    return this.prisma.ecole.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.ecole.findMany({
        skip,
        take: limit,
        orderBy: { id_ecole: "asc" },
        include: {
          universite: {
            select: { id_univ: true, nom_complet: true, acronyme: true },
          },
          campus: {
            include: {
              campus: {
                select: { id_campus: true, nom: true, ville: true },
              },
            },
          },
          _count: {
            select: { departements: true },
          },
        },
      }),
      this.prisma.ecole.count(),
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
    const ecole = await this.prisma.ecole.findUnique({
      where: { id_ecole: id },
      include: {
        universite: true,
        departements: true,
        campus: { include: { campus: true } },
        directeurs: {
          include: {
            campus: true,
            personne: {
              select: {
                id_personne: true,
                nom: true,
                prenom: true,
              },
            },
          },
        },
      },
    });

    if (!ecole) {
      throw new NotFoundException(`École #${id} introuvable`);
    }

    return ecole;
  }

  async update(id: number, dto: UpdateEcoleDto) {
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

    this.logger.log(`Mise à jour école #${id}`);
    return this.prisma.ecole.update({
      where: { id_ecole: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression école #${id}`);
    return this.prisma.ecole.delete({
      where: { id_ecole: id },
    });
  }
}
