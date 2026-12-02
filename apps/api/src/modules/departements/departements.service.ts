import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDepartementDto } from "./dto/create-departement.dto";
import { UpdateDepartementDto } from "./dto/update-departement.dto";

@Injectable()
export class DepartementsService {
  private readonly logger = new Logger(DepartementsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDepartementDto) {
    const ecole = await this.prisma.ecole.findUnique({
      where: { id_ecole: dto.ecole_id },
    });

    if (!ecole) {
      throw new BadRequestException(`École #${dto.ecole_id} introuvable`);
    }

    this.logger.log(
      `Création département "${dto.code}" pour école #${dto.ecole_id}`,
    );
    return this.prisma.departement.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.departement.findMany({
        skip,
        take: limit,
        orderBy: { id_departement: "asc" },
        include: {
          ecole: {
            select: { id_ecole: true, nom: true, type: true },
          },
          _count: {
            select: { filieres: true, profs: true },
          },
        },
      }),
      this.prisma.departement.count(),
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
    const departement = await this.prisma.departement.findUnique({
      where: { id_departement: id },
      include: {
        ecole: { include: { universite: true } },
        filieres: true,
      },
    });

    if (!departement) {
      throw new NotFoundException(`Département #${id} introuvable`);
    }

    return departement;
  }

  async update(id: number, dto: UpdateDepartementDto) {
    await this.findOne(id);

    if (dto.ecole_id) {
      const ecole = await this.prisma.ecole.findUnique({
        where: { id_ecole: dto.ecole_id },
      });
      if (!ecole) {
        throw new BadRequestException(`École #${dto.ecole_id} introuvable`);
      }
    }

    this.logger.log(`Mise à jour département #${id}`);
    return this.prisma.departement.update({
      where: { id_departement: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression département #${id}`);
    return this.prisma.departement.delete({
      where: { id_departement: id },
    });
  }
}
