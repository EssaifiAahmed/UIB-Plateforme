import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAbsenceDto } from "./dto/create-absence.dto";
import { UpdateAbsenceDto } from "./dto/update-absence.dto";

@Injectable()
export class AbsencesService {
  private readonly logger = new Logger(AbsencesService.name);

  constructor(private prisma: PrismaService) {}

  private async ensureAbsenceGroupColumn() {
    await this.prisma.$executeRawUnsafe('ALTER TABLE "Absence" ADD COLUMN IF NOT EXISTS "groupe_id" INTEGER');
    await this.prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "Absence_groupe_id_idx" ON "Absence"("groupe_id")');
  }

  private buildElementAbsenceSelect(anneeId?: number): any {
    return {
      id_element: true,
      nom: true,
      code: true,
      module_id: true,
      module: { select: { id_module: true, nom: true, code: true } },
      affectations: {
        ...(anneeId ? { where: { annee_id: anneeId } } : {}),
        orderBy: { date_affectation: "desc" },
        take: 5,
        include: {
          prof: {
            include: {
              personne: { select: { nom: true, prenom: true } },
            },
          },
        },
      },
    };
  }

  private async ensureModuleAbsenceLimitTable() {
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ModuleAbsenceLimit" (
        filiere_id INTEGER NOT NULL,
        module_id INTEGER NOT NULL,
        annee_id INTEGER NOT NULL,
        max_absences INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (filiere_id, module_id, annee_id)
      )
    `);
  }

  private async attachModuleAbsenceLimits(absences: any[], fallbackAnneeId?: number) {
    if (!absences.length) return absences;

    await this.ensureModuleAbsenceLimitTable();

    const scopes = absences
      .map((absence) => {
        const moduleId = Number(absence.element?.module_id || absence.element?.module?.id_module);
        const inscription = absence.etudiant?.inscriptions?.[0];
        const anneeId = Number(inscription?.annee_id || fallbackAnneeId);
        const filiereId = Number(inscription?.filiere_id);
        const etudiantId = Number(absence.etudiant_id);

        if (!Number.isFinite(moduleId) || !Number.isFinite(anneeId) || !Number.isFinite(filiereId) || !Number.isFinite(etudiantId)) {
          return null;
        }

        return { moduleId, anneeId, filiereId, etudiantId };
      })
      .filter(Boolean) as Array<{ moduleId: number; anneeId: number; filiereId: number; etudiantId: number }>;

    if (!scopes.length) {
      return absences.map((absence) => ({
        ...absence,
        module_absence_limit: null,
        module_absence_count: 0,
        module_absence_remaining: null,
        module_absence_at_limit: false,
        module_absence_exceeded: false,
      }));
    }

    const uniqueNumbers = (values: number[]) => [...new Set(values.filter(Number.isFinite))];
    const anneeIds = uniqueNumbers(scopes.map((scope) => scope.anneeId));
    const filiereIds = uniqueNumbers(scopes.map((scope) => scope.filiereId));
    const moduleIds = uniqueNumbers(scopes.map((scope) => scope.moduleId));

    const limits = await this.prisma.$queryRawUnsafe<any[]>(
      `
        SELECT filiere_id, module_id, annee_id, max_absences
        FROM "ModuleAbsenceLimit"
        WHERE annee_id = ANY($1::int[])
          AND filiere_id = ANY($2::int[])
          AND module_id = ANY($3::int[])
      `,
      anneeIds,
      filiereIds,
      moduleIds,
    );

    const limitByKey = new Map(
      limits.map((limit) => [
        `${Number(limit.filiere_id)}-${Number(limit.module_id)}-${Number(limit.annee_id)}`,
        Number(limit.max_absences),
      ]),
    );

    const countByKey = new Map<string, number>();
    absences.forEach((absence) => {
      const moduleId = Number(absence.element?.module_id || absence.element?.module?.id_module);
      const inscription = absence.etudiant?.inscriptions?.[0];
      const anneeId = Number(inscription?.annee_id || fallbackAnneeId);
      const etudiantId = Number(absence.etudiant_id);
      if (!Number.isFinite(moduleId) || !Number.isFinite(anneeId) || !Number.isFinite(etudiantId)) return;

      const key = `${etudiantId}-${moduleId}-${anneeId}`;
      countByKey.set(key, (countByKey.get(key) || 0) + 1);
    });

    return absences.map((absence) => {
      const moduleId = Number(absence.element?.module_id || absence.element?.module?.id_module);
      const inscription = absence.etudiant?.inscriptions?.[0];
      const anneeId = Number(inscription?.annee_id || fallbackAnneeId);
      const filiereId = Number(inscription?.filiere_id);
      const etudiantId = Number(absence.etudiant_id);
      const limitKey = `${filiereId}-${moduleId}-${anneeId}`;
      const countKey = `${etudiantId}-${moduleId}-${anneeId}`;
      const maxAbsences = limitByKey.has(limitKey) ? limitByKey.get(limitKey)! : null;
      const count = countByKey.get(countKey) || 0;

      return {
        ...absence,
        module_absence_limit: maxAbsences,
        module_absence_count: count,
        module_absence_remaining: maxAbsences === null ? null : Math.max(maxAbsences - count, 0),
        module_absence_at_limit: maxAbsences !== null && maxAbsences > 0 && count >= maxAbsences,
        module_absence_exceeded: maxAbsences !== null && maxAbsences >= 0 && count > maxAbsences,
      };
    });
  }

  async create(dto: CreateAbsenceDto) {
    await this.ensureAbsenceGroupColumn();
    const etudiant = await this.prisma.etudiant.findUnique({
      where: { id_etudiant: dto.etudiant_id },
    });
    if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);

    if (dto.element_id) {
      const element = await this.prisma.element.findUnique({
        where: { id_element: dto.element_id },
      });
      if (!element) throw new BadRequestException(`Élément #${dto.element_id} introuvable.`);
    }

    if (dto.seance_id) {
      const seance = await this.prisma.seance.findUnique({
        where: { id_seance: dto.seance_id },
      });
      if (!seance) throw new BadRequestException(`Séance #${dto.seance_id} introuvable.`);
    }

    if (dto.groupe_id) {
      const groupe = await this.prisma.groupe.findUnique({ where: { id_groupe: dto.groupe_id } });
      if (!groupe) throw new BadRequestException(`Groupe #${dto.groupe_id} introuvable.`);
      const membership = await this.prisma.inscriptionAnnuelle.findFirst({
        where: {
          etudiant_id: dto.etudiant_id,
          OR: [
            { groupe_id: dto.groupe_id },
            { groupes: { some: { groupe_id: dto.groupe_id } } },
          ],
        },
        select: { id_inscription: true },
      });
      if (!membership) {
        throw new BadRequestException("L'etudiant n'appartient pas au groupe TD/TP selectionne.");
      }
    }

    this.logger.log(`Création d'une absence pour l'étudiant #${dto.etudiant_id}`);
    return this.prisma.absence.create({ data: dto });
  }

  async findAll(
    page: number,
    limit: number,
    ecoleId?: number,
    campusId?: number,
    filiereId?: number,
    niveauId?: number,
    anneeId?: number,
    sectionId?: number,
    formationType?: string,
  ) {
    await this.ensureAbsenceGroupColumn();
    const skip = (page - 1) * limit;
    const whereClause: any = {};
    const inscriptionWhere: any = {};

    if (anneeId) {
      inscriptionWhere.annee_id = anneeId;
      const academicYear = await this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: anneeId },
        select: { date_debut: true, date_fin: true },
      });
      const academicYearScopes: any[] = [
        { seance: { is: { edt: { annee_id: anneeId } } } },
        { seance: { is: { affectation: { annee_id: anneeId } } } },
      ];
      if (academicYear?.date_debut && academicYear?.date_fin) {
        academicYearScopes.push({
          date_absence: {
            gte: academicYear.date_debut,
            lte: academicYear.date_fin,
          },
        });
      }
      whereClause.OR = academicYearScopes;
    }

    if (ecoleId || campusId || filiereId || niveauId || sectionId || formationType || anneeId) {
      const filiereFilter: any = {};
      if (ecoleId) {
        filiereFilter.departement = { ecole_id: ecoleId };
      }
      if (formationType) {
        filiereFilter.type = formationType;
      }

      whereClause.etudiant = {
        ...(campusId ? { campus_id: campusId } : {}),
        inscriptions: {
          some: {
            ...inscriptionWhere,
            ...(Object.keys(filiereFilter).length ? { filiere: filiereFilter } : {}),
            ...(filiereId ? { filiere_id: filiereId } : {}),
            ...(niveauId ? { niveau_id: niveauId } : {}),
            ...(sectionId ? {
              OR: [
                { groupe: { section_id: sectionId } },
                { groupes: { some: { groupe: { section_id: sectionId } } } },
              ],
            } : {}),
          },
        },
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.absence.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: { date_absence: "desc" },
        include: {
          groupe: { include: { section: true } },
          etudiant: {
            include: {
              personne: { select: { nom: true, prenom: true } },
              campus: { select: { nom: true, ville: true } },
              inscriptions: {
                ...(anneeId ? { where: { annee_id: anneeId } } : {}),
                orderBy: { date_inscription: "desc" },
                take: 1,
                include: {
                  annee: { select: { id_annee: true, libelle: true, est_active: true } },
                  niveau: true,
                  groupe: { include: { section: true } },
                  filiere: {
                    include: {
                      departement: { include: { ecole: true } },
                    },
                  },
                },
              },
            },
          },
          element: {
            select: this.buildElementAbsenceSelect(anneeId),
          },
          seance: {
            include: {
              affectation: {
                include: {
                  prof: {
                    include: {
                      personne: { select: { nom: true, prenom: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.absence.count({ where: whereClause }),
    ]);

    const enrichedData = await this.attachModuleAbsenceLimits(data, anneeId);

    return {
      data: enrichedData,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByEtudiant(etudiantId: number, anneeId?: number) {
    await this.ensureAbsenceGroupColumn();
    const whereClause: any = { etudiant_id: etudiantId };
    if (anneeId) {
      const academicYear = await this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: anneeId },
        select: { date_debut: true, date_fin: true },
      });
      const academicYearScopes: any[] = [
        { seance: { is: { edt: { annee_id: anneeId } } } },
        { seance: { is: { affectation: { annee_id: anneeId } } } },
      ];
      if (academicYear?.date_debut && academicYear?.date_fin) {
        academicYearScopes.push({
          date_absence: {
            gte: academicYear.date_debut,
            lte: academicYear.date_fin,
          },
        });
      }
      whereClause.OR = academicYearScopes;
    }

    const data = await this.prisma.absence.findMany({
      where: whereClause,
      include: {
        groupe: { include: { section: true } },
        etudiant: {
          include: {
            inscriptions: {
              ...(anneeId ? { where: { annee_id: anneeId } } : {}),
              orderBy: { date_inscription: "desc" },
              take: 1,
              include: {
                annee: { select: { id_annee: true, libelle: true, est_active: true } },
                niveau: true,
                groupe: { include: { section: true } },
                filiere: {
                  include: {
                    departement: { include: { ecole: true } },
                  },
                },
              },
            },
          },
        },
        element: {
          select: this.buildElementAbsenceSelect(anneeId),
        },
        seance: {
          include: {
            affectation: {
              include: {
                prof: {
                  include: {
                    personne: { select: { nom: true, prenom: true } },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { date_absence: "desc" },
    });

    return this.attachModuleAbsenceLimits(data, anneeId);
  }

  async findOne(id: number) {
    await this.ensureAbsenceGroupColumn();
    const absence = await this.prisma.absence.findUnique({
      where: { id_absence: id },
      include: {
        etudiant: { include: { personne: true } },
        groupe: { include: { section: true } },
        element: true,
        seance: true,
      },
    });

    if (!absence) {
      throw new NotFoundException(`Absence #${id} introuvable`);
    }

    return absence;
  }

  async update(id: number, dto: UpdateAbsenceDto) {
    await this.findOne(id);

    if (dto.etudiant_id) {
      const etudiant = await this.prisma.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } });
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
    }

    this.logger.log(`Mise à jour de l'absence #${id}`);
    return this.prisma.absence.update({
      where: { id_absence: id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de l'absence #${id}`);
    return this.prisma.absence.delete({ where: { id_absence: id } });
  }
}
