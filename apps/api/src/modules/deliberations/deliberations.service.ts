import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateDeliberationDto } from "./dto/create-deliberation.dto";
import { UpdateDeliberationDto } from "./dto/update-deliberation.dto";
import {
  CANONICAL_LEVELS_BY_TYPE,
  extractLevelNumberFromNiveau,
  getDurationForFiliereType,
} from "../../common/academic-cycle";
import { autoAssignSections } from "../../common/auto-section-assignment";

type ProgressionStatus = "AUTO_VALIDE" | "A_DELIBERER" | "VALIDE_JURY" | "NON_VALIDE";
type ProgressionDecision = "PENDING" | "PROMOTE" | "REPEAT" | "GRADUATE";
type ReviewDecision = "VALIDE" | "NON_VALIDE";

type ProgressionScope = {
  anneeId: number;
  ecoleId?: number | null;
  formationType: string;
  filiereId: number;
  niveauId: number;
  userId?: number | null;
};

type StudentEvaluation = {
  etudiantId: number;
  moyenneAnnuelle: number;
  failedModulesCount: number;
  totalModules: number;
  estCompense: boolean;
  autoValidated: boolean;
  details: Array<{
    module_id: number;
    module_code: string;
    module_nom: string;
    moyenne: number | null;
    est_valide: boolean;
    elements: Array<{
      element_id: number;
      element_code: string;
      element_nom: string;
      moyenne: number | null;
    }>;
  }>;
};

type TargetInscriptionSyncResult = {
  inscriptionId: number;
  filiereId: number;
  niveauId: number;
  preservedExisting: boolean;
};

