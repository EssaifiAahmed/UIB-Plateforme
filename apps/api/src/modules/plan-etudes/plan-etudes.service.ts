import {
  Injectable,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreatePlanEtudeDto } from "./dto/create-plan-etude.dto";
import { Semestre } from "@prisma/client";
import { assertSemesterBelongsToFiliereType } from "../../common/academic-cycle";

@Injectable()
export class PlanEtudesService {
  private readonly logger = new Logger(PlanEtudesService.name);

  constructor(private prisma: PrismaService) { }

  async create(dto: CreatePlanEtudeDto) {
    // Validate relations
    const [filiere, moduleItem, annee] = await Promise.all([
      this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
      this.prisma.module.findUnique({ where: { id_module: dto.module_id } }),
      this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: dto.annee_id },
      }),
    ]);

    if (!filiere) {
      throw new BadRequestException(`Filière #${dto.filiere_id} introuvable`);
    }
    if (!moduleItem) {
      throw new BadRequestException(`Module #${dto.module_id} introuvable`);
    }
    if (!annee) {
      throw new BadRequestException(`Année universitaire #${dto.annee_id} introuvable`);
    }

    if (!assertSemesterBelongsToFiliereType(filiere.type, dto.semestre)) {
      throw new BadRequestException(
        `Le semestre ${dto.semestre} n'est pas compatible avec le cycle ${filiere.type}.`,
      );
    }

    // Check for composite key conflict
    const existing = await this.prisma.planEtude.findUnique({
      where: {
        filiere_id_module_id_annee_id: {
          filiere_id: dto.filiere_id,
          module_id: dto.module_id,
          annee_id: dto.annee_id,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        "Ce module est déjà planifié pour cette filière, cette année et ce semestre.",
      );
    }

    this.logger.log(
      `Création plan d'étude: Filière #${dto.filiere_id}, Module #${dto.module_id}, Année #${dto.annee_id}, Semestre ${dto.semestre}`,
    );

    return this.prisma.planEtude.create({
      data: {
        filiere_id: dto.filiere_id,
        module_id: dto.module_id,
        annee_id: dto.annee_id,
        semestre: dto.semestre,
      },
    });
  }

  async findByFiliereAndAnnee(filiereId: number, anneeId: number) {
    await this.ensurePlanEtudesForYear(filiereId, anneeId);

    return this.prisma.planEtude.findMany({
      where: {
        filiere_id: filiereId,
        annee_id: anneeId,
      },
      include: {
        module: true,
      },
      orderBy: [
        { semestre: "asc" },
        { module_id: "asc" },
      ],
    });
  }

  private async ensurePlanEtudesForYear(filiereId: number, anneeId: number) {
    const existing = await this.prisma.planEtude.count({
      where: {
        filiere_id: filiereId,
        annee_id: anneeId,
      },
    });
    if (existing > 0) return;

    const sourcePlans = await this.findLatestPlanEtudeSnapshot(filiereId, anneeId);
    if (!sourcePlans.length) return;

    await this.prisma.planEtude.createMany({
      data: sourcePlans.map((plan: any) => ({
        filiere_id: filiereId,
        module_id: plan.module_id,
        annee_id: anneeId,
        semestre: plan.semestre,
      })),
      skipDuplicates: true,
    });

    this.logger.log(
      `Plan d'etudes herite: filiere #${filiereId}, annee source #${sourcePlans[0].annee_id}, annee cible #${anneeId}`,
    );
  }

  private async findLatestPlanEtudeSnapshot(filiereId: number, targetAnneeId: number) {
    const [targetYear, rows] = await Promise.all([
      this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: targetAnneeId },
        select: { date_debut: true },
      }),
      this.prisma.planEtude.findMany({
        where: {
          filiere_id: filiereId,
          annee_id: { not: targetAnneeId },
        },
        include: {
          annee: {
            select: {
              date_debut: true,
            },
          },
        },
      }),
    ]);
    if (!rows.length) return [];

    const eligibleRows = targetYear?.date_debut
      ? rows.filter((row: any) => {
          const sourceStart = row.annee?.date_debut;
          return !sourceStart || sourceStart.getTime() <= targetYear.date_debut.getTime();
        })
      : rows;
    const candidates = eligibleRows.length ? eligibleRows : rows;

    candidates.sort((a: any, b: any) => {
      const dateA = a.annee?.date_debut?.getTime?.() || 0;
      const dateB = b.annee?.date_debut?.getTime?.() || 0;
      if (dateA !== dateB) return dateB - dateA;
      return Number(b.annee_id) - Number(a.annee_id);
    });

    const sourceYearId = candidates[0].annee_id;
    return candidates.filter((row: any) => row.annee_id === sourceYearId);
  }

  async updateSemester(
    filiereId: number,
    moduleId: number,
    anneeId: number,
    semestre: Semestre,
  ) {
    const existing = await this.prisma.planEtude.findUnique({
      where: {
        filiere_id_module_id_annee_id: {
          filiere_id: filiereId,
          module_id: moduleId,
          annee_id: anneeId,
        },
      },
      include: {
        filiere: true,
        module: true,
      },
    });

    if (!existing) {
      throw new BadRequestException("Plan d'étude introuvable pour ce module.");
    }

    if (!assertSemesterBelongsToFiliereType(existing.filiere.type, semestre)) {
      throw new BadRequestException(
        `Le semestre ${semestre} n'est pas compatible avec le cycle ${existing.filiere.type}.`,
      );
    }

    this.logger.log(
      `Mise à jour semestre plan d'étude: Filière #${filiereId}, Module #${moduleId}, Année #${anneeId}, ${existing.semestre} -> ${semestre}`,
    );

    return this.prisma.planEtude.update({
      where: {
        filiere_id_module_id_annee_id: {
          filiere_id: filiereId,
          module_id: moduleId,
          annee_id: anneeId,
        },
      },
      data: { semestre },
      include: {
        module: true,
      },
    });
  }

  async remove(
    filiereId: number,
    moduleId: number,
    anneeId: number,
    semestre: Semestre,
  ) {
    // Verify existence before deletion
    const existing = await this.prisma.planEtude.findUnique({
      where: {
        filiere_id_module_id_annee_id: {
          filiere_id: filiereId,
          module_id: moduleId,
          annee_id: anneeId,
        },
      },
    });

    if (!existing) {
      throw new BadRequestException("Plan d'étude introuvable pour suppression.");
    }

    this.logger.log(
      `Suppression plan d'étude: Filière #${filiereId}, Module #${moduleId}, Année #${anneeId}, Semestre ${semestre}`,
    );

    return this.prisma.$transaction(async (tx) => {
      await tx.elementFiliere.deleteMany({
        where: {
          filiere_id: filiereId,
          element: {
            module_id: moduleId,
          },
        },
      });

      return tx.planEtude.delete({
        where: {
          filiere_id_module_id_annee_id: {
            filiere_id: filiereId,
            module_id: moduleId,
            annee_id: anneeId,
          },
        },
      });
    });
  }
}
