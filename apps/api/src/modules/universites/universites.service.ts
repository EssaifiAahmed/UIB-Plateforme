import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateUniversiteDto } from "./dto/create-universite.dto";
import { UpdateUniversiteDto } from "./dto/update-universite.dto";

@Injectable()
export class UniversitesService {
  private readonly logger = new Logger(UniversitesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateUniversiteDto) {
    this.logger.log(`Création université: ${dto.acronyme}`);
    return this.prisma.universite.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.universite.findMany({
        skip,
        take: limit,
        orderBy: { id_univ: "asc" },
        include: {
          _count: {
            select: { campus: true, ecoles: true },
          },
        },
      }),
      this.prisma.universite.count(),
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
    const universite = await this.prisma.universite.findUnique({
      where: { id_univ: id },
      include: {
        campus: true,
        ecoles: true,
        laboratoires: true,
      },
    });

    if (!universite) {
      throw new NotFoundException(`Université #${id} introuvable`);
    }

    return universite;
  }

  async update(id: number, dto: UpdateUniversiteDto) {
    // Verify existence first
    await this.findOne(id);

    this.logger.log(`Mise à jour université #${id}`);
    return this.prisma.universite.update({
      where: { id_univ: id },
      data: dto,
    });
  }

  async remove(id: number) {
    // Verify existence first
    await this.findOne(id);

    this.logger.log(`Suppression université #${id}`);
    return this.prisma.universite.delete({
      where: { id_univ: id },
    });
  }
}
