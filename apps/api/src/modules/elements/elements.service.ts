import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateElementDto } from "./dto/create-element.dto";
import { UpdateElementDto } from "./dto/update-element.dto";

@Injectable()
export class ElementsService {
  private readonly logger = new Logger(ElementsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateElementDto) {
    const moduleItem = await this.prisma.module.findUnique({
      where: { id_module: dto.module_id },
    });

    if (!moduleItem) {
      throw new BadRequestException(`Module #${dto.module_id} introuvable`);
    }

    this.logger.log(`Creation de l'element "${dto.code}" pour le module #${dto.module_id}`);
    return this.prisma.element.create({ data: dto });
  }

  async findAll(page: number, limit: number, ecoleId?: number) {
    const skip = (page - 1) * limit;
    const whereClause = ecoleId
      ? {
          OR: [
            {
              poids_filieres: {
                some: {
                  filiere: {
                    departement: {
                      ecole_id: Number(ecoleId),
                    },
                  },
                },
              },
            },
            {
              poids_filieres: { none: {} },
              module: {
                plans: {
                  some: {
                    filiere: {
                      departement: {
                        ecole_id: Number(ecoleId),
                      },
                    },
                  },
                },
              },
            },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.element.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { id_element: "asc" },
        include: {
          module: {
            include: {
              plans: {
                include: {
                  filiere: {
                    include: {
                      departement: true,
                    },
                  },
                },
              },
            },
          },
          poids_filieres: {
            include: {
              filiere: {
                include: {
                  departement: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.element.count({ where: whereClause }),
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
    const element = await this.prisma.element.findUnique({
      where: { id_element: id },
      include: {
        module: true,
        poids_filieres: {
          include: { filiere: true },
        },
      },
    });

    if (!element) {
      throw new NotFoundException(`Element #${id} introuvable`);
    }

    return element;
  }

  async update(id: number, dto: UpdateElementDto) {
    await this.findOne(id);

    if (dto.module_id) {
      const moduleItem = await this.prisma.module.findUnique({
        where: { id_module: dto.module_id },
      });
      if (!moduleItem) {
        throw new BadRequestException(`Module #${dto.module_id} introuvable`);
      }
    }

    this.logger.log(`Mise a jour de l'element #${id}`);
    return this.prisma.element.update({
      where: { id_element: id },
      data: dto,
    });
  }

  async remove(id: number) {
    const element = await this.findOne(id);

    this.logger.log(`Suppression de l'element #${id}`);

    return this.prisma.$transaction(async (tx) => {
      await tx.elementFiliere.deleteMany({
        where: { element_id: id },
      });

      const [controles, affectations, absences] = await Promise.all([
        tx.controle.count({ where: { element_id: id } }),
        tx.affectationEnseignant.count({ where: { element_id: id } }),
        tx.absence.count({ where: { element_id: id } }),
      ]);

      if (controles > 0 || affectations > 0 || absences > 0) {
        return {
          ...element,
          detached: true,
          deleted: false,
          message:
            "L'element a ete retire des filieres, mais conserve car il possede des donnees academiques liees.",
        };
      }

      return tx.element.delete({
        where: { id_element: id },
      });
    });
  }
}
