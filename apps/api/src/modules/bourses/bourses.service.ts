import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateBourseDto } from "./dto/create-bourse.dto";
import { UpdateBourseDto } from "./dto/update-bourse.dto";

@Injectable()
export class BoursesService {
  private readonly logger = new Logger(BoursesService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateBourseDto) {
    const [etudiant, annee] = await Promise.all([
      this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
    ]);

    if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);

    this.logger.log(`Création d'une bourse pour l'étudiant #${dto.etudiant_id}`);
    return this.prisma.bourse.create({
      data: {
        etudiant_id: dto.etudiant_id,
        annee_id: dto.annee_id,
        type_selection: dto.type_selection,
        taux: dto.taux,
        decision: dto.decision ?? "EN_ATTENTE",
      },
    });
  }

  async findAll(page: number, limit: number) {
    const safePage = Number.isFinite(Number(page)) && Number(page) > 0 ? Number(page) : 1;
    const safeLimit = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Number(limit) : 20;
    const skip = (safePage - 1) * safeLimit;

    const [data, total] = await Promise.all([
      this.prisma.bourse.findMany({
        skip,
        take: safeLimit,
        orderBy: { id_bourse: "desc" },
        include: {
          etudiant: {
            include: {
              personne: {
                select: {
                  id_personne: true,
                  nom: true,
                  prenom: true,
                  email_academique: true,
                  email_personnel: true,
                },
              },
              inscriptions: {
                orderBy: { date_inscription: "desc" },
                take: 1,
                include: {
                  filiere: {
                    include: {
                      departement: {
                        include: {
                          ecole: true,
                        },
                      },
                    },
                  },
                  niveau: true,
                },
              },
            },
          },
          annee: { select: { libelle: true } },
        },
      }),
      this.prisma.bourse.count(),
    ]);

    return {
      data,
      meta: { total, page: safePage, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) },
    };
  }

  async findByEtudiant(etudiantId: number) {
    return this.prisma.bourse.findMany({
      where: { etudiant_id: etudiantId },
      include: {
        annee: { select: { libelle: true } },
      },
      orderBy: { annee_id: "desc" },
    });
  }

  async findOne(id: number) {
    const bourse = await this.prisma.bourse.findUnique({
      where: { id_bourse: id },
      include: {
        etudiant: { include: { personne: true } },
        annee: true,
      },
    });

    if (!bourse) {
      throw new NotFoundException(`Bourse #${id} introuvable`);
    }

    return bourse;
  }

  async update(id: number, dto: UpdateBourseDto) {
    await this.findOne(id);

    if (dto.etudiant_id) {
      const etudiant = await this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } });
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    }

    if (dto.annee_id) {
      const annee = await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } });
      if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    }

    this.logger.log(`Mise à jour de la bourse #${id}`);
    return this.prisma.bourse.update({
      where: { id_bourse: id },
      data: {
        ...(dto.etudiant_id !== undefined && { etudiant_id: dto.etudiant_id }),
        ...(dto.annee_id !== undefined && { annee_id: dto.annee_id }),
        ...(dto.type_selection !== undefined && { type_selection: dto.type_selection }),
        ...(dto.taux !== undefined && { taux: dto.taux }),
        ...(dto.decision !== undefined && { decision: dto.decision }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la bourse #${id}`);
    return this.prisma.bourse.delete({ where: { id_bourse: id } });
  }
}
