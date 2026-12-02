import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateGroupeDto } from "./dto/create-groupe.dto";
import { UpdateGroupeDto } from "./dto/update-groupe.dto";
import { backfillSectionLearningGroupMemberships } from "../../common/section-learning-groups";


@Injectable()
export class GroupesService {
  private readonly logger = new Logger(GroupesService.name);

  constructor(private prisma: PrismaService) { }

  async create(dto: CreateGroupeDto) {
    const section = await this.prisma.section.findUnique({
      where: { id_section: dto.section_id },
    });

    if (!section) {
      throw new BadRequestException(`Section #${dto.section_id} introuvable.`);
    }

    const existing = await this.prisma.groupe.findFirst({
      where: {
        section_id: dto.section_id,
        numero: dto.numero,
        type: dto.type,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Le groupe numéro ${dto.numero} existe déjà pour cette section.`,
      );
    }

    this.logger.log(`Création du groupe ${dto.numero} pour la section #${dto.section_id}`);
    return this.prisma.groupe.create({
      data: {
        section_id: dto.section_id,
        numero: dto.numero,
        type: dto.type,
      },
    });
  }

  async findAll(page: number, limit: number, sectionId?: number) {
    if (sectionId) {
      await this.prisma.$transaction(async (tx) => backfillSectionLearningGroupMemberships(tx, sectionId));
    }
    const skip = (page - 1) * limit;

    const whereClause = {
      ...(sectionId ? { section_id: sectionId } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.groupe.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: [{ section_id: "asc" }, { numero: "asc" }],
        include: {
          section: {
            include: {
              filiere: {
                select: {
                  id_filiere: true,
                  nom: true,
                  code: true,
                  type: true,
                },
              },
              niveau: {
                select: {
                  id_niveau: true,
                  nom: true,
                  code: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.groupe.count({ where: whereClause }),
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
    const groupe = await this.prisma.groupe.findUnique({
      where: { id_groupe: id },
      include: {
        section: true,
      },
    });

    if (!groupe) {
      throw new NotFoundException(`Groupe #${id} introuvable`);
    }

    return groupe;
  }

  async update(id: number, dto: UpdateGroupeDto) {
    const existingGroupe = await this.findOne(id);

    if (
      (dto.section_id && dto.section_id !== existingGroupe.section_id) ||
      (dto.numero && dto.numero !== existingGroupe.numero)
    ) {
      const existingConflict = await this.prisma.groupe.findFirst({
        where: {
          section_id: dto.section_id ?? existingGroupe.section_id,
          numero: dto.numero ?? existingGroupe.numero,
          type: dto.type ?? existingGroupe.type,
        },
      });

      if (existingConflict && existingConflict.id_groupe !== id) {
        throw new ConflictException(
          `Le groupe numéro ${dto.numero ?? existingGroupe.numero} existe déjà pour cette section.`,
        );
      }
    }

    this.logger.log(`Mise à jour du groupe #${id}`);
    return this.prisma.groupe.update({
      where: { id_groupe: id },
      data: {
        ...(dto.section_id && { section_id: dto.section_id }),
        ...(dto.numero && { numero: dto.numero }),
        ...(dto.type && { type: dto.type }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du groupe #${id}`);
    return this.prisma.$transaction(async (tx) => {
      await tx.inscriptionGroupe.deleteMany({ where: { groupe_id: id } });
      return tx.groupe.delete({ where: { id_groupe: id } });
    });
  }
}
