import { Injectable, NotFoundException, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateNiveauEtudeDto } from "./dto/create-niveau-etude.dto";
import { UpdateNiveauEtudeDto } from "./dto/update-niveau-etude.dto";

@Injectable()
export class NiveauxEtudeService {
  private readonly logger = new Logger(NiveauxEtudeService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateNiveauEtudeDto) {
    this.logger.log(`Création niveau d'étude: ${dto.code}`);
    return this.prisma.niveauEtude.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.niveauEtude.findMany({
        skip,
        take: limit,
        orderBy: { id_niveau: "asc" },
        include: {
          _count: {
            select: { sections: true, inscriptions: true },
          },
        },
      }),
      this.prisma.niveauEtude.count(),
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
    const niveau = await this.prisma.niveauEtude.findUnique({
      where: { id_niveau: id },
      include: {
        sections: true,
      },
    });

    if (!niveau) {
      throw new NotFoundException(`Niveau d'étude #${id} introuvable`);
    }

    return niveau;
  }

  async update(id: number, dto: UpdateNiveauEtudeDto) {
    await this.findOne(id);

    this.logger.log(`Mise à jour niveau d'étude #${id}`);
    return this.prisma.niveauEtude.update({
      where: { id_niveau: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression niveau d'étude #${id}`);
    return this.prisma.niveauEtude.delete({
      where: { id_niveau: id },
    });
  }
}
