import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateControleDto } from "./dto/create-controle.dto";
import { UpdateControleDto } from "./dto/update-controle.dto";
import { Prisma } from "@prisma/client";

@Injectable()
export class ControlesService {
  private readonly logger = new Logger(ControlesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateControleDto) {
    const [element, session] = await Promise.all([
      this.prisma.element.findUnique({ where: { id_element: dto.element_id } }),
      this.prisma.sessionExamen.findUnique({ where: { id_session: dto.session_id } }),
    ]);

    if (!element) throw new BadRequestException(`Élément #${dto.element_id} introuvable.`);
    if (!session) throw new BadRequestException(`Session #${dto.session_id} introuvable.`);

    if (dto.affectation_id) {
      const affectation = await this.prisma.affectationEnseignant.findUnique({
        where: { id_affectation: dto.affectation_id },
      });
      if (!affectation) throw new BadRequestException(`Affectation #${dto.affectation_id} introuvable.`);
    }

    this.logger.log(`Création du contrôle "${dto.libelle}"`);
    return this.prisma.controle.create({
      data: {
        element_id: dto.element_id,
        session_id: dto.session_id,
        affectation_id: dto.affectation_id,
        type: dto.type,
        libelle: dto.libelle,
        date_passage: dto.date_passage,
        coefficient: dto.coefficient,
        est_eliminatoire: dto.est_eliminatoire,
      } as Prisma.ControleUncheckedCreateInput,
    });
  }

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.controle.findMany({
        skip,
        take: limit,
        orderBy: [{ session_id: "desc" }, { date_passage: "asc" }],
        include: {
          element: { select: { nom: true, code: true } },
          session: { select: { libelle: true, type: true } },
          _count: { select: { notes: true } },
        },
      }),
      this.prisma.controle.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const controle = await this.prisma.controle.findUnique({
      where: { id_controle: id },
      include: {
        element: true,
        session: true,
        affectation: {
          include: {
            prof: { include: { personne: { select: { nom: true, prenom: true } } } },
          },
        },
      },
    });

    if (!controle) {
      throw new NotFoundException(`Contrôle #${id} introuvable`);
    }

    return controle;
  }

  async update(id: number, dto: UpdateControleDto) {
    await this.findOne(id);

    if (dto.element_id) {
      const element = await this.prisma.element.findUnique({ where: { id_element: dto.element_id } });
      if (!element) throw new BadRequestException(`Élément #${dto.element_id} introuvable.`);
    }
    if (dto.session_id) {
      const session = await this.prisma.sessionExamen.findUnique({ where: { id_session: dto.session_id } });
      if (!session) throw new BadRequestException(`Session #${dto.session_id} introuvable.`);
    }

    this.logger.log(`Mise à jour du contrôle #${id}`);
    return this.prisma.controle.update({
      where: { id_controle: id },
      data: {
        ...(dto.element_id !== undefined && { element_id: dto.element_id }),
        ...(dto.session_id !== undefined && { session_id: dto.session_id }),
        ...(dto.affectation_id !== undefined && { affectation_id: dto.affectation_id }),
        ...(dto.type !== undefined && { type: dto.type }),
        ...(dto.libelle !== undefined && { libelle: dto.libelle }),
        ...(dto.date_passage !== undefined && { date_passage: dto.date_passage }),
        ...(dto.coefficient !== undefined && { coefficient: dto.coefficient }),
        ...(dto.est_eliminatoire !== undefined && { est_eliminatoire: dto.est_eliminatoire }),
      } as Prisma.ControleUncheckedUpdateInput,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression du contrôle #${id}`);
    return this.prisma.controle.delete({ where: { id_controle: id } });
  }
}