@Injectable()
export class DeliberationsService {
  private readonly logger = new Logger(DeliberationsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDeliberationDto, compteId?: number | null, scopeEcoleId?: number) {
    const [campus, annee, filiere, niveau] = await Promise.all([
      this.prisma.campus.findUnique({ where: { id_campus: dto.campus_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
      this.prisma.filiere.findUnique({
        where: { id_filiere: dto.filiere_id },
        include: { departement: { select: { ecole_id: true } } },
      }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: dto.niveau_id } }),
    ]);

    if (!campus) throw new BadRequestException(`Campus #${dto.campus_id} introuvable.`);
    if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
    if (!filiere) throw new BadRequestException(`Filière #${dto.filiere_id} introuvable.`);
    if (!niveau) throw new BadRequestException(`Niveau #${dto.niveau_id} introuvable.`);

    if (scopeEcoleId && filiere.departement?.ecole_id !== scopeEcoleId) {
      throw new NotFoundException(`Filiere #${dto.filiere_id} introuvable.`);
    }

    // Check composite unique constraint
    const existing = await this.prisma.deliberation.findUnique({
      where: {
        annee_id_filiere_id_niveau_id_semestre: {
          annee_id: dto.annee_id,
          filiere_id: dto.filiere_id,
          niveau_id: dto.niveau_id,
          semestre: dto.semestre,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        "Une délibération existe déjà pour cette combinaison année/filière/niveau/semestre/campus.",
      );
    }

    this.logger.log(`Création d'une délibération pour Filière #${dto.filiere_id}, Semestre ${dto.semestre}`);
    const deliberation = await this.prisma.deliberation.create({
      data: {
        campus_id: dto.campus_id,
        annee_id: dto.annee_id,
        filiere_id: dto.filiere_id,
        niveau_id: dto.niveau_id,
        semestre: dto.semestre,
        date_deliberation: dto.date_deliberation,
        pv_contenu: dto.pv_contenu,
        est_validee: dto.est_validee ?? false,
        validee_par: dto.validee_par,
      },
    });

    try {
      for (const override of dto.module_final_overrides || []) {
        await this.updateModuleFinalAverage(
          deliberation.id_deliberation,
          Number(override.etudiant_id),
          Number(override.module_id),
          {
            valeur: Number(override.valeur),
            reason: override.reason || "Modification de la moyenne finale pendant l'enregistrement de la délibération.",
          },
          compteId,
          scopeEcoleId,
        );
      }
      await this.verifyModuleFinalAverageOverrides(
        deliberation.id_deliberation,
        dto.module_final_overrides || [],
      );
    } catch (error) {
      await this.prisma.deliberation.delete({ where: { id_deliberation: deliberation.id_deliberation } }).catch(() => null);
      throw error;
    }

    return deliberation;
  }

  async findAll(page: number, limit: number, scopeEcoleId?: number) {
    const skip = (page - 1) * limit;
    const where: Prisma.DeliberationWhereInput = scopeEcoleId
      ? { filiere: { departement: { ecole_id: scopeEcoleId } } }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.deliberation.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ annee_id: "desc" }, { filiere_id: "asc" }],
        include: {
          annee: { select: { libelle: true } },
          filiere: { select: { nom: true, code: true } },
          niveau: { select: { nom: true } },
          campus: { select: { nom: true } },
          _count: { select: { resultats: true } },
        },
      }),
      this.prisma.deliberation.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number, scopeEcoleId?: number) {
    const deliberation = await this.prisma.deliberation.findFirst({
      where: {
        id_deliberation: id,
        ...(scopeEcoleId ? { filiere: { departement: { ecole_id: scopeEcoleId } } } : {}),
      },
      include: {
        annee: true,
        filiere: true,
        niveau: true,
        campus: true,
        resultats: {
          include: {
            etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
          },
          orderBy: { id_resultat: "asc" },
        },
      },
    });

    if (!deliberation) {
      throw new NotFoundException(`Délibération #${id} introuvable`);
    }

    return deliberation;
  }

  async getNotesReview(id: number, minAverage = 4, maxAverage?: number, scopeEcoleId?: number) {
    const deliberation = await this.prisma.deliberation.findFirst({
      where: {
        id_deliberation: id,
        ...(scopeEcoleId ? { filiere: { departement: { ecole_id: scopeEcoleId } } } : {}),
      },
      include: {
        annee: { select: { id_annee: true, libelle: true } },
        filiere: { select: { id_filiere: true, nom: true, code: true, type: true } },
        niveau: { select: { id_niveau: true, nom: true } },
        campus: { select: { id_campus: true, nom: true } },
      },
    });

    if (!deliberation) {
      throw new NotFoundException(`Délibération #${id} introuvable`);
    }

    const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
      where: {
        annee_id: deliberation.annee_id,
        filiere_id: deliberation.filiere_id,
        niveau_id: deliberation.niveau_id,
        status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        etudiant: { campus_id: deliberation.campus_id },
      },
      include: {
        etudiant: {
          include: {
            personne: { select: { nom: true, prenom: true } },
          },
        },
      },
      orderBy: { id_inscription: "asc" },
    });

    const etudiantIds = inscriptions.map((item) => item.etudiant_id);
    const reviewSemesters = this.getReviewSemesters(String(deliberation.semestre));
    const plans = await this.loadReviewPlansForSemesters({
      anneeId: deliberation.annee_id,
      filiereId: deliberation.filiere_id,
      niveauId: deliberation.niveau_id,
      semestres: reviewSemesters,
      etudiantIds,
    });
    const dispenseMap = await this.loadElementDispenseMap({
      anneeId: deliberation.annee_id,
      filiereId: deliberation.filiere_id,
      etudiantIds,
      elementIds: this.extractPlanElementIds(plans),
    });

    const resultats = await this.prisma.resultat.findMany({
      where: { deliberation_id: id },
    });
    const resultatByStudent = new Map(resultats.map((item) => [Number(item.etudiant_id), item]));
    const moduleOverrideMap = await this.loadModuleFinalAverageOverrides(id);
    const validationThreshold = this.getValidationThreshold(String(deliberation.filiere.type));

    const rows = inscriptions.map((inscription) => {
      const etudiantId = inscription.etudiant_id;
      const resultat = resultatByStudent.get(Number(etudiantId));
      const modules = plans.map((plan: any) => {
        const elements = (plan.module.elements || []).map((element: any) => {
          const dispensed = this.isElementDispensed(dispenseMap, etudiantId, element.id_element);
          const notes = (element.controles || []).map((controle: any) => {
            const note = (controle.notes || []).find((item: any) => Number(item.etudiant_id) === Number(etudiantId));
            const coefficient = Number(controle.coefficient || 1);
            const valeur = note
              ? (note.est_absent && !note.est_justifie ? 0 : Number(note.valeur ?? 0))
              : null;

            return {
              note_id: note?.id_note ?? null,
              controle_id: controle.id_controle,
              controle_libelle: controle.libelle,
              type: controle.type,
              session_type: controle.session?.type ?? null,
              session_libelle: controle.session?.libelle ?? null,
              coefficient,
              valeur,
              est_absent: Boolean(note?.est_absent),
              est_justifie: Boolean(note?.est_justifie),
            };
          });

          const elementResult = this.computeElementResultFromControls(element.controles || [], etudiantId, validationThreshold);

          return {
            element_id: element.id_element,
            element_code: element.code,
            element_nom: element.nom,
            poids_filieres: element.poids_filieres || [],
            moyenne: dispensed ? null : elementResult.officialAverage,
            moyenne_avant_rattrapage: dispensed ? null : elementResult.initialAverage,
            moyenne_apres_rattrapage: dispensed ? null : elementResult.retakeAverage,
            has_rattrapage: !dispensed && elementResult.hasRetake,
            dispense: dispensed,
            est_dispense: dispensed,
            notes,
          };
        });

        const moyenneCalculee = this.computeModuleAverage(elements, deliberation.filiere_id, validationThreshold);
        const override = moduleOverrideMap.get(this.moduleOverrideKey(etudiantId, plan.module.id_module));
        const moyenne = override ? Number(override.final_average) : moyenneCalculee;

        return {
          module_id: plan.module.id_module,
          module_code: plan.module.code,
          module_nom: plan.module.nom,
          semestre: String(plan.review_semestre || deliberation.semestre),
          moyenne,
          moyenne_calculee: moyenneCalculee,
          moyenne_modifiee: Boolean(override),
          elements,
        };
      });

      const moyennesSemestres = this.computeSemesterAverages(modules, reviewSemesters);
      const semestresComplets = this.areReviewSemestersComplete(moyennesSemestres, reviewSemesters);
      const moyenneTotale = semestresComplets
        ? this.computeGeneralAverage(moyennesSemestres, reviewSemesters)
        : null;

      return {
        etudiant_id: etudiantId,
        code_apogee: inscription.etudiant.code_apogee,
        code_massar: inscription.etudiant.code_massar,
        nom: inscription.etudiant.personne?.nom,
        prenom: inscription.etudiant.personne?.prenom,
        moyenne_totale: moyenneTotale,
        moyenne_generale: moyenneTotale,
        moyennes_semestres: moyennesSemestres,
        semestres_complets: semestresComplets,
        modules_count: modules.length,
        resultat: resultat
          ? {
              id_resultat: resultat.id_resultat,
              decision: resultat.decision,
              moyenne_s1: resultat.moyenne_s1 === null ? null : Number(resultat.moyenne_s1),
              moyenne_s2: resultat.moyenne_s2 === null ? null : Number(resultat.moyenne_s2),
              moyenne_annuelle: resultat.moyenne_annuelle === null ? null : Number(resultat.moyenne_annuelle),
              est_compense: resultat.est_compense,
            }
          : null,
        modules,
      };
    });

    const reviewMaxAverage = Number.isFinite(Number(maxAverage)) ? Number(maxAverage) : validationThreshold;
    const rankedStudents = rows
      .sort((a, b) => {
        const aAverage = a.moyenne_totale === null || a.moyenne_totale === undefined ? -1 : Number(a.moyenne_totale);
        const bAverage = b.moyenne_totale === null || b.moyenne_totale === undefined ? -1 : Number(b.moyenne_totale);
        if (aAverage !== bAverage) return bAverage - aAverage;
        return `${a.nom || ""} ${a.prenom || ""}`.localeCompare(`${b.nom || ""} ${b.prenom || ""}`);
      })
      .map((row, index) => ({
        ...row,
        rang: index + 1,
        seuil_validation: validationThreshold,
        est_valide_calcule: row.resultat
          ? row.resultat.decision === "VALIDE"
          : row.semestres_complets && row.moyenne_totale !== null && row.moyenne_totale >= validationThreshold,
        eligible_deliberation: !row.resultat
          && row.semestres_complets
          && row.moyenne_totale !== null
          && row.moyenne_totale > minAverage
          && row.moyenne_totale < reviewMaxAverage,
      }));

    const data = rankedStudents.filter((row) => row.eligible_deliberation);

    return {
      deliberation: {
        id_deliberation: deliberation.id_deliberation,
        annee: deliberation.annee,
        filiere: deliberation.filiere,
        niveau: deliberation.niveau,
        campus: deliberation.campus,
        semestre: deliberation.semestre,
        semestres_affiches: reviewSemesters,
      },
      thresholds: { minAverage, maxAverage: reviewMaxAverage },
      validationThreshold,
      totalStudents: inscriptions.length,
      rankedStudents,
      data,
    };
  }

  async getNotesReviewByScope(input: {
    anneeId?: number;
    ecoleId?: number;
    filiereId?: number;
    niveauId?: number;
    semestre?: string;
    campusId?: number;
    minAverage?: number;
    maxAverage?: number;
  }) {
    const anneeId = Number(input.anneeId || 0);
    const filiereId = Number(input.filiereId || 0);
    const niveauId = Number(input.niveauId || 0);
    const semestre = String(input.semestre || "").trim().toUpperCase();
    const minAverage = Number.isFinite(Number(input.minAverage)) ? Number(input.minAverage) : 4;

    if (!anneeId || !filiereId || !niveauId || !semestre) {
      throw new BadRequestException("Annee, filiere, niveau et semestre sont requis pour previsualiser les notes.");
    }

    const [annee, filiere, niveau, campus] = await Promise.all([
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: anneeId }, select: { id_annee: true, libelle: true } }),
      this.prisma.filiere.findFirst({
        where: {
          id_filiere: filiereId,
          ...(input.ecoleId ? { departement: { ecole_id: Number(input.ecoleId) } } : {}),
        },
        select: { id_filiere: true, nom: true, code: true, type: true },
      }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: niveauId }, select: { id_niveau: true, nom: true } }),
      input.campusId
        ? this.prisma.campus.findUnique({ where: { id_campus: Number(input.campusId) }, select: { id_campus: true, nom: true } })
        : null,
    ]);

    if (!annee) throw new BadRequestException(`Annee #${anneeId} introuvable.`);
    if (!filiere) throw new BadRequestException(`Filiere #${filiereId} introuvable.`);
    if (!niveau) throw new BadRequestException(`Niveau #${niveauId} introuvable.`);

    const inscriptions = await this.prisma.inscriptionAnnuelle.findMany({
      where: {
        annee_id: anneeId,
        filiere_id: filiereId,
        niveau_id: niveauId,
        status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        ...(input.campusId ? { etudiant: { campus_id: Number(input.campusId) } } : {}),
      },
      include: {
        etudiant: {
          include: {
            personne: { select: { nom: true, prenom: true } },
          },
        },
      },
      orderBy: { id_inscription: "asc" },
    });

    const etudiantIds = inscriptions.map((item) => item.etudiant_id);
    const reviewSemesters = this.getReviewSemesters(semestre);
    const plans = await this.loadReviewPlansForSemesters({
      anneeId,
      filiereId,
      niveauId,
      semestres: reviewSemesters,
      etudiantIds,
    });
    const dispenseMap = await this.loadElementDispenseMap({
      anneeId,
      filiereId,
      etudiantIds,
      elementIds: this.extractPlanElementIds(plans),
    });
    const validationThreshold = this.getValidationThreshold(String(filiere.type));

    const rows = inscriptions.map((inscription) => {
      const etudiantId = inscription.etudiant_id;
      const modules = plans.map((plan: any) => {
        const elements = (plan.module.elements || []).map((element: any) => {
          const dispensed = this.isElementDispensed(dispenseMap, etudiantId, element.id_element);
          const notes = (element.controles || []).map((controle: any) => {
            const note = (controle.notes || []).find((item: any) => Number(item.etudiant_id) === Number(etudiantId));
            const coefficient = Number(controle.coefficient || 1);
            const valeur = note
              ? (note.est_absent && !note.est_justifie ? 0 : Number(note.valeur ?? 0))
              : null;

            return {
              note_id: note?.id_note ?? null,
              controle_id: controle.id_controle,
              controle_libelle: controle.libelle,
              type: controle.type,
              session_type: controle.session?.type ?? null,
              session_libelle: controle.session?.libelle ?? null,
              coefficient,
              valeur,
              est_absent: Boolean(note?.est_absent),
              est_justifie: Boolean(note?.est_justifie),
            };
          });

          const elementResult = this.computeElementResultFromControls(element.controles || [], etudiantId, validationThreshold);

          return {
            element_id: element.id_element,
            element_code: element.code,
            element_nom: element.nom,
            poids_filieres: element.poids_filieres || [],
            moyenne: dispensed ? null : elementResult.officialAverage,
            moyenne_avant_rattrapage: dispensed ? null : elementResult.initialAverage,
            moyenne_apres_rattrapage: dispensed ? null : elementResult.retakeAverage,
            has_rattrapage: !dispensed && elementResult.hasRetake,
            dispense: dispensed,
            est_dispense: dispensed,
            notes,
          };
        });

        const moyenne = this.computeModuleAverage(elements, filiereId, validationThreshold);

        return {
          module_id: plan.module.id_module,
          module_code: plan.module.code,
          module_nom: plan.module.nom,
          semestre: String(plan.review_semestre || semestre),
          moyenne,
          moyenne_calculee: moyenne,
          moyenne_modifiee: false,
          elements,
        };
      });

      const moyennesSemestres = this.computeSemesterAverages(modules, reviewSemesters);
      const semestresComplets = this.areReviewSemestersComplete(moyennesSemestres, reviewSemesters);
      const moyenneTotale = semestresComplets
        ? this.computeGeneralAverage(moyennesSemestres, reviewSemesters)
        : null;

      return {
        etudiant_id: etudiantId,
        code_apogee: inscription.etudiant.code_apogee,
        code_massar: inscription.etudiant.code_massar,
        nom: inscription.etudiant.personne?.nom,
        prenom: inscription.etudiant.personne?.prenom,
        moyenne_totale: moyenneTotale,
        moyenne_generale: moyenneTotale,
        moyennes_semestres: moyennesSemestres,
        semestres_complets: semestresComplets,
        modules_count: modules.length,
        resultat: null,
        modules,
      };
    });

    const reviewMaxAverage = Number.isFinite(Number(input.maxAverage)) ? Number(input.maxAverage) : validationThreshold;
    const rankedStudents = rows
      .sort((a, b) => {
        const aAverage = a.moyenne_totale === null || a.moyenne_totale === undefined ? -1 : Number(a.moyenne_totale);
        const bAverage = b.moyenne_totale === null || b.moyenne_totale === undefined ? -1 : Number(b.moyenne_totale);
        if (aAverage !== bAverage) return bAverage - aAverage;
        return `${a.nom || ""} ${a.prenom || ""}`.localeCompare(`${b.nom || ""} ${b.prenom || ""}`);
      })
      .map((row, index) => ({
        ...row,
        rang: index + 1,
        seuil_validation: validationThreshold,
        est_valide_calcule: row.semestres_complets && row.moyenne_totale !== null && row.moyenne_totale >= validationThreshold,
        eligible_deliberation: row.semestres_complets
          && row.moyenne_totale !== null
          && row.moyenne_totale > minAverage
          && row.moyenne_totale < reviewMaxAverage,
      }));

    return {
      deliberation: {
        id_deliberation: null,
        annee,
        filiere,
        niveau,
        campus,
        semestre,
        semestres_affiches: reviewSemesters,
      },
      thresholds: { minAverage, maxAverage: reviewMaxAverage },
      validationThreshold,
      totalStudents: inscriptions.length,
      rankedStudents,
      data: rankedStudents.filter((row) => row.eligible_deliberation),
    };
  }

  async decideNotesReviewStudent(
    id: number,
    etudiantId: number,
    body: { decision: ReviewDecision; reason?: string },
    compteId?: number | null,
    scopeEcoleId?: number,
  ) {
    if (!["VALIDE", "NON_VALIDE"].includes(body.decision)) {
      throw new BadRequestException("Decision invalide.");
    }

    const deliberation = await this.prisma.deliberation.findFirst({
      where: {
        id_deliberation: id,
        ...(scopeEcoleId ? { filiere: { departement: { ecole_id: scopeEcoleId } } } : {}),
      },
      include: {
        annee: { select: { id_annee: true, libelle: true } },
        filiere: {
          select: {
            id_filiere: true,
            nom: true,
            code: true,
            type: true,
            departement: { select: { ecole_id: true } },
          },
        },
        niveau: { select: { id_niveau: true, code: true, nom: true } },
      },
    });
    if (!deliberation) {
      throw new NotFoundException(`Délibération #${id} introuvable`);
    }

    const existing = await this.prisma.resultat.findUnique({
      where: {
        etudiant_id_deliberation_id: {
          etudiant_id: etudiantId,
          deliberation_id: id,
        },
      },
    });
    if (existing) {
      throw new ConflictException("Cet etudiant a deja une decision enregistree pour cette deliberation.");
    }

    const review = await this.getNotesReview(id, 4, undefined, scopeEcoleId);
    const student = review.data.find((item) => Number(item.etudiant_id) === Number(etudiantId));
    if (!student) {
      throw new BadRequestException(
        `Cet etudiant n'est pas eligible dans la liste de deliberation ${review.thresholds.minAverage} < moyenne < ${review.thresholds.maxAverage}.`,
      );
    }
    if (student.moyenne_totale === null || student.moyenne_totale === undefined) {
      throw new BadRequestException("Les notes de cet etudiant sont incompletes pour cette deliberation.");
    }

    const isValidation = body.decision === "VALIDE";
    const studentAverage = Number(student.moyenne_totale);
    const officialAverage = isValidation ? review.validationThreshold : studentAverage;
    const displayedSemesters = review.deliberation.semestres_affiches || [String(deliberation.semestre)];
    const semesterData = displayedSemesters.length > 1
      ? {
          moyenne_s1: student.moyennes_semestres?.[displayedSemesters[0]] ?? null,
          moyenne_s2: student.moyennes_semestres?.[displayedSemesters[1]] ?? null,
        }
      : this.getSemesterResultData(String(deliberation.semestre), studentAverage);

    if (isValidation && this.isAnnualReviewSemester(String(deliberation.semestre))) {
      await this.ensureProgressionTable();
    }

    const { resultat, progression } = await this.prisma.$transaction(async (tx) => {
      const resultat = await tx.resultat.create({
        data: {
          etudiant_id: etudiantId,
          deliberation_id: id,
          ...semesterData,
          moyenne_annuelle: officialAverage,
          decision: body.decision as any,
          mention: isValidation ? "PASSABLE" as any : null,
          est_compense: isValidation,
        },
        include: {
          etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
          deliberation: {
            include: {
              annee: { select: { libelle: true } },
              filiere: { select: { nom: true, code: true } },
              niveau: { select: { nom: true } },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          compte_id: compteId || null,
          action: isValidation ? "DELIBERATION_VALIDATION_FORCEE" : "DELIBERATION_MAINTIEN_NOTE",
          entite: "Resultat",
          entite_id: resultat.id_resultat,
          ancienne_valeur: JSON.stringify({
            deliberation_id: id,
            etudiant_id: etudiantId,
            moyenne_calculee: studentAverage,
            decision: "A_DELIBERER",
          }),
          nouvelle_valeur: JSON.stringify({
            deliberation_id: id,
            etudiant_id: etudiantId,
            decision: body.decision,
            moyenne_originale: studentAverage,
            moyenne_officielle: officialAverage,
            seuil_validation: review.validationThreshold,
            note_forcee: isValidation,
            semestre: deliberation.semestre,
            reason: body.reason || null,
          }),
        },
      });

      const progression = isValidation
        ? await this.syncValidatedReviewProgression({
          deliberation,
          student,
          officialAverage,
          reason: body.reason || null,
          compteId: compteId || null,
        }, tx)
        : null;

      return { resultat, progression };
    });

    return {
      resultat,
      progression,
      decision: body.decision,
      moyenne_originale: studentAverage,
      moyenne_officielle: officialAverage,
    };
  }

  async updateModuleFinalAverage(
    id: number,
    etudiantId: number,
    moduleId: number,
    body: { valeur: number; reason?: string },
    compteId?: number | null,
    scopeEcoleId?: number,
  ) {
    const valeur = Number(body.valeur);
    if (!Number.isFinite(valeur) || valeur < 0 || valeur > 20) {
      throw new BadRequestException("La moyenne finale du module doit être comprise entre 0 et 20.");
    }

    const review = await this.getNotesReview(id, 4, undefined, scopeEcoleId);
    const student = review.rankedStudents.find((item: any) => Number(item.etudiant_id) === Number(etudiantId));
    if (!student) {
      throw new BadRequestException("Cet étudiant ne fait pas partie de cette délibération.");
    }
    const module = student.modules.find((item: any) => Number(item.module_id) === Number(moduleId));
    if (!module) {
      throw new BadRequestException("Ce module ne fait pas partie de la période affichée par cette délibération.");
    }

    await this.ensureModuleFinalAverageOverrideTable();
    const [existing] = await this.prisma.$queryRaw<any[]>`
      SELECT id_override, final_average, original_average
      FROM "DeliberationModuleFinalAverage"
      WHERE deliberation_id = ${id}
        AND etudiant_id = ${etudiantId}
        AND module_id = ${moduleId}
      LIMIT 1
    `;

    const originalAverage = module.moyenne_calculee === null || module.moyenne_calculee === undefined
      ? null
      : Number(module.moyenne_calculee);
    const [saved] = await this.prisma.$queryRaw<any[]>`
      INSERT INTO "DeliberationModuleFinalAverage" (
        deliberation_id,
        etudiant_id,
        module_id,
        semestre,
        original_average,
        final_average,
        updated_by,
        updated_at
      ) VALUES (
        ${id},
        ${etudiantId},
        ${moduleId},
        ${String(module.semestre)},
        ${originalAverage},
        ${valeur},
        ${compteId || null},
        now()
      )
      ON CONFLICT (deliberation_id, etudiant_id, module_id)
      DO UPDATE SET
        final_average = EXCLUDED.final_average,
        semestre = EXCLUDED.semestre,
        updated_by = EXCLUDED.updated_by,
        updated_at = now()
      RETURNING *
    `;

    await this.prisma.auditLog.create({
      data: {
        compte_id: compteId || null,
        action: "DELIBERATION_MODULE_FINAL_AVERAGE_UPDATE",
        entite: "DeliberationModuleFinalAverage",
        entite_id: Number(saved.id_override),
        ancienne_valeur: JSON.stringify({
          deliberation_id: id,
          etudiant_id: etudiantId,
          module_id: moduleId,
          moyenne_calculee: originalAverage,
          moyenne_finale: existing ? Number(existing.final_average) : originalAverage,
        }),
        nouvelle_valeur: JSON.stringify({
          deliberation_id: id,
          etudiant_id: etudiantId,
          module_id: moduleId,
          semestre: module.semestre,
          moyenne_calculee: originalAverage,
          moyenne_finale: valeur,
          reason: body.reason || null,
        }),
      },
    });

    const refreshed = await this.getNotesReview(id, 4, undefined, scopeEcoleId);
    return refreshed.rankedStudents.find((item: any) => Number(item.etudiant_id) === Number(etudiantId));
  }

  async update(id: number, dto: UpdateDeliberationDto, compteId?: number | null, scopeEcoleId?: number) {
    const existing = await this.findOne(id, scopeEcoleId);

    this.logger.log(`Mise à jour de la délibération #${id}`);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deliberation.update({
        where: { id_deliberation: id },
        data: {
          ...(dto.date_deliberation !== undefined && { date_deliberation: dto.date_deliberation }),
          ...(dto.pv_contenu !== undefined && { pv_contenu: dto.pv_contenu }),
          ...(dto.est_validee !== undefined && { est_validee: dto.est_validee }),
          ...(dto.validee_par !== undefined && { validee_par: dto.validee_par }),
        },
      });

      await tx.auditLog.create({
        data: {
          compte_id: compteId || null,
          action: "UPDATE",
          entite: "Deliberation",
          entite_id: id,
          ancienne_valeur: JSON.stringify({
            date_deliberation: existing.date_deliberation,
            pv_contenu: existing.pv_contenu,
            est_validee: existing.est_validee,
          }),
          nouvelle_valeur: JSON.stringify({
            date_deliberation: updated.date_deliberation,
            pv_contenu: updated.pv_contenu,
            est_validee: updated.est_validee,
          }),
        },
      });

      return updated;
    });
  }

  async remove(id: number, scopeEcoleId?: number) {
    await this.findOne(id, scopeEcoleId);

    this.logger.log(`Suppression de la délibération #${id}`);
    return this.prisma.$transaction(async (tx) => {
      await tx.resultat.deleteMany({ where: { deliberation_id: id } });
      await tx.membreJury.deleteMany({ where: { deliberation_id: id } });
      return tx.deliberation.delete({ where: { id_deliberation: id } });
    });
  }

  async processAnnualProgression(scope: ProgressionScope) {
    await this.ensureProgressionTable();
    return this.prisma.$transaction(async (tx) => this.applyAnnualProgression(scope, tx));
  }

  async processAnnualProgressionInTransaction(scope: ProgressionScope, tx: any) {
    await this.ensureProgressionTable();
    return this.applyAnnualProgression(scope, tx);
  }

  async simulateAnnualProgression(scope: ProgressionScope) {
    const [sourceYear, filiere, niveau, targetYear] = await Promise.all([
      this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: scope.anneeId },
      }),
      this.prisma.filiere.findFirst({
        where: {
          id_filiere: scope.filiereId,
          type: scope.formationType as any,
          ...(scope.ecoleId ? { departement: { ecole_id: scope.ecoleId } } : {}),
        },
        include: { departement: true },
      }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: scope.niveauId } }),
      this.findNextAcademicYear(scope.anneeId),
    ]);

    if (!sourceYear) throw new BadRequestException(`Annee #${scope.anneeId} introuvable.`);
    if (!filiere) throw new BadRequestException("Filiere introuvable ou incompatible avec le type de formation.");
    if (!niveau) throw new BadRequestException(`Niveau #${scope.niveauId} introuvable.`);

    const currentLevelNumber = extractLevelNumberFromNiveau(niveau);
    const duration = getDurationForFiliereType(String(filiere.type));
    const isFinalLevel = Boolean(currentLevelNumber && currentLevelNumber >= duration);
    const targetNiveau = isFinalLevel
      ? null
      : await this.findNextNiveau(String(filiere.type), currentLevelNumber);

    if (!isFinalLevel && !targetNiveau) {
      throw new BadRequestException("Impossible de determiner le niveau suivant pour cette filiere.");
    }
    const students = await this.prisma.inscriptionAnnuelle.findMany({
      where: {
        annee_id: scope.anneeId,
        filiere_id: scope.filiereId,
        niveau_id: scope.niveauId,
        status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        ...(scope.ecoleId
          ? { filiere: { departement: { ecole_id: scope.ecoleId } } }
          : {}),
      },
      include: {
        etudiant: {
          select: {
            id_etudiant: true,
            personne_id: true,
            campus_id: true,
            code_apogee: true,
            code_massar: true,
            personne: { select: { nom: true, prenom: true } },
          },
        },
      },
      orderBy: { id_inscription: "asc" },
    });

    const modules = await this.loadScopeModules(scope.anneeId, scope.filiereId, niveau);
    const progressionStudentIds = students.map((item) => item.etudiant_id);
    const progressionDispenseMap = await this.loadElementDispenseMap({
      anneeId: scope.anneeId,
      filiereId: scope.filiereId,
      etudiantIds: progressionStudentIds,
      elementIds: this.extractPlanElementIds(modules),
    });
    const evaluations = await this.evaluateStudents(
      progressionStudentIds,
      modules,
      String(filiere.type),
      scope.filiereId,
      progressionDispenseMap,
    );
    const annualJuryResultByStudent = await this.loadAnnualDeliberationResultMap(scope, progressionStudentIds, niveau);
    const existingRows = await this.findProgressionRows(scope);
    const existingByStudent = new Map(existingRows.map((row: any) => [Number(row.etudiant_id), row]));
    const validationThreshold = this.getValidationThreshold(String(filiere.type));

    let autoValidated = 0;
    let pending = 0;
    let preserved = 0;
    let promoted = 0;
    let graduated = 0;
    let repeated = 0;
    const rows: any[] = [];

    for (const inscription of students) {
      const existing = existingByStudent.get(inscription.etudiant_id);
      const evaluation = evaluations.get(inscription.etudiant_id) || this.emptyEvaluation(inscription.etudiant_id);
      if (existing && ["VALIDE_JURY", "NON_VALIDE"].includes(existing.status)) {
        preserved += 1;
        if (existing.decision === "PROMOTE") promoted += 1;
        if (existing.decision === "GRADUATE") graduated += 1;
        if (existing.decision === "REPEAT") repeated += 1;
        rows.push({
          etudiant_id: inscription.etudiant_id,
          nom: inscription.etudiant?.personne?.nom,
          prenom: inscription.etudiant?.personne?.prenom,
          code_apogee: inscription.etudiant?.code_apogee,
          status: existing.status,
          decision: existing.decision,
          moyenne_annuelle: Number(existing.moyenne_annuelle ?? evaluation.moyenneAnnuelle),
          failed_modules_count: Number(existing.failed_modules_count ?? evaluation.failedModulesCount),
          total_modules: Number(existing.total_modules ?? evaluation.totalModules),
          est_compense: Boolean(existing.est_compense ?? evaluation.estCompense),
          reason: existing.reason || "Decision deja enregistree.",
          details: evaluation.details,
          preserved: true,
        });
        continue;
      }

      const juryResult = annualJuryResultByStudent.get(Number(inscription.etudiant_id));
      if (juryResult) {
        const isJuryValidation = juryResult.decision === "VALIDE";
        const action = isJuryValidation ? (isFinalLevel ? "GRADUATE" : "PROMOTE") : "REPEAT";
        const officialAverage = isJuryValidation
          ? Number(juryResult.moyenne_annuelle ?? validationThreshold)
          : evaluation.moyenneAnnuelle;

        if (action === "PROMOTE") promoted += 1;
        if (action === "GRADUATE") graduated += 1;
        if (action === "REPEAT") repeated += 1;

        rows.push({
          etudiant_id: inscription.etudiant_id,
          nom: inscription.etudiant?.personne?.nom,
          prenom: inscription.etudiant?.personne?.prenom,
          code_apogee: inscription.etudiant?.code_apogee,
          status: isJuryValidation ? "VALIDE_JURY" : "NON_VALIDE",
          decision: action,
          moyenne_annuelle: officialAverage,
          failed_modules_count: evaluation.failedModulesCount,
          total_modules: evaluation.totalModules,
          est_compense: Boolean(juryResult.est_compense),
          reason: isJuryValidation
            ? "Validation enregistree par deliberation."
            : "Non validation enregistree par deliberation.",
          details: evaluation.details,
          preserved: false,
        });
        continue;
      }

      if (evaluation.autoValidated) {
        autoValidated += 1;
        const action = isFinalLevel ? "GRADUATE" : "PROMOTE";

        if (action === "PROMOTE") promoted += 1;
        if (action === "GRADUATE") graduated += 1;
        rows.push({
          etudiant_id: inscription.etudiant_id,
          nom: inscription.etudiant?.personne?.nom,
          prenom: inscription.etudiant?.personne?.prenom,
          code_apogee: inscription.etudiant?.code_apogee,
          status: "AUTO_VALIDE",
          decision: action,
          moyenne_annuelle: evaluation.moyenneAnnuelle,
          failed_modules_count: evaluation.failedModulesCount,
          total_modules: evaluation.totalModules,
          est_compense: evaluation.estCompense,
          reason: evaluation.estCompense ? "Validation automatique par compensation." : "Validation automatique: tous les modules sont valides.",
          details: evaluation.details,
          preserved: false,
        });
      } else {
        repeated += 1;
        rows.push({
          etudiant_id: inscription.etudiant_id,
          nom: inscription.etudiant?.personne?.nom,
          prenom: inscription.etudiant?.personne?.prenom,
          code_apogee: inscription.etudiant?.code_apogee,
          status: "NON_VALIDE",
          decision: "REPEAT",
          moyenne_annuelle: evaluation.moyenneAnnuelle,
          failed_modules_count: evaluation.failedModulesCount,
          total_modules: evaluation.totalModules,
          est_compense: evaluation.estCompense,
          reason: "Moyenne annuelle insuffisante: redoublement automatique.",
          details: evaluation.details,
          preserved: false,
        });
      }
    }

    return {
      total: students.length,
      autoValidated,
      pending,
      preserved,
      promoted,
      graduated,
      repeated,
      targetYear: targetYear ? { id_annee: targetYear.id_annee, libelle: targetYear.libelle } : null,
      targetNiveau: targetNiveau ? { id_niveau: targetNiveau.id_niveau, code: targetNiveau.code, nom: targetNiveau.nom } : null,
      modules: modules.length,
      rows,
    };
  }

  private async applyAnnualProgression(scope: ProgressionScope, db: any = this.prisma) {
    await this.ensureProgressionTable();
    const simulation = await this.simulateAnnualProgression(scope);
    const targetYear = await this.findOrCreateNextAcademicYear(scope.anneeId, db);
    const targetYearId = targetYear?.id_annee || null;
    const targetNiveauId = simulation.targetNiveau?.id_niveau || null;

    if (!targetYearId && simulation.rows.some((row: any) => row.decision !== "GRADUATE")) {
      throw new BadRequestException("Impossible de determiner ou creer la prochaine annee universitaire.");
    }
    if (targetYearId) {
      await this.copyAcademicConfigurationToNextYear({
        sourceYearId: scope.anneeId,
        targetYearId,
        filiereId: scope.filiereId,
      }, db);
    }

    const students = await db.inscriptionAnnuelle.findMany({
      where: {
        annee_id: scope.anneeId,
        filiere_id: scope.filiereId,
        niveau_id: scope.niveauId,
        status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        ...(scope.ecoleId
          ? { filiere: { departement: { ecole_id: scope.ecoleId } } }
          : {}),
      },
      include: {
        etudiant: {
          select: {
            id_etudiant: true,
            personne_id: true,
            campus_id: true,
            code_apogee: true,
            code_massar: true,
            personne: { select: { nom: true, prenom: true } },
          },
        },
      },
      orderBy: { id_inscription: "asc" },
    });
    const studentById = new Map(students.map((item: any) => [Number(item.etudiant_id), item]));

    for (const row of simulation.rows) {
      if (row.preserved) continue;
      const inscription = studentById.get(Number(row.etudiant_id));
      if (!inscription) continue;

      const details = row.details || [];
      const evaluation: StudentEvaluation = {
        etudiantId: Number(row.etudiant_id),
        moyenneAnnuelle: Number(row.moyenne_annuelle || 0),
        failedModulesCount: Number(row.failed_modules_count || 0),
        totalModules: Number(row.total_modules || 0),
        estCompense: Boolean(row.est_compense),
        autoValidated: row.status === "AUTO_VALIDE",
        details,
      };
      let targetSync: TargetInscriptionSyncResult | null = null;
      if (row.decision === "PROMOTE" && targetYearId && targetNiveauId) {
        targetSync = await this.createOrReuseTargetInscription({
          etudiantId: Number(row.etudiant_id),
          anneeId: targetYearId,
          filiereId: scope.filiereId,
          niveauId: targetNiveauId,
          estRedoublant: false,
          preserveExistingDifferentPath: true,
        }, db);
      } else if (row.decision === "REPEAT" && targetYearId) {
        targetSync = await this.createOrReuseTargetInscription({
          etudiantId: Number(row.etudiant_id),
          anneeId: targetYearId,
          filiereId: scope.filiereId,
          niveauId: scope.niveauId,
          estRedoublant: true,
        }, db);
      }
      const rowTargetNiveauId = targetSync?.niveauId ?? (row.decision === "REPEAT" ? scope.niveauId : targetNiveauId);
      const targetInscriptionId = targetSync?.inscriptionId ?? null;

      await this.upsertProgression({
        scope,
        inscription,
        targetYearId,
        targetNiveauId: rowTargetNiveauId,
        status: row.status,
        decision: row.decision,
        evaluation,
        targetInscriptionId,
        reason: row.reason,
        decidedBy: row.decision === "PENDING" ? null : scope.userId || null,
      }, db);
    }

    return {
      total: simulation.total,
      autoValidated: simulation.autoValidated,
      pending: simulation.pending,
      preserved: simulation.preserved,
      promoted: simulation.promoted,
      graduated: simulation.graduated,
      repeated: simulation.repeated,
      targetYear: targetYear ? { id_annee: targetYear.id_annee, libelle: targetYear.libelle } : simulation.targetYear,
      targetNiveau: simulation.targetNiveau,
      modules: simulation.modules,
    };
  }

  async listProgressions(query: {
    anneeId?: number;
    ecoleId?: number;
    filiereId?: number;
    niveauId?: number;
    status?: string;
  }) {
    await this.ensureProgressionTable();
    const filters: Prisma.Sql[] = [];

    if (query.anneeId) filters.push(Prisma.sql`ap.source_annee_id = ${query.anneeId}`);
    if (query.ecoleId) filters.push(Prisma.sql`ap.ecole_id = ${query.ecoleId}`);
    if (query.filiereId) filters.push(Prisma.sql`ap.filiere_id = ${query.filiereId}`);
    if (query.niveauId) filters.push(Prisma.sql`ap.current_niveau_id = ${query.niveauId}`);
    if (query.status) filters.push(Prisma.sql`ap.status = ${query.status}`);

    const where = filters.length ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}` : Prisma.empty;
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT
        ap.*,
        source_year.libelle AS source_annee_libelle,
        target_year.libelle AS target_annee_libelle,
        f.nom AS filiere_nom,
        f.code AS filiere_code,
        current_niveau.nom AS current_niveau_nom,
        current_niveau.code AS current_niveau_code,
        target_niveau.nom AS target_niveau_nom,
        target_niveau.code AS target_niveau_code,
        p.nom AS etudiant_nom,
        p.prenom AS etudiant_prenom,
        e.code_apogee,
        e.code_massar
      FROM "AcademicProgression" ap
      JOIN "AnneeUniversitaire" source_year ON source_year.id_annee = ap.source_annee_id
      LEFT JOIN "AnneeUniversitaire" target_year ON target_year.id_annee = ap.target_annee_id
      JOIN "Filiere" f ON f.id_filiere = ap.filiere_id
      JOIN "NiveauEtude" current_niveau ON current_niveau.id_niveau = ap.current_niveau_id
      LEFT JOIN "NiveauEtude" target_niveau ON target_niveau.id_niveau = ap.target_niveau_id
      JOIN "Etudiant" e ON e.id_etudiant = ap.etudiant_id
      JOIN "Personne" p ON p.id_personne = e.personne_id
      ${where}
      ORDER BY ap.status ASC, p.nom ASC, p.prenom ASC
    `;

    return { data: rows };
  }

  async decideProgression(
    id: number,
    body: { decision: "VALIDE" | "NON_VALIDE"; reason?: string },
    userId?: number | null,
    scopeEcoleId?: number,
  ) {
    await this.ensureProgressionTable();
    if (!["VALIDE", "NON_VALIDE"].includes(body.decision)) {
      throw new BadRequestException("Decision invalide.");
    }

    const schoolScope = scopeEcoleId
      ? Prisma.sql`AND ecole_id = ${scopeEcoleId}`
      : Prisma.empty;
    const [row] = await this.prisma.$queryRaw<any[]>`
      SELECT *
      FROM "AcademicProgression"
      WHERE id_progression = ${id}
        ${schoolScope}
      LIMIT 1
    `;
    if (!row) throw new NotFoundException(`Progression #${id} introuvable.`);

    if (!row.target_annee_id && body.decision === "NON_VALIDE") {
      throw new BadRequestException("Aucune annee universitaire suivante n'est associee a cette progression.");
    }

    const isValidation = body.decision === "VALIDE";
    const shouldGraduate = isValidation && !row.target_niveau_id;
    const targetNiveauId = isValidation ? row.target_niveau_id : row.current_niveau_id;
    const targetSync = shouldGraduate
      ? null
      : await this.createOrReuseTargetInscription({
        etudiantId: Number(row.etudiant_id),
        anneeId: Number(row.target_annee_id),
        filiereId: Number(row.filiere_id),
        niveauId: Number(targetNiveauId),
        estRedoublant: !isValidation,
        preserveExistingDifferentPath: isValidation,
      });
    const effectiveTargetNiveauId = targetSync?.niveauId ?? targetNiveauId;
    const targetInscriptionId = targetSync?.inscriptionId ?? null;

    const status: ProgressionStatus = isValidation ? "VALIDE_JURY" : "NON_VALIDE";
    const decision: ProgressionDecision = shouldGraduate ? "GRADUATE" : isValidation ? "PROMOTE" : "REPEAT";

    const [updated] = await this.prisma.$queryRaw<any[]>`
      UPDATE "AcademicProgression"
      SET
        status = ${status},
        decision = ${decision},
        target_niveau_id = ${effectiveTargetNiveauId || null},
        reason = ${body.reason || null},
        decided_by = ${userId || null},
        decided_at = now(),
        target_inscription_id = ${targetInscriptionId},
        updated_at = now()
      WHERE id_progression = ${id}
      RETURNING *
    `;

    return updated;
  }

  private async loadReviewPlansForSemesters(input: {
    anneeId: number;
    filiereId: number;
    niveauId: number;
    semestres: string[];
    etudiantIds: number[];
  }) {
    const grouped = await Promise.all(
      input.semestres.map(async (semestre) => {
        const plans = await this.loadReviewPlans({
          anneeId: input.anneeId,
          filiereId: input.filiereId,
          niveauId: input.niveauId,
          semestre,
          etudiantIds: input.etudiantIds,
        });
        return plans.map((plan: any) => ({ ...plan, review_semestre: semestre }));
      }),
    );
    return grouped.flat();
  }

  private async loadReviewPlans(input: {
    anneeId: number;
    filiereId: number;
    niveauId: number;
    semestre: any;
    etudiantIds: number[];
  }) {
    const plans = await this.prisma.planEtude.findMany({
      where: {
        annee_id: input.anneeId,
        filiere_id: input.filiereId,
        semestre: input.semestre,
      },
      include: {
        module: {
          include: {
            elements: {
              include: {
                poids_filieres: {
                  where: { filiere_id: input.filiereId },
                  select: { filiere_id: true, poids: true },
                },
                controles: {
                  where: {
                    session: { annee_id: input.anneeId },
                    semestre: String(input.semestre),
                  },
                  include: {
                    session: { select: { type: true, libelle: true } },
                    notes: { where: { etudiant_id: { in: input.etudiantIds } } },
                  },
                  orderBy: { id_controle: "asc" },
                },
              },
              orderBy: { id_element: "asc" },
            },
          },
        },
      },
      orderBy: { module_id: "asc" },
    });

    const scopedPlans = this.scopePlansToFiliereElements(plans, input.filiereId);

    if (scopedPlans.length || !input.etudiantIds.length) {
      return scopedPlans;
    }

    const controles = await this.prisma.controle.findMany({
      where: {
        session: { annee_id: input.anneeId },
        semestre: String(input.semestre),
        notes: { some: { etudiant_id: { in: input.etudiantIds } } },
        OR: [
          {
            affectation: {
              annee_id: input.anneeId,
              filiere_id: input.filiereId,
              niveau_id: input.niveauId,
            },
          },
          { notes: { some: { etudiant_id: { in: input.etudiantIds } } } },
        ],
      },
      include: {
        session: { select: { type: true, libelle: true } },
        notes: { where: { etudiant_id: { in: input.etudiantIds } } },
        element: {
          include: {
            module: true,
            poids_filieres: {
              where: { filiere_id: input.filiereId },
              select: { filiere_id: true, poids: true },
            },
          },
        },
      },
      orderBy: [
        { element_id: "asc" },
        { id_controle: "asc" },
      ],
    });

    const modulesById = new Map<number, any>();

    for (const controle of controles as any[]) {
      const module = controle.element?.module;
      const element = controle.element;
      if (!module || !element) continue;

      if (!modulesById.has(module.id_module)) {
        modulesById.set(module.id_module, {
          module: {
            id_module: module.id_module,
            code: module.code,
            nom: module.nom,
            elements: [],
          },
        });
      }

      const plan = modulesById.get(module.id_module);
      let groupedElement = plan.module.elements.find((item: any) => Number(item.id_element) === Number(element.id_element));
      if (!groupedElement) {
        groupedElement = {
          id_element: element.id_element,
          code: element.code,
          nom: element.nom,
          poids_filieres: element.poids_filieres || [],
          controles: [],
        };
        plan.module.elements.push(groupedElement);
      }

      groupedElement.controles.push({
        id_controle: controle.id_controle,
        libelle: controle.libelle,
        type: controle.type,
        coefficient: controle.coefficient,
        session: controle.session,
        notes: controle.notes,
      });
    }

    return this.scopePlansToFiliereElements(
      Array.from(modulesById.values()).sort((a, b) => Number(a.module.id_module) - Number(b.module.id_module)),
      input.filiereId,
    );
  }

  private async loadScopeModules(anneeId: number, filiereId: number, niveau: any) {
    const levelNumber = extractLevelNumberFromNiveau(niveau);
    if (!levelNumber) return [];
    const semestres = [`S${levelNumber * 2 - 1}`, `S${levelNumber * 2}`];

    const plans = await this.prisma.planEtude.findMany({
      where: {
        annee_id: anneeId,
        filiere_id: filiereId,
        semestre: { in: semestres as any },
      },
      include: {
        module: {
          include: {
            elements: {
              include: {
                poids_filieres: {
                  where: { filiere_id: filiereId },
                  select: { filiere_id: true, poids: true },
                },
                controles: {
                  where: { session: { annee_id: anneeId } },
                  include: { notes: true },
                },
              },
            },
          },
        },
      },
      orderBy: { semestre: "asc" },
    });

    return this.scopePlansToFiliereElements(plans, filiereId);
  }

  private scopePlansToFiliereElements(plans: any[], filiereId: number) {
    return plans.map((plan) => {
      const elements = Array.isArray(plan?.module?.elements) ? plan.module.elements : [];
      const mappedElements = elements.filter((element: any) =>
        (element.poids_filieres || []).some((weight: any) => Number(weight.filiere_id) === Number(filiereId)),
      );

      return {
        ...plan,
        module: {
          ...(plan.module || {}),
          elements: mappedElements.length ? mappedElements : elements,
        },
      };
    });
  }

  private async loadAnnualDeliberationResultMap(scope: ProgressionScope, etudiantIds: number[], niveau: any) {
    if (!etudiantIds.length) return new Map<number, any>();

    const levelNumber = extractLevelNumberFromNiveau(niveau);
    if (!levelNumber) return new Map<number, any>();

    const finalSemester = `S${levelNumber * 2}`;
    const semestres = this.getReviewSemesters(finalSemester);
    const resultats = await this.prisma.resultat.findMany({
      where: {
        etudiant_id: { in: etudiantIds },
        deliberation: {
          annee_id: scope.anneeId,
          filiere_id: scope.filiereId,
          niveau_id: scope.niveauId,
          semestre: { in: semestres as any },
        },
      },
      include: {
        deliberation: { select: { semestre: true } },
      },
    });

    const ordered = resultats.sort((a: any, b: any) => {
      const semesterA = Number(String(a.deliberation?.semestre || "").replace(/\D/g, ""));
      const semesterB = Number(String(b.deliberation?.semestre || "").replace(/\D/g, ""));
      return semesterB - semesterA;
    });
    const map = new Map<number, any>();
    for (const resultat of ordered) {
      const etudiantId = Number(resultat.etudiant_id);
      if (!map.has(etudiantId)) {
        map.set(etudiantId, resultat);
      }
    }
    return map;
  }

  private async evaluateStudents(etudiantIds: number[], plans: any[], filiereType: string, filiereId: number, dispenseMap = new Map<string, any>()) {
    const map = new Map<number, StudentEvaluation>();
    etudiantIds.forEach((id) => map.set(id, this.emptyEvaluation(id)));
    if (!etudiantIds.length || !plans.length) return map;

    const rule = this.getValidationRule(filiereType);

    for (const etudiantId of etudiantIds) {
      const moduleResults = plans.map((plan) => {
        const elements = plan.module.elements || [];
        const elementResults = elements.map((element: any) => {
          const dispensed = this.isElementDispensed(dispenseMap, etudiantId, element.id_element);
          const elementResult = this.computeElementResultFromControls(element.controles || [], etudiantId, rule.annualThreshold);
          const moyenne = dispensed ? null : elementResult.officialAverage;
          return {
            element_id: element.id_element,
            element_code: element.code,
            element_nom: element.nom,
            poids_filieres: element.poids_filieres || [],
            moyenne,
            moyenne_avant_rattrapage: dispensed ? null : elementResult.initialAverage,
            moyenne_apres_rattrapage: dispensed ? null : elementResult.retakeAverage,
            has_rattrapage: !dispensed && elementResult.hasRetake,
            dispense: dispensed,
            est_dispense: dispensed,
          };
        });

        const moyenne = this.computeModuleAverage(elementResults, filiereId, rule.annualThreshold);

        return {
          module_id: plan.module.id_module,
          module_code: plan.module.code,
          module_nom: plan.module.nom,
          moyenne,
          est_valide: moyenne !== null && moyenne >= rule.annualThreshold,
          elements: elementResults,
        };
      });

      const totalModules = moduleResults.length;
      const failedModulesCount = moduleResults.filter((item) => !item.est_valide).length;
      const moyenneAnnuelle = totalModules
        ? this.round2(moduleResults.reduce((sum, item) => sum + Number(item.moyenne ?? 0), 0) / totalModules)
        : 0;
      const allModulesValid = totalModules > 0 && failedModulesCount === 0;
      const estCompense = !allModulesValid && moyenneAnnuelle >= rule.annualThreshold && failedModulesCount <= rule.maxFailedModules;
      const autoValidated = totalModules > 0 && moyenneAnnuelle >= rule.annualThreshold && (allModulesValid || estCompense);

      map.set(etudiantId, {
        etudiantId,
        moyenneAnnuelle,
        failedModulesCount,
        totalModules,
        estCompense,
        autoValidated,
        details: moduleResults,
      });
    }

    return map;
  }

  private emptyEvaluation(etudiantId: number): StudentEvaluation {
    return {
      etudiantId,
      moyenneAnnuelle: 0,
      failedModulesCount: 0,
      totalModules: 0,
      estCompense: false,
      autoValidated: false,
      details: [],
    };
  }

  private async syncValidatedReviewProgression(input: {
    deliberation: any;
    student: any;
    officialAverage: number;
    reason?: string | null;
    compteId?: number | null;
  }, db: any = this.prisma) {
    if (!this.isAnnualReviewSemester(String(input.deliberation.semestre))) {
      return null;
    }

    const [sourceInscription, filiere, niveau, targetYear] = await Promise.all([
      db.inscriptionAnnuelle.findFirst({
        where: {
          etudiant_id: Number(input.student.etudiant_id),
          annee_id: Number(input.deliberation.annee_id),
          filiere_id: Number(input.deliberation.filiere_id),
          niveau_id: Number(input.deliberation.niveau_id),
          status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        },
        include: {
          etudiant: { select: { id_etudiant: true, campus_id: true } },
        },
      }),
      db.filiere.findUnique({
        where: { id_filiere: Number(input.deliberation.filiere_id) },
        include: { departement: { select: { ecole_id: true } } },
      }),
      db.niveauEtude.findUnique({
        where: { id_niveau: Number(input.deliberation.niveau_id) },
      }),
      this.findNextAcademicYear(Number(input.deliberation.annee_id), db),
    ]);

    if (!sourceInscription) {
      throw new BadRequestException("Inscription annuelle source introuvable pour synchroniser la progression.");
    }
    if (!filiere) {
      throw new BadRequestException("Filiere introuvable pour synchroniser la progression.");
    }
    if (!niveau) {
      throw new BadRequestException("Niveau introuvable pour synchroniser la progression.");
    }
    if (!targetYear) {
      throw new BadRequestException("Creez d'abord la prochaine annee universitaire avant de valider la progression annuelle.");
    }

    const currentLevelNumber = extractLevelNumberFromNiveau(niveau);
    const duration = getDurationForFiliereType(String(filiere.type));
    const isFinalLevel = Boolean(currentLevelNumber && currentLevelNumber >= duration);
    const targetNiveau = isFinalLevel
      ? null
      : await this.findNextNiveau(String(filiere.type), currentLevelNumber, db);

    if (!isFinalLevel && !targetNiveau) {
      throw new BadRequestException("Impossible de determiner le niveau suivant pour cette filiere.");
    }

    const decision: ProgressionDecision = isFinalLevel ? "GRADUATE" : "PROMOTE";
    const targetSync = targetNiveau
      ? await this.createOrReuseTargetInscription({
        etudiantId: Number(input.student.etudiant_id),
        anneeId: Number(targetYear.id_annee),
        filiereId: Number(input.deliberation.filiere_id),
        niveauId: Number(targetNiveau.id_niveau),
        estRedoublant: false,
        preserveExistingDifferentPath: true,
      }, db)
      : null;

    const details = (input.student.modules || []).map((module: any) => ({
      module_id: Number(module.module_id),
      module_code: module.module_code,
      module_nom: module.module_nom,
      moyenne: module.moyenne === null || module.moyenne === undefined ? null : Number(module.moyenne),
      est_valide: module.moyenne !== null && module.moyenne !== undefined && Number(module.moyenne) >= 10,
      elements: (module.elements || []).map((element: any) => ({
        element_id: Number(element.element_id),
        element_code: element.element_code,
        element_nom: element.element_nom,
        moyenne: element.moyenne === null || element.moyenne === undefined ? null : Number(element.moyenne),
      })),
    }));

    const failedModulesCount = details.filter((module: any) => !module.est_valide).length;
    const evaluation: StudentEvaluation = {
      etudiantId: Number(input.student.etudiant_id),
      moyenneAnnuelle: Number(input.officialAverage),
      failedModulesCount,
      totalModules: details.length,
      estCompense: true,
      autoValidated: false,
      details,
    };

    return this.upsertProgression({
      scope: {
        anneeId: Number(input.deliberation.annee_id),
        ecoleId: filiere.departement?.ecole_id || null,
        formationType: String(filiere.type),
        filiereId: Number(input.deliberation.filiere_id),
        niveauId: Number(input.deliberation.niveau_id),
        userId: input.compteId || null,
      },
      inscription: sourceInscription,
      targetYearId: Number(targetYear.id_annee),
      targetNiveauId: targetSync?.niveauId ?? (targetNiveau ? Number(targetNiveau.id_niveau) : null),
      status: "VALIDE_JURY",
      decision,
      evaluation,
      targetInscriptionId: targetSync?.inscriptionId ?? null,
      reason: input.reason || "Validation forcee par deliberation.",
      decidedBy: input.compteId || null,
    }, db);
  }

  private async findNextAcademicYear(currentYearId: number, db: any = this.prisma) {
    const current = await db.anneeUniversitaire.findUnique({ where: { id_annee: currentYearId } });
    if (!current) return null;
    return db.anneeUniversitaire.findFirst({
      where: {
        id_annee: { not: currentYearId },
        date_debut: { gt: current.date_debut },
      },
      orderBy: { date_debut: "asc" },
    });
  }

  private async findOrCreateNextAcademicYear(currentYearId: number, db: any = this.prisma) {
    const existingNext = await this.findNextAcademicYear(currentYearId, db);
    if (existingNext) return existingNext;

    const current = await db.anneeUniversitaire.findUnique({ where: { id_annee: currentYearId } });
    if (!current?.date_debut || !current?.date_fin) return null;

    const nextStart = new Date(current.date_debut);
    nextStart.setFullYear(nextStart.getFullYear() + 1);
    const nextEnd = new Date(current.date_fin);
    nextEnd.setFullYear(nextEnd.getFullYear() + 1);
    const labelMatch = String(current.libelle || "").match(/(\d{4})\D+(\d{4})/);
    const nextLabel = labelMatch
      ? `${Number(labelMatch[1]) + 1}-${Number(labelMatch[2]) + 1}`
      : `${nextStart.getFullYear()}-${nextEnd.getFullYear()}`;

    return db.anneeUniversitaire.upsert({
      where: { libelle: nextLabel },
      create: {
        libelle: nextLabel,
        date_debut: nextStart,
        date_fin: nextEnd,
        est_active: false,
      },
      update: {
        date_debut: nextStart,
        date_fin: nextEnd,
      },
    });
  }

  private getValidationRule(filiereType: string) {
    if (filiereType === "CYCLE_INGENIEUR") {
      return { annualThreshold: 12, maxFailedModules: 4 };
    }

    return { annualThreshold: 10, maxFailedModules: 3 };
  }

  private getValidationThreshold(filiereType?: string | null) {
    return this.getValidationRule(String(filiereType || "")).annualThreshold;
  }

  private getSemesterResultData(semestre: string, moyenne: number) {
    const semesterNumber = Number(String(semestre).replace(/\D/g, ""));
    if (semesterNumber && semesterNumber % 2 === 0) {
      return { moyenne_s2: moyenne };
    }
    return { moyenne_s1: moyenne };
  }

  private isAnnualReviewSemester(semestre: string) {
    const semesterNumber = Number(String(semestre).replace(/\D/g, ""));
    return Number.isFinite(semesterNumber) && semesterNumber > 0 && semesterNumber % 2 === 0;
  }

  private async findNextNiveau(filiereType: string, currentLevelNumber: number | null, db: any = this.prisma) {
    if (!currentLevelNumber) return null;
    const nextLevel = currentLevelNumber + 1;
    const canonical = CANONICAL_LEVELS_BY_TYPE[filiereType]?.[nextLevel - 1];
    if (canonical) {
      const byCode = await db.niveauEtude.findUnique({ where: { code: canonical.code } });
      if (byCode) return byCode;
    }

    const niveaux = await db.niveauEtude.findMany();
    return niveaux.find((niveau: any) => extractLevelNumberFromNiveau(niveau) === nextLevel) || null;
  }

  private async createOrReuseTargetInscription(input: {
    etudiantId: number;
    anneeId: number;
    filiereId: number;
    niveauId: number;
    estRedoublant: boolean;
    preserveExistingDifferentPath?: boolean;
  }, db: any = this.prisma): Promise<TargetInscriptionSyncResult> {
    const existing = await db.inscriptionAnnuelle.findUnique({
      where: {
        etudiant_id_annee_id: {
          etudiant_id: input.etudiantId,
          annee_id: input.anneeId,
        },
      },
    });

    if (existing) {
      const existingDiffers =
        Number(existing.filiere_id) !== Number(input.filiereId) ||
        Number(existing.niveau_id) !== Number(input.niveauId);
      const existingStatus = String(existing.status || "").toUpperCase();
      const existingIsUsable = !["ABANDONNEE", "SUSPENDUE", "REFUSEE"].includes(existingStatus);

      if (existingDiffers && input.preserveExistingDifferentPath && existingIsUsable) {
        return {
          inscriptionId: Number(existing.id_inscription),
          filiereId: Number(existing.filiere_id),
          niveauId: Number(existing.niveau_id),
          preservedExisting: true,
        };
      }

      const updated = await db.inscriptionAnnuelle.update({
        where: { id_inscription: existing.id_inscription },
        data: {
          filiere_id: input.filiereId,
          niveau_id: input.niveauId,
          est_redoublant: input.estRedoublant,
          groupe_id: null,
          status: "ACTIVE" as any,
        },
      });
      await autoAssignSections(db, {
        filiereId: input.filiereId,
        anneeId: input.anneeId,
        niveauId: input.niveauId,
        inscriptionId: updated.id_inscription,
      });
      return {
        inscriptionId: Number(updated.id_inscription),
        filiereId: Number(updated.filiere_id),
        niveauId: Number(updated.niveau_id),
        preservedExisting: false,
      };
    }

    const created = await db.inscriptionAnnuelle.create({
      data: {
        etudiant_id: input.etudiantId,
        annee_id: input.anneeId,
        filiere_id: input.filiereId,
        niveau_id: input.niveauId,
        est_redoublant: input.estRedoublant,
        status: "ACTIVE" as any,
      },
    });
    await autoAssignSections(db, {
      filiereId: input.filiereId,
      anneeId: input.anneeId,
      niveauId: input.niveauId,
      inscriptionId: created.id_inscription,
    });
    return {
      inscriptionId: Number(created.id_inscription),
      filiereId: Number(created.filiere_id),
      niveauId: Number(created.niveau_id),
      preservedExisting: false,
    };
  }

  private async copyAcademicConfigurationToNextYear(input: {
    sourceYearId: number;
    targetYearId: number;
    filiereId: number;
  }, db: any = this.prisma) {
    if (input.sourceYearId === input.targetYearId) return;

    await this.copyPlanEtudesToNextYear(input, db);
    const sectionMap = await this.copySectionsToNextYear(input, db);
    await this.copyAffectationsToNextYear(input, sectionMap, db);
  }

  private async copyPlanEtudesToNextYear(input: {
    sourceYearId: number;
    targetYearId: number;
    filiereId: number;
  }, db: any) {
    const plans = await db.planEtude.findMany({
      where: {
        annee_id: input.sourceYearId,
        filiere_id: input.filiereId,
      },
      select: {
        filiere_id: true,
        module_id: true,
        semestre: true,
      },
    });
    if (!plans.length) return;

    await db.planEtude.createMany({
      data: plans.map((plan: any) => ({
        filiere_id: plan.filiere_id,
        module_id: plan.module_id,
        semestre: plan.semestre,
        annee_id: input.targetYearId,
      })),
      skipDuplicates: true,
    });
  }

  private async copySectionsToNextYear(input: {
    sourceYearId: number;
    targetYearId: number;
    filiereId: number;
  }, db: any) {
    const sections = await db.section.findMany({
      where: {
        annee_id: input.sourceYearId,
        filiere_id: input.filiereId,
      },
      include: {
        groupes: {
          orderBy: { numero: "asc" },
        },
      },
      orderBy: [{ niveau_id: "asc" }, { numero: "asc" }],
    });
    const sectionMap = new Map<number, number>();
    const groupMap = new Map<number, number>();

    for (const section of sections) {
      const targetSection = await db.section.upsert({
        where: {
          filiere_id_annee_id_niveau_id_numero: {
            filiere_id: section.filiere_id,
            annee_id: input.targetYearId,
            niveau_id: section.niveau_id,
            numero: section.numero,
          },
        },
        create: {
          filiere_id: section.filiere_id,
          annee_id: input.targetYearId,
          niveau_id: section.niveau_id,
          numero: section.numero,
          capacite_max: section.capacite_max,
        },
        update: {
          capacite_max: section.capacite_max,
        },
      });
      sectionMap.set(section.id_section, targetSection.id_section);

      for (const groupe of section.groupes || []) {
        const targetGroup = await db.groupe.upsert({
          where: {
            section_id_numero_type: {
              section_id: targetSection.id_section,
              numero: groupe.numero,
              type: groupe.type,
            },
          },
          create: {
            section_id: targetSection.id_section,
            numero: groupe.numero,
            type: groupe.type,
          },
          update: {
            type: groupe.type,
          },
        });
        groupMap.set(groupe.id_groupe, targetGroup.id_groupe);
      }
    }

    return { sectionMap, groupMap };
  }

  private async copyAffectationsToNextYear(input: {
    sourceYearId: number;
    targetYearId: number;
    filiereId: number;
  }, maps: { sectionMap: Map<number, number>; groupMap: Map<number, number> }, db: any) {
    const affectations = await db.affectationEnseignant.findMany({
      where: {
        annee_id: input.sourceYearId,
        OR: [
          { filiere_id: input.filiereId },
          {
            element: {
              module: {
                plans: {
                  some: {
                    annee_id: input.sourceYearId,
                    filiere_id: input.filiereId,
                  },
                },
              },
            },
          },
        ],
      },
      include: {
        section: true,
        groupe: {
          include: {
            section: true,
          },
        },
      },
      orderBy: { id_affectation: "asc" },
    });

    for (const affectation of affectations) {
      const sourceSectionId = affectation.section_id || affectation.groupe?.section_id || null;
      const targetSectionId = sourceSectionId ? maps.sectionMap.get(Number(sourceSectionId)) || null : null;
      const targetGroupId = affectation.groupe_id ? maps.groupMap.get(Number(affectation.groupe_id)) || null : null;
      const nextData = {
        prof_id: affectation.prof_id,
        element_id: affectation.element_id,
        annee_id: input.targetYearId,
        filiere_id: affectation.filiere_id,
        niveau_id: affectation.niveau_id,
        section_id: targetSectionId,
        groupe_id: targetGroupId,
        type_seance: affectation.type_seance,
        volume_horaire: affectation.volume_horaire,
        est_validee: affectation.est_validee,
      };

      const existing = await db.affectationEnseignant.findFirst({
        where: {
          prof_id: nextData.prof_id,
          element_id: nextData.element_id,
          annee_id: nextData.annee_id,
          filiere_id: nextData.filiere_id,
          niveau_id: nextData.niveau_id,
          section_id: nextData.section_id,
          groupe_id: nextData.groupe_id,
          type_seance: nextData.type_seance,
        },
        select: { id_affectation: true },
      });
      if (existing) continue;

      await db.affectationEnseignant.create({
        data: nextData,
      });
    }
  }

  private async findProgressionRows(scope: ProgressionScope) {
    await this.ensureProgressionTable();
    return this.prisma.$queryRaw<any[]>`
      SELECT *
      FROM "AcademicProgression"
      WHERE source_annee_id = ${scope.anneeId}
        AND filiere_id = ${scope.filiereId}
        AND current_niveau_id = ${scope.niveauId}
    `;
  }

  private async upsertProgression(input: {
    scope: ProgressionScope;
    inscription: any;
    targetYearId: number | null;
    targetNiveauId: number | null;
    status: ProgressionStatus;
    decision: ProgressionDecision;
    evaluation: StudentEvaluation;
    targetInscriptionId: number | null;
    reason: string;
    decidedBy: number | null;
  }, db: any = this.prisma) {
    const details = JSON.stringify(input.evaluation.details);
    const decidedAt = input.decision === "PENDING" ? null : new Date();

    const [row] = await db.$queryRaw<any[]>`
      INSERT INTO "AcademicProgression"
        (
          source_annee_id,
          target_annee_id,
          ecole_id,
          campus_id,
          filiere_id,
          current_niveau_id,
          target_niveau_id,
          etudiant_id,
          status,
          decision,
          moyenne_annuelle,
          failed_modules_count,
          total_modules,
          est_compense,
          details,
          reason,
          decided_by,
          decided_at,
          target_inscription_id,
          created_at,
          updated_at
        )
      VALUES
        (
          ${input.scope.anneeId},
          ${input.targetYearId},
          ${input.scope.ecoleId || null},
          ${input.inscription.etudiant?.campus_id || null},
          ${input.scope.filiereId},
          ${input.scope.niveauId},
          ${input.targetNiveauId},
          ${input.inscription.etudiant_id},
          ${input.status},
          ${input.decision},
          ${input.evaluation.moyenneAnnuelle},
          ${input.evaluation.failedModulesCount},
          ${input.evaluation.totalModules},
          ${input.evaluation.estCompense},
          ${details}::jsonb,
          ${input.reason},
          ${input.decidedBy},
          ${decidedAt},
          ${input.targetInscriptionId},
          now(),
          now()
        )
      ON CONFLICT (source_annee_id, filiere_id, current_niveau_id, etudiant_id)
      DO UPDATE SET
        target_annee_id = EXCLUDED.target_annee_id,
        ecole_id = EXCLUDED.ecole_id,
        campus_id = EXCLUDED.campus_id,
        target_niveau_id = EXCLUDED.target_niveau_id,
        status = EXCLUDED.status,
        decision = EXCLUDED.decision,
        moyenne_annuelle = EXCLUDED.moyenne_annuelle,
        failed_modules_count = EXCLUDED.failed_modules_count,
        total_modules = EXCLUDED.total_modules,
        est_compense = EXCLUDED.est_compense,
        details = EXCLUDED.details,
        reason = EXCLUDED.reason,
        decided_by = EXCLUDED.decided_by,
        decided_at = EXCLUDED.decided_at,
        target_inscription_id = EXCLUDED.target_inscription_id,
        updated_at = now()
      RETURNING *
    `;
    return row;
  }

  async ensureProgressionTable() {
    await this.prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "AcademicProgression" (
        id_progression SERIAL PRIMARY KEY,
        source_annee_id INTEGER NOT NULL REFERENCES "AnneeUniversitaire"(id_annee) ON DELETE CASCADE,
        target_annee_id INTEGER NULL REFERENCES "AnneeUniversitaire"(id_annee) ON DELETE SET NULL,
        ecole_id INTEGER NULL REFERENCES "Ecole"(id_ecole) ON DELETE SET NULL,
        campus_id INTEGER NULL REFERENCES "Campus"(id_campus) ON DELETE SET NULL,
        filiere_id INTEGER NOT NULL REFERENCES "Filiere"(id_filiere) ON DELETE CASCADE,
        current_niveau_id INTEGER NOT NULL REFERENCES "NiveauEtude"(id_niveau) ON DELETE CASCADE,
        target_niveau_id INTEGER NULL REFERENCES "NiveauEtude"(id_niveau) ON DELETE SET NULL,
        etudiant_id INTEGER NOT NULL REFERENCES "Etudiant"(id_etudiant) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'A_DELIBERER',
        decision TEXT NOT NULL DEFAULT 'PENDING',
        moyenne_annuelle NUMERIC(5,2) NULL,
        failed_modules_count INTEGER NOT NULL DEFAULT 0,
        total_modules INTEGER NOT NULL DEFAULT 0,
        est_compense BOOLEAN NOT NULL DEFAULT false,
        details JSONB NOT NULL DEFAULT '[]'::jsonb,
        reason TEXT NULL,
        decided_by INTEGER NULL,
        decided_at TIMESTAMP NULL,
        target_inscription_id INTEGER NULL REFERENCES "InscriptionAnnuelle"(id_inscription) ON DELETE SET NULL,
        created_at TIMESTAMP NOT NULL DEFAULT now(),
        updated_at TIMESTAMP NOT NULL DEFAULT now()
      )
    `;
    await this.prisma.$executeRaw`
      CREATE UNIQUE INDEX IF NOT EXISTS academic_progression_student_scope_idx
      ON "AcademicProgression" (source_annee_id, filiere_id, current_niveau_id, etudiant_id)
    `;
    await this.prisma.$executeRaw`
      CREATE INDEX IF NOT EXISTS academic_progression_scope_status_idx
      ON "AcademicProgression" (source_annee_id, ecole_id, filiere_id, current_niveau_id, status)
    `;
  }

  private round2(value: number) {
    return Math.round(value * 100) / 100;
  }

  private controlGroupKey(controle: any) {
    const label = String(controle?.libelle || "").trim().toUpperCase();
    const type = String(controle?.type || "").trim().toUpperCase();
    if (label.startsWith("TP") || type === "TP_NOTE") return "travauxPratiques";
    if (label.startsWith("AP")) return "activiteParascolaire";
    if (label.startsWith("EXAM") || type === "EXAMEN_NORMAL") return "examenFinal";
    if (label.startsWith("CC") || type === "CONTROLE_CONTINU") return "controleContinu";
    return "autre";
  }

  private computeElementAverageFromControls(controles: any[], etudiantId: number) {
    const requiredGroups = new Set(["controleContinu", "travauxPratiques", "examenFinal"]);
    const groups = new Map<string, { weight: number; values: number[] }>();

    for (const controle of controles || []) {
      if (controle.type === "EXAMEN_RATTRAPAGE") continue;
      const groupKey = this.controlGroupKey(controle);
      if (groupKey === "autre") continue;
      const current = groups.get(groupKey) || { weight: 0, values: [] };
      current.weight += Math.max(0, Number(controle.coefficient) || 0);
      const note = (controle.notes || []).find((item: any) => Number(item.etudiant_id) === Number(etudiantId));
      if (note && note.valeur !== null && note.valeur !== undefined) {
        current.values.push(note.est_absent && !note.est_justifie ? 0 : Number(note.valeur));
      }
      groups.set(groupKey, current);
    }

    for (const groupKey of requiredGroups) {
      const group = groups.get(groupKey);
      if (group && group.weight > 0 && !group.values.length) return null;
    }

    let weightedSum = 0;
    let totalWeight = 0;
    for (const [groupKey, group] of groups.entries()) {
      if (!group.values.length) continue;
      if (groupKey === "activiteParascolaire" && group.weight <= 0) continue;
      const average = group.values.reduce((sum, value) => sum + value, 0) / group.values.length;
      weightedSum += average * group.weight;
      totalWeight += group.weight;
    }

    return totalWeight > 0 ? this.round2(weightedSum / totalWeight) : null;
  }

  private computeElementRetakeAverageFromControls(controles: any[], etudiantId: number) {
    const retakeValues = (controles || [])
      .filter((controle: any) => controle.type === "EXAMEN_RATTRAPAGE")
      .flatMap((controle: any) => controle.notes || [])
      .filter((note: any) => Number(note.etudiant_id) === Number(etudiantId))
      .filter((note: any) => note.valeur !== null && note.valeur !== undefined)
      .map((note: any) => Number(note.valeur));

    if (!retakeValues.length) return null;
    const retakeExam = retakeValues.reduce((sum: number, value: number) => sum + value, 0) / retakeValues.length;
    const groups = new Map<string, { weight: number; values: number[] }>();

    for (const controle of controles || []) {
      if (controle.type === "EXAMEN_RATTRAPAGE") continue;
      const groupKey = this.controlGroupKey(controle);
      if (groupKey === "autre") continue;
      const current = groups.get(groupKey) || { weight: 0, values: [] };
      current.weight += Math.max(0, Number(controle.coefficient) || 0);
      const note = (controle.notes || []).find((item: any) => Number(item.etudiant_id) === Number(etudiantId));
      if (note && note.valeur !== null && note.valeur !== undefined) {
        current.values.push(note.est_absent && !note.est_justifie ? 0 : Number(note.valeur));
      }
      groups.set(groupKey, current);
    }

    const tpGroup = groups.get("travauxPratiques");
    if (!tpGroup?.values.length) return null;
    const tpAverage = tpGroup.values.reduce((sum, value) => sum + value, 0) / tpGroup.values.length;
    const totalWeight = Array.from(groups.values()).reduce((sum, group) => group.values.length ? sum + group.weight : sum, 0);
    const tpWeight = Math.max(0, Number(tpGroup.weight) || 0);
    if (!totalWeight || tpWeight >= totalWeight) return this.round2(retakeExam);

    return this.round2(((tpAverage * tpWeight) + (retakeExam * (totalWeight - tpWeight))) / totalWeight);
  }

  private computeElementResultFromControls(controles: any[], etudiantId: number, validationThreshold: number) {
    const initialAverage = this.computeElementAverageFromControls(controles, etudiantId);
    const retakeAverage = this.computeElementRetakeAverageFromControls(controles, etudiantId);
    if (initialAverage === null) {
      return { initialAverage, retakeAverage, officialAverage: null, hasRetake: retakeAverage !== null };
    }
    if (retakeAverage === null) {
      return { initialAverage, retakeAverage, officialAverage: initialAverage, hasRetake: false };
    }
    if (initialAverage >= validationThreshold) {
      return { initialAverage, retakeAverage, officialAverage: initialAverage, hasRetake: true };
    }
    return {
      initialAverage,
      retakeAverage,
      officialAverage: retakeAverage,
      hasRetake: true,
    };
  }

  private dispenseKey(etudiantId: number | string, elementId: number | string) {
    return `${Number(etudiantId)}-${Number(elementId)}`;
  }

  private isElementDispensed(dispenseMap: Map<string, any>, etudiantId: number | string, elementId: number | string) {
    return dispenseMap.has(this.dispenseKey(etudiantId, elementId));
  }

  private extractPlanElementIds(plans: any[]) {
    return Array.from(new Set(
      (plans || [])
        .flatMap((plan: any) => plan?.module?.elements || [])
        .map((element: any) => Number(element?.id_element))
        .filter(Boolean),
    ));
  }

  private getReviewSemesters(semestre: string) {
    const normalized = String(semestre || "").trim().toUpperCase();
    const semesterNumber = Number(normalized.replace(/\D/g, ""));
    if (!semesterNumber || semesterNumber % 2 !== 0) return [normalized];
    return [`S${semesterNumber - 1}`, normalized];
  }

  private async assertSemesterOpen(input: {
    anneeId: number;
    filiereId: number;
    niveauId: number;
    semestre: string;
  }) {
    const semestre = String(input.semestre || "").trim().toUpperCase();
    if (!input.anneeId || !input.filiereId || !input.niveauId || !semestre) return;

    try {
      const rows = await this.prisma.$queryRaw<Array<{ id_closure: number }>>`
        SELECT id_closure
        FROM "AcademicClosure"
        WHERE annee_id = ${input.anneeId}
          AND filiere_id = ${input.filiereId}
          AND niveau_id = ${input.niveauId}
          AND semestre = ${semestre}
          AND target_type = 'SEMESTRE'
          AND statut = 'CLOTURE'
        LIMIT 1
      `;
      if (rows.length) {
        throw new BadRequestException(
          `Le semestre ${semestre} est clôturé. La moyenne finale du module ne peut plus être modifiée.`,
        );
      }
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
    }
  }

  private computeSemesterAverages(modules: any[], semestres: string[]) {
    const result: Record<string, number | null> = {};
    for (const semestre of semestres) {
      const semesterModules = modules.filter((module: any) => String(module.semestre) === semestre);
      const available = semesterModules.filter(
        (module: any) => module.moyenne !== null && module.moyenne !== undefined,
      );
      result[semestre] = semesterModules.length > 0 && available.length === semesterModules.length
        ? this.round2(available.reduce((sum: number, module: any) => sum + Number(module.moyenne), 0) / available.length)
        : null;
    }
    return result;
  }

  private computeGeneralAverage(moyennesSemestres: Record<string, number | null>, semestres: string[]) {
    const available = semestres.map((semestre) => moyennesSemestres[semestre]);
    return available.length && available.every((value) => value !== null && value !== undefined)
      ? this.round2(available.reduce((sum, value) => sum + Number(value), 0) / available.length)
      : null;
  }

  private areReviewSemestersComplete(moyennesSemestres: Record<string, number | null>, semestres: string[]) {
    return semestres.length > 0 && semestres.every((semestre) => moyennesSemestres[semestre] !== null && moyennesSemestres[semestre] !== undefined);
  }

  private moduleOverrideKey(etudiantId: number | string, moduleId: number | string) {
    return `${Number(etudiantId)}-${Number(moduleId)}`;
  }

  private async ensureModuleFinalAverageOverrideTable() {
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "DeliberationModuleFinalAverage" (
        id_override SERIAL PRIMARY KEY,
        deliberation_id INTEGER NOT NULL REFERENCES "Deliberation"(id_deliberation) ON DELETE CASCADE,
        etudiant_id INTEGER NOT NULL REFERENCES "Etudiant"(id_etudiant) ON DELETE CASCADE,
        module_id INTEGER NOT NULL REFERENCES "Module"(id_module) ON DELETE CASCADE,
        semestre VARCHAR(10) NOT NULL,
        original_average DECIMAL(4,2),
        final_average DECIMAL(4,2) NOT NULL,
        updated_by INTEGER,
        created_at TIMESTAMP NOT NULL DEFAULT now(),
        updated_at TIMESTAMP NOT NULL DEFAULT now(),
        UNIQUE (deliberation_id, etudiant_id, module_id)
      )
    `);
    await this.prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "DeliberationModuleFinalAverage_scope_idx"
      ON "DeliberationModuleFinalAverage"(deliberation_id, etudiant_id, semestre)
    `);
  }

  private async loadModuleFinalAverageOverrides(deliberationId: number) {
    const result = new Map<string, any>();
    await this.ensureModuleFinalAverageOverrideTable();
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT id_override, etudiant_id, module_id, semestre, original_average, final_average, updated_at
      FROM "DeliberationModuleFinalAverage"
      WHERE deliberation_id = ${deliberationId}
    `;
    for (const row of rows) {
      result.set(this.moduleOverrideKey(row.etudiant_id, row.module_id), row);
    }
    return result;
  }

  private async verifyModuleFinalAverageOverrides(
    deliberationId: number,
    overrides: Array<{ etudiant_id: number; module_id: number; valeur: number }>,
  ) {
    if (!overrides.length) return;

    const saved = await this.loadModuleFinalAverageOverrides(deliberationId);
    const missing = overrides.filter((override) => {
      const row = saved.get(this.moduleOverrideKey(override.etudiant_id, override.module_id));
      if (!row) return true;
      return Math.abs(Number(row.final_average) - Number(override.valeur)) > 0.001;
    });

    if (missing.length) {
      throw new BadRequestException(
        "Les moyennes corrigées n'ont pas toutes été synchronisées avec la base de données. Veuillez réessayer.",
      );
    }
  }

  private async ensureElementDispenseTable() {
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ElementDispense" (
        id_dispense SERIAL PRIMARY KEY,
        etudiant_id INTEGER NOT NULL REFERENCES "Etudiant"(id_etudiant) ON DELETE CASCADE,
        element_id INTEGER NOT NULL REFERENCES "Element"(id_element) ON DELETE CASCADE,
        annee_id INTEGER NOT NULL REFERENCES "AnneeUniversitaire"(id_annee) ON DELETE CASCADE,
        filiere_id INTEGER NOT NULL REFERENCES "Filiere"(id_filiere) ON DELETE CASCADE,
        active BOOLEAN NOT NULL DEFAULT true,
        motif TEXT,
        created_by INTEGER NULL,
        created_at TIMESTAMP NOT NULL DEFAULT now(),
        updated_at TIMESTAMP NOT NULL DEFAULT now(),
        UNIQUE (etudiant_id, element_id, annee_id, filiere_id)
      )
    `);
    await this.prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "ElementDispense_scope_idx"
      ON "ElementDispense"(annee_id, filiere_id, element_id, active)
    `);
  }

  private async loadElementDispenseMap(input: { anneeId: number; filiereId: number; etudiantIds: number[]; elementIds: number[] }) {
    const result = new Map<string, any>();
    if (!input.anneeId || !input.filiereId || !input.etudiantIds.length || !input.elementIds.length) return result;

    await this.ensureElementDispenseTable();
    const studentSet = new Set(input.etudiantIds.map(Number));
    const elementSet = new Set(input.elementIds.map(Number));
    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT id_dispense, etudiant_id, element_id, annee_id, filiere_id, active, motif
      FROM "ElementDispense"
      WHERE annee_id = ${Number(input.anneeId)}
        AND filiere_id = ${Number(input.filiereId)}
        AND active = true
    `;

    for (const row of rows) {
      const etudiantId = Number(row.etudiant_id);
      const elementId = Number(row.element_id);
      if (!studentSet.has(etudiantId) || !elementSet.has(elementId)) continue;
      result.set(this.dispenseKey(etudiantId, elementId), row);
    }

    return result;
  }

  private computeModuleAverage(elements: any[], filiereId?: number, validationThreshold = 10) {
    const relevantElements = elements.filter((item: any) => !item.dispense && !item.est_dispense);
    const available = relevantElements.filter((item: any) => item.moyenne !== null && item.moyenne !== undefined);
    if (!relevantElements.length || available.length !== relevantElements.length) {
      return null;
    }

    const weightOf = (element: any) => {
      const weights = element.poids_filieres || [];
      const scopedWeight = filiereId
        ? weights.find((item: any) => Number(item.filiere_id) === Number(filiereId))
        : weights[0];
      const weight = Number(scopedWeight?.poids);
      return Number.isFinite(weight) && weight > 0 ? weight : 0;
    };

    const totalConfiguredWeight = available.reduce((sum: number, element: any) => sum + weightOf(element), 0);
    if (totalConfiguredWeight > 0) {
      const weightedSum = available.reduce(
        (sum: number, element: any) => sum + Number(element.moyenne) * weightOf(element),
        0,
      );
      const average = this.round2(weightedSum / totalConfiguredWeight);
      return available.some((element: any) => element.has_rattrapage) ? Math.min(average, validationThreshold) : average;
    }

    const average = this.round2(available.reduce((sum: number, item: any) => sum + Number(item.moyenne), 0) / available.length);
    return available.some((element: any) => element.has_rattrapage) ? Math.min(average, validationThreshold) : average;
  }
}
