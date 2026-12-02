import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateSessionExamenDto } from "./dto/create-session-examen.dto";
import { UpdateSessionExamenDto } from "./dto/update-session-examen.dto";

@Injectable()
export class SessionsExamensService {
  private readonly logger = new Logger(SessionsExamensService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSessionExamenDto) {
    const annee = await this.prisma.anneeUniversitaire.findUnique({
      where: { id_annee: dto.annee_id },
    });
    if (!annee) {
      throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    }

    // Check composite unique constraint
    const existing = await this.prisma.sessionExamen.findUnique({
      where: {
        annee_id_type: {
          annee_id: dto.annee_id,
          type: dto.type,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        `Une session de type "${dto.type}" existe déjà pour cette année.`,
      );
    }

    this.logger.log(`Création de la session "${dto.libelle}"`);
    return this.prisma.sessionExamen.create({ data: dto });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.sessionExamen.findMany({
        skip,
        take: limit,
        orderBy: [{ annee_id: "desc" }, { type: "asc" }],
        include: {
          annee: { select: { libelle: true } },
          _count: { select: { controles: true } },
        },
      }),
      this.prisma.sessionExamen.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const session = await this.prisma.sessionExamen.findUnique({
      where: { id_session: id },
      include: {
        annee: true,
        controles: {
          include: { element: { select: { nom: true, code: true } } },
          orderBy: { date_passage: "asc" },
        },
      },
    });

    if (!session) {
      throw new NotFoundException(`Session #${id} introuvable`);
    }

    return session;
  }

  async update(id: number, dto: UpdateSessionExamenDto) {
    const existing = await this.findOne(id);

    if (
      (dto.annee_id && dto.annee_id !== existing.annee_id) ||
      (dto.type && String(dto.type) !== String(existing.type))
    ) {
      const conflict = await this.prisma.sessionExamen.findUnique({
        where: {
          annee_id_type: {
            annee_id: dto.annee_id ?? existing.annee_id,
            type: dto.type ?? existing.type,
          },
        },
      });
      if (conflict && conflict.id_session !== id) {
        throw new ConflictException(
          `Une session de type "${dto.type ?? existing.type}" existe déjà pour cette année.`,
        );
      }
    }

    this.logger.log(`Mise à jour de la session #${id}`);
    return this.prisma.sessionExamen.update({
      where: { id_session: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la session #${id}`);
    return this.prisma.sessionExamen.delete({ where: { id_session: id } });
  }
}
