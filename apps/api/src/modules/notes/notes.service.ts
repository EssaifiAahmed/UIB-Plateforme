import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateNoteDto } from "./dto/create-note.dto";
import { UpdateNoteDto } from "./dto/update-note.dto";
import { SaveGradebookDto, SaveGradeWeightsDto } from "./dto/save-gradebook.dto";

@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);
  private readonly defaultGradeWeights = {
    controleContinu: 20,
    travauxPratiques: 20,
    activiteParascolaire: 10,
    examenFinal: 50,
  };

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateNoteDto) {
    await this.ensureControleSemestreColumn();
    this.validateNoteValue(dto.valeur);

    return this.prisma.$transaction(async (tx) => {
      // 1. Validate all parent references
      const [controle, etudiant, prof] = await Promise.all([
        tx.controle.findUnique({ 
          where: { id_controle: dto.controle_id },
          include: { session: true }
        }),
        tx.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } }),
        tx.professeur.findUnique({ where: { id_prof: dto.prof_id } }),
      ]);

      if (!controle) throw new BadRequestException(`Contrôle #${dto.controle_id} introuvable.`);
      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
      if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
      if (!controle.session) throw new BadRequestException(`Le contrôle #${dto.controle_id} n'est pas rattaché à une session.`);

      // 2. Check composite unique: one grade per student per exam
      const existing = await tx.note.findUnique({
        where: {
          controle_id_etudiant_id: {
            controle_id: dto.controle_id,
            etudiant_id: dto.etudiant_id,
          },
        },
      });

      if (existing) {
        throw new ConflictException("Cet étudiant a déjà une note pour ce contrôle.");
      }

      this.logger.log(`Création de la note pour Étudiant #${dto.etudiant_id} au Contrôle #${dto.controle_id}`);
      const note = await tx.note.create({ data: dto });

      // 3. Recalculate Results
      await this.recalculateResultatElement(
        tx,
        dto.etudiant_id,
        controle.element_id,
        controle.session.annee_id,
        controle.semestre,
      );

      return note;
    });
  }

  private async recalculateResultatElement(tx: any, etudiantId: number, elementId: number, anneeId: number, semestre?: string | null, filiereId?: number | null) {
    if (!tx.resultatElement) {
      return;
    }

    const controles = await tx.controle.findMany({
      where: {
        element_id: elementId,
        session: { annee_id: anneeId },
        ...(semestre ? { semestre: String(semestre).trim().toUpperCase() } : {}),
      },
      include: {
        notes: { where: { etudiant_id: etudiantId } },
      },
    });

    const normalControls = controles.filter((controle: any) => controle.type !== "EXAMEN_RATTRAPAGE");
    const rattrapageNotes = controles
      .filter((controle: any) => controle.type === "EXAMEN_RATTRAPAGE")
      .flatMap((controle: any) => controle.notes || [])
      .filter((note: any) => note.valeur !== null && note.valeur !== undefined);

    const simpleAverage = (values: number[]) =>
      values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    const valuesForGroup = (groupKey: string) =>
      normalControls
        .filter((controle: any) => this.controlGroupKey(controle) === groupKey)
        .flatMap((controle: any) => controle.notes || [])
        .filter((note: any) => note.valeur !== null && note.valeur !== undefined)
        .map((note: any) => note.est_absent && !note.est_justifie ? 0 : Number(note.valeur));

    const avgCC = simpleAverage(valuesForGroup("controleContinu"));
    const avgTP = simpleAverage(valuesForGroup("travauxPratiques"));
    const noteExam = simpleAverage(valuesForGroup("examenFinal"));
    const normalAverage = this.computeGroupedControlsAverage(normalControls);
    const rattrapage = simpleAverage(rattrapageNotes.map((note: any) => Number(note.valeur)));
    const validationThreshold = await this.validationThreshold(tx, { anneeId, etudiantId, filiereId });
    const retakeAverage = rattrapage === null
      ? null
      : this.computeRetakeAverageFromControls(normalControls, Number(rattrapage));
    const finalMoyenne = normalAverage === null
      ? null
      : rattrapage === null
        ? normalAverage
        : normalAverage >= validationThreshold
          ? normalAverage
          : retakeAverage;

    await tx.resultatElement.upsert({
      where: {
        etudiant_id_element_id_annee_id: {
          etudiant_id: etudiantId,
          element_id: elementId,
          annee_id: anneeId,
        },
      },
      create: {
        etudiant_id: etudiantId,
        element_id: elementId,
        annee_id: anneeId,
        moyenne_cc: avgCC,
        moyenne_tp: avgTP,
        note_examen: noteExam,
        moyenne_final: finalMoyenne,
        est_validee: finalMoyenne !== null && finalMoyenne >= validationThreshold,
      },
      update: {
        moyenne_cc: avgCC,
        moyenne_tp: avgTP,
        note_examen: noteExam,
        moyenne_final: finalMoyenne,
        est_validee: finalMoyenne !== null && finalMoyenne >= validationThreshold,
      },
    });
  }

  async findAll(page: number, limit: number, filters: any = {}) {
    await this.ensureControleSemestreColumn();
    const skip = (page - 1) * limit;
    const whereClause: any = {};
    if (filters.anneeId) whereClause.controle = { ...(whereClause.controle || {}), session: { annee_id: Number(filters.anneeId) } };
    if (filters.elementId) whereClause.controle = { ...(whereClause.controle || {}), element_id: Number(filters.elementId) };
    if (filters.semestre) {
      const semestre = String(filters.semestre).trim().toUpperCase();
      whereClause.controle = {
        ...(whereClause.controle || {}),
        semestre,
        element: {
          module: {
            plans: {
              some: {
                ...(filters.anneeId ? { annee_id: Number(filters.anneeId) } : {}),
                ...(filters.filiereId ? { filiere_id: Number(filters.filiereId) } : {}),
                semestre,
              },
            },
          },
        },
      };
    }
    if (filters.filiereId || filters.groupeId || filters.sectionId || filters.niveauId) {
      const inscriptionScope: any = {
        ...(filters.anneeId ? { annee_id: Number(filters.anneeId) } : {}),
        ...(filters.filiereId ? { filiere_id: Number(filters.filiereId) } : {}),
        ...(filters.niveauId ? { niveau_id: Number(filters.niveauId) } : {}),
      };
      const learningGroupScopes: any[] = [];
      if (filters.groupeId) {
        const groupeId = Number(filters.groupeId);
        learningGroupScopes.push({ OR: [{ groupe_id: groupeId }, { groupes: { some: { groupe_id: groupeId } } }] });
      }
      if (filters.sectionId) {
        const sectionId = Number(filters.sectionId);
        learningGroupScopes.push({ OR: [{ groupe: { section_id: sectionId } }, { groupes: { some: { groupe: { section_id: sectionId } } } }] });
      }
      if (learningGroupScopes.length) inscriptionScope.AND = learningGroupScopes;
      const affectationScope = {
        ...(filters.anneeId ? { annee_id: Number(filters.anneeId) } : {}),
        ...(filters.filiereId ? { filiere_id: Number(filters.filiereId) } : {}),
        ...(filters.niveauId ? { niveau_id: Number(filters.niveauId) } : {}),
        ...(filters.groupeId ? { groupe_id: Number(filters.groupeId) } : {}),
        ...(filters.sectionId ? { section_id: Number(filters.sectionId) } : {}),
      };

      whereClause.OR = [
        {
          etudiant: {
            inscriptions: {
              some: inscriptionScope,
            },
          },
        },
        {
          controle: {
            ...(whereClause.controle || {}),
            affectation: affectationScope,
          },
        },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.note.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: [{ controle_id: "desc" }, { id_note: "desc" }],
        include: {
          controle: {
            select: {
              libelle: true,
              semestre: true,
              type: true,
              coefficient: true,
              element: {
                select: {
                  id_element: true,
                  nom: true,
                  code: true,
                  poids_filieres: true,
                  module: { select: { id_module: true, nom: true, code: true } },
                },
              },
              affectation: {
                select: {
                  id_affectation: true,
                  filiere_id: true,
                  niveau_id: true,
                  section_id: true,
                  groupe_id: true,
                },
              },
              session: {
                select: {
                  id_session: true,
                  libelle: true,
                  type: true,
                  annee_id: true,
                  annee: { select: { id_annee: true, libelle: true, est_active: true } },
                },
              },
            },
          },
          etudiant: {
            include: {
              personne: { select: { nom: true, prenom: true } },
            },
          },
          prof: {
            include: {
              personne: { select: { nom: true, prenom: true } },
            },
          },
        },
      }),
      this.prisma.note.count({ where: whereClause }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findByEtudiant(etudiantId: number, filters: any = {}, user?: any) {
    await this.ensureControleSemestreColumn();
    const anneeId = filters.anneeId || filters.annee_id ? Number(filters.anneeId || filters.annee_id) : undefined;
    const filiereId = filters.filiereId || filters.filiere_id ? Number(filters.filiereId || filters.filiere_id) : undefined;
    const niveauId = filters.niveauId || filters.niveau_id ? Number(filters.niveauId || filters.niveau_id) : undefined;
    const semestre = filters.semestre ? String(filters.semestre).trim().toUpperCase() : undefined;
    const controleWhere: any = {};

    if (anneeId) controleWhere.session = { annee_id: anneeId };
    if (semestre) controleWhere.semestre = semestre;
    if (filiereId || semestre) {
      controleWhere.element = {
        module: {
          plans: {
            some: {
              ...(anneeId ? { annee_id: anneeId } : {}),
              ...(filiereId ? { filiere_id: filiereId } : {}),
              ...(semestre ? { semestre: semestre as any } : {}),
            },
          },
        },
      };
    }
    if (niveauId) {
      controleWhere.affectation = {
        ...(controleWhere.affectation || {}),
        niveau_id: niveauId,
      };
    }

    const notes = await this.prisma.note.findMany({
      where: {
        etudiant_id: etudiantId,
        ...(Object.keys(controleWhere).length ? { controle: controleWhere } : {}),
      },
      include: {
        controle: {
          include: {
            element: {
              include: {
                module: {
                  include: {
                    plans: true,
                  },
                },
                poids_filieres: true,
              },
            },
            affectation: {
              select: {
                id_affectation: true,
                filiere_id: true,
                niveau_id: true,
                section_id: true,
                groupe_id: true,
              },
            },
            session: {
              select: {
                id_session: true,
                libelle: true,
                type: true,
                annee_id: true,
                annee: { select: { id_annee: true, libelle: true, est_active: true } },
              },
            },
          },
        },
      },
      orderBy: { controle_id: "desc" },
    });

    return user?.roles?.includes('ETUDIANT')
      ? this.filterPublishedNotesForStudent(notes, filters)
      : notes;
  }

  async findByControle(controleId: number) {
    return this.prisma.note.findMany({
      where: { controle_id: controleId },
      include: {
        etudiant: {
          include: {
            personne: { select: { nom: true, prenom: true } },
          },
        },
      },
      orderBy: { id_note: "asc" },
    });
  }

  async findGradebook(query: any) {
    await this.ensureControleSemestreColumn();
    const anneeId = Number(query.anneeId || query.annee_id);
    const elementId = Number(query.elementId || query.element_id);
    const filiereId = query.filiereId || query.filiere_id ? Number(query.filiereId || query.filiere_id) : undefined;
    const niveauId = query.niveauId || query.niveau_id ? Number(query.niveauId || query.niveau_id) : undefined;
    const groupeId = query.groupeId || query.groupe_id ? Number(query.groupeId || query.groupe_id) : undefined;
    const profId = query.profId || query.prof_id ? Number(query.profId || query.prof_id) : undefined;
    const semestre = query.semestre ? String(query.semestre).trim().toUpperCase() : undefined;
    const hasStudentScope = Boolean(filiereId || niveauId || groupeId);

    if (!anneeId || !elementId) {
      throw new BadRequestException("anneeId et elementId sont requis pour consulter le carnet de notes.");
    }

    const controles: any[] = await this.prisma.controle.findMany({
      where: {
        element_id: elementId,
        session: { annee_id: anneeId },
        ...(profId ? { affectation: { prof_id: profId } } : {}),
        ...(semestre
          ? {
              semestre,
              element: {
                module: {
                  plans: {
                    some: {
                      annee_id: anneeId,
                      ...(filiereId ? { filiere_id: filiereId } : {}),
                      semestre: semestre as any,
                    },
                  },
                },
              },
            }
          : {}),
      },
      include: {
        session: true,
        affectation: {
          include: {
            prof: { include: { personne: { select: { nom: true, prenom: true } } } },
          },
        },
        notes: {
          include: {
            etudiant: {
              include: {
                personne: { select: { nom: true, prenom: true } },
                inscriptions: {
                  where: {
                    annee_id: anneeId,
                    ...(filiereId ? { filiere_id: filiereId } : {}),
                    ...(niveauId ? { niveau_id: niveauId } : {}),
                    ...(groupeId ? { OR: [{ groupe_id: groupeId }, { groupes: { some: { groupe_id: groupeId } } }] } : {}),
                  },
                  include: { groupe: true, groupes: { include: { groupe: true } }, filiere: true, niveau: true },
                },
              },
            },
            prof: { include: { personne: { select: { nom: true, prenom: true } } } },
          },
          orderBy: { etudiant_id: "asc" },
        },
      },
      orderBy: [{ type: "asc" }, { libelle: "asc" }],
    });

    const notes = controles.flatMap((controle) =>
      controle.notes
        .filter((note: any) => !hasStudentScope || note.etudiant.inscriptions.length > 0)
        .map((note: any) => ({ ...note, controle })),
    );
    const normalLockedStudentIds = Array.from(new Set(
      notes
        .filter((note: any) => note.est_validee && String(note.controle?.type || '').toUpperCase() !== 'EXAMEN_RATTRAPAGE')
        .map((note: any) => Number(note.etudiant_id)),
    ));
    const retakeLockedStudentIds = Array.from(new Set(
      notes
        .filter((note: any) => note.est_validee && String(note.controle?.type || '').toUpperCase() === 'EXAMEN_RATTRAPAGE')
        .map((note: any) => Number(note.etudiant_id)),
    ));
    const moduleSummary = await this.getModuleFinalAverages({ anneeId, elementId, filiereId, semestre });

    return {
      controles,
      notes,
      normalLockedStudentIds,
      retakeLockedStudentIds,
      module: moduleSummary.module,
      moduleFinalAverages: moduleSummary.averages,
      weights: await this.getGradeWeights({ annee_id: anneeId, filiere_id: filiereId || 0, element_id: elementId }),
    };
  }

  async getGradePublication(query: any) {
    const scope = await this.resolveGradePublicationScope(query);
    return this.gradePublicationStatus(scope);
  }

  async approveGradebook(dto: any, user?: any) {
    const scope = await this.resolveGradePublicationScope(dto);
    const payload = {
      ...scope,
      approved: true,
      approved_at: new Date().toISOString(),
      approved_by: user?.compte_id || null,
    };

    await this.prisma.auditLog.create({
      data: {
        compte_id: user?.compte_id || null,
        action: 'UPSERT',
        entite: 'NotesPublication',
        entite_id: scope.element_id,
        nouvelle_valeur: JSON.stringify(payload),
      },
    });

    return { approved: true, approvedAt: payload.approved_at, scope };
  }

  private async resolveGradePublicationScope(input: any) {
    const annee_id = Number(input.annee_id || input.anneeId);
    const filiere_id = Number(input.filiere_id || input.filiereId);
    const element_id = Number(input.element_id || input.elementId);
    const niveau_id = input.niveau_id || input.niveauId ? Number(input.niveau_id || input.niveauId) : null;
    const semestre = String(input.semestre || '').trim().toUpperCase();
    if (!annee_id || !filiere_id || !element_id || !semestre) {
      throw new BadRequestException('Annee, filiere, semestre et element sont requis pour publier les notes.');
    }

    await this.assertElementPlanMatchesSemester(annee_id, filiere_id, element_id, semestre);
    const element = await this.prisma.element.findUnique({
      where: { id_element: element_id },
      select: { module_id: true },
    });
    if (!element) throw new NotFoundException(`Element #${element_id} introuvable.`);

    const scope = { annee_id, filiere_id, niveau_id, semestre, module_id: element.module_id, element_id };
    return { ...scope, scopeKey: this.gradePublicationScopeKey(scope) };
  }

  private gradePublicationScopeKey(input: { annee_id: number; filiere_id: number; niveau_id?: number | null; semestre: string; module_id: number; element_id: number }) {
    return [
      `annee:${input.annee_id}`,
      `filiere:${input.filiere_id}`,
      `niveau:${input.niveau_id || 0}`,
      `semestre:${String(input.semestre).trim().toUpperCase()}`,
      `module:${input.module_id}`,
      `element:${input.element_id}`,
    ].join('|');
  }

  private async gradePublicationStatus(scope: { scopeKey: string; element_id: number }) {
    const logs = await this.prisma.auditLog.findMany({
      where: { entite: 'NotesPublication', entite_id: scope.element_id, action: 'UPSERT' },
      orderBy: [{ date_action: 'desc' }, { id_audit: 'desc' }],
      take: 300,
    });
    const found = logs.find((log) => {
      try {
        return JSON.parse(log.nouvelle_valeur || '{}').scopeKey === scope.scopeKey;
      } catch {
        return false;
      }
    });
    if (!found) return { approved: false, approvedAt: null };
    const payload = JSON.parse(found.nouvelle_valeur || '{}');
    return { approved: payload.approved === true, approvedAt: payload.approved_at || found.date_action };
  }

  private async invalidateGradePublication(
    tx: any,
    input: { annee_id: number; filiere_id: number; niveau_id?: number | null; semestre?: string | null; module_id: number; element_id: number },
    user?: any,
  ) {
    const semestre = String(input.semestre || '').trim().toUpperCase();
    if (!semestre) return;
    const scopes = [input.niveau_id || null, null]
      .filter((niveauId, index, values) => values.indexOf(niveauId) === index)
      .map((niveau_id) => ({ ...input, niveau_id, semestre }));

    for (const scope of scopes) {
      await tx.auditLog.create({
        data: {
          compte_id: user?.compte_id || null,
          action: 'UPSERT',
          entite: 'NotesPublication',
          entite_id: input.element_id,
          nouvelle_valeur: JSON.stringify({
            ...scope,
            scopeKey: this.gradePublicationScopeKey(scope),
            approved: false,
            invalidated_at: new Date().toISOString(),
          }),
        },
      });
    }
  }

  private async filterPublishedNotesForStudent(notes: any[], filters: any) {
    if (!notes.length) return notes;
    const logs = await this.prisma.auditLog.findMany({
      where: { entite: 'NotesPublication', action: 'UPSERT' },
      orderBy: [{ date_action: 'desc' }, { id_audit: 'desc' }],
      take: 5000,
    });
    const publicationByScope = new Map<string, boolean>();
    for (const log of logs) {
      try {
        const payload = JSON.parse(log.nouvelle_valeur || '{}');
        if (payload.scopeKey && !publicationByScope.has(payload.scopeKey)) {
          publicationByScope.set(payload.scopeKey, payload.approved === true);
        }
      } catch {
        // Ignore malformed legacy audit entries.
      }
    }

    const requestedFiliereId = filters.filiereId || filters.filiere_id ? Number(filters.filiereId || filters.filiere_id) : null;
    return notes.filter((note: any) => {
      const controle = note.controle || {};
      const element = controle.element || {};
      const module = element.module || {};
      const annee_id = Number(controle.session?.annee_id || filters.anneeId || filters.annee_id);
      const semestre = String(controle.semestre || filters.semestre || '').trim().toUpperCase();
      const niveau_id = controle.affectation?.niveau_id || null;
      const filiereIds = requestedFiliereId
        ? [requestedFiliereId]
        : (module.plans || [])
          .filter((plan: any) => Number(plan.annee_id) === annee_id && (!semestre || String(plan.semestre).toUpperCase() === semestre))
          .map((plan: any) => Number(plan.filiere_id));

      return filiereIds.some((filiere_id: number) => {
        const exactKey = this.gradePublicationScopeKey({ annee_id, filiere_id, niveau_id, semestre, module_id: Number(module.id_module), element_id: Number(element.id_element) });
        const allLevelsKey = this.gradePublicationScopeKey({ annee_id, filiere_id, niveau_id: null, semestre, module_id: Number(module.id_module), element_id: Number(element.id_element) });
        return publicationByScope.get(exactKey) === true || publicationByScope.get(allLevelsKey) === true;
      });
    });
  }

  private async getModuleFinalAverages(input: { anneeId: number; elementId: number; filiereId?: number; semestre?: string }) {
    const selectedElement = await this.prisma.element.findUnique({
      where: { id_element: input.elementId },
      select: {
        module: {
          select: {
            id_module: true,
            code: true,
            nom: true,
            elements: {
              select: {
                id_element: true,
                poids_filieres: {
                  ...(input.filiereId ? { where: { filiere_id: input.filiereId } } : {}),
                  select: { filiere_id: true, poids: true },
                },
                controles: {
                  where: {
                    session: { annee_id: input.anneeId },
                    ...(input.semestre ? { semestre: input.semestre } : {}),
                  },
                  include: {
                    notes: {
                      select: { etudiant_id: true, valeur: true, est_absent: true, est_justifie: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    const module = selectedElement?.module;
    if (!module) return { module: null, averages: {} };

    const weightedElements = module.elements.filter((element: any) => element.poids_filieres?.length > 0);
    const elements = weightedElements.length ? weightedElements : module.elements;
    const studentIds = Array.from(new Set(
      elements.flatMap((element: any) =>
        element.controles.flatMap((controle: any) => controle.notes.map((note: any) => Number(note.etudiant_id))),
      ),
    )).filter(Boolean) as number[];
    const filiere = input.filiereId
      ? await this.prisma.filiere.findUnique({ where: { id_filiere: input.filiereId }, select: { type: true } })
      : null;
    const threshold = String(filiere?.type || '').toUpperCase() === 'CYCLE_INGENIEUR' ? 12 : 10;
    const averages: Record<string, number | null> = {};

    for (const studentId of studentIds) {
      const elementResults = elements.map((element: any) => {
        const controls = element.controles.map((controle: any) => ({
          ...controle,
          notes: controle.notes.filter((note: any) => Number(note.etudiant_id) === studentId),
        }));
        const normalControls = controls.filter((controle: any) => controle.type !== 'EXAMEN_RATTRAPAGE');
        const initialAverage = this.computeGroupedControlsAverage(normalControls);
        const retakeNotes = controls
          .filter((controle: any) => controle.type === 'EXAMEN_RATTRAPAGE')
          .flatMap((controle: any) => controle.notes)
          .filter((note: any) => note.valeur !== null && note.valeur !== undefined);
        const retakeAverage = retakeNotes.length
          ? this.computeRetakeAverageFromControls(normalControls, Number(retakeNotes[retakeNotes.length - 1].valeur))
          : null;
        const average = initialAverage === null
          ? null
          : initialAverage >= threshold || retakeAverage === null
            ? initialAverage
            : retakeAverage;
        const configuredWeight = Number(element.poids_filieres?.[0]?.poids);
        return {
          average,
          weight: Number.isFinite(configuredWeight) && configuredWeight > 0 ? configuredWeight : 0,
          hasRetake: retakeNotes.length > 0,
        };
      });

      if (!elementResults.length || elementResults.some((element: any) => element.average === null)) {
        averages[String(studentId)] = null;
        continue;
      }
      const totalWeight = elementResults.reduce((sum: number, element: any) => sum + element.weight, 0);
      const rawAverage = totalWeight > 0
        ? elementResults.reduce((sum: number, element: any) => sum + Number(element.average) * element.weight, 0) / totalWeight
        : elementResults.reduce((sum: number, element: any) => sum + Number(element.average), 0) / elementResults.length;
      const roundedAverage = Math.round(rawAverage * 100) / 100;
      averages[String(studentId)] = elementResults.some((element: any) => element.hasRetake)
        ? Math.min(roundedAverage, threshold)
        : roundedAverage;
    }

    return {
      module: { id_module: module.id_module, code: module.code, nom: module.nom },
      averages,
    };
  }

  async getGradeWeights(input: { annee_id: number; filiere_id: number; element_id: number; prof_id?: number | null }) {
    const dpScope = this.gradeWeightScope({ ...input, prof_id: null });

    const logs = await this.prisma.auditLog.findMany({
      where: {
        entite: "GradePonderation",
        entite_id: input.element_id || undefined,
        action: "UPSERT",
      },
      orderBy: [{ date_action: "desc" }, { id_audit: "desc" }],
      take: 50,
    });

    const found = logs.find((log) => {
      try {
        return JSON.parse(log.nouvelle_valeur || "{}").scopeKey === dpScope;
      } catch {
        return false;
      }
    });
    if (found) {
      const payload = JSON.parse(found.nouvelle_valeur || "{}");
      return {
        weights: { ...this.defaultGradeWeights, ...(payload.weights || {}) },
        source: "DIRECTEUR_PEDAGOGIQUE",
        updatedAt: found.date_action,
      };
    }

    return { weights: this.defaultGradeWeights, source: "DEFAULT", updatedAt: null };
  }

  async saveGradeWeights(dto: SaveGradeWeightsDto, user?: any) {
    await this.ensureControleSemestreColumn();
    if (user?.roles?.includes("PROFESSEUR")) {
      throw new BadRequestException("La ponderation des notes est definie uniquement par le directeur pedagogique.");
    }
    if (dto.semestre) {
      await this.assertElementPlanMatchesSemester(dto.annee_id, dto.filiere_id, dto.element_id, dto.semestre);
    }
    await this.assertSemesterOpen({
      anneeId: dto.annee_id,
      filiereId: dto.filiere_id,
      niveauId: dto.niveau_id,
      semestre: dto.semestre,
    });

    const weights = this.sanitizeWeights(dto.weights);
    const payload = {
      scopeKey: this.gradeWeightScope({ ...dto, prof_id: null }),
      annee_id: dto.annee_id,
      filiere_id: dto.filiere_id,
      niveau_id: dto.niveau_id || null,
      semestre: dto.semestre || null,
      element_id: dto.element_id,
      prof_id: null,
      weights,
    };

    await this.prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          compte_id: user?.compte_id || null,
          action: "UPSERT",
          entite: "GradePonderation",
          entite_id: dto.element_id,
          nouvelle_valeur: JSON.stringify(payload),
        },
      });

      await this.syncControlCoefficients(tx, dto.annee_id, dto.filiere_id, dto.element_id, weights, dto.semestre);
    });

    return { weights, source: "DIRECTEUR_PEDAGOGIQUE" };
  }

  async getElementDispenses(query: any) {
    await this.ensureElementDispenseTable();
    const anneeId = Number(query.anneeId || query.annee_id);
    const filiereId = Number(query.filiereId || query.filiere_id);
    const etudiantId = query.etudiantId || query.etudiant_id ? Number(query.etudiantId || query.etudiant_id) : undefined;
    const elementId = query.elementId || query.element_id ? Number(query.elementId || query.element_id) : undefined;
    const moduleId = query.moduleId || query.module_id ? Number(query.moduleId || query.module_id) : undefined;

    if (!anneeId || !filiereId) {
      throw new BadRequestException("anneeId et filiereId sont requis pour consulter les dispenses.");
    }

    let elementIds: number[] | undefined;
    if (moduleId) {
      const elements = await this.prisma.element.findMany({
        where: { module_id: moduleId },
        select: { id_element: true },
      });
      elementIds = elements.map((element) => element.id_element);
      if (!elementIds.length) return { data: [] };
    }

    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT
        d.id_dispense,
        d.etudiant_id,
        d.element_id,
        d.annee_id,
        d.filiere_id,
        d.active,
        d.motif,
        d.created_at,
        d.updated_at,
        e.code AS element_code,
        e.nom AS element_nom,
        e.module_id,
        m.code AS module_code,
        m.nom AS module_nom,
        pe.semestre::text AS semestre,
        p.nom AS etudiant_nom,
        p.prenom AS etudiant_prenom,
        et.code_apogee
      FROM "ElementDispense" d
      LEFT JOIN "Element" e ON e.id_element = d.element_id
      LEFT JOIN "Module" m ON m.id_module = e.module_id
      LEFT JOIN "PlanEtude" pe
        ON pe.module_id = e.module_id
       AND pe.annee_id = d.annee_id
       AND pe.filiere_id = d.filiere_id
      LEFT JOIN "Etudiant" et ON et.id_etudiant = d.etudiant_id
      LEFT JOIN "Personne" p ON p.id_personne = et.personne_id
      WHERE d.annee_id = ${anneeId}
        AND d.filiere_id = ${filiereId}
    `;

    return {
      data: rows.filter((row) => {
        if (etudiantId && Number(row.etudiant_id) !== etudiantId) return false;
        if (elementId && Number(row.element_id) !== elementId) return false;
        if (elementIds && !elementIds.includes(Number(row.element_id))) return false;
        return true;
      }),
    };
  }

  async saveElementDispense(dto: any, user?: any) {
    await this.ensureElementDispenseTable();
    const anneeId = Number(dto.annee_id || dto.anneeId);
    const filiereId = Number(dto.filiere_id || dto.filiereId);
    const elementId = Number(dto.element_id || dto.elementId);
    const etudiantId = Number(dto.etudiant_id || dto.etudiantId);
    const active = dto.active !== false;
    const motif = String(dto.motif || "").trim() || null;

    if (!anneeId || !filiereId || !elementId || !etudiantId) {
      throw new BadRequestException("annee_id, filiere_id, element_id et etudiant_id sont requis.");
    }

    const [annee, filiere, element, etudiant] = await Promise.all([
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: anneeId }, select: { id_annee: true } }),
      this.prisma.filiere.findUnique({ where: { id_filiere: filiereId }, select: { id_filiere: true } }),
      this.prisma.element.findUnique({ where: { id_element: elementId }, select: { id_element: true } }),
      this.prisma.etudiant.findUnique({ where: { id_etudiant: etudiantId }, select: { id_etudiant: true } }),
    ]);

    if (!annee) throw new BadRequestException(`Annee #${anneeId} introuvable.`);
    if (!filiere) throw new BadRequestException(`Filiere #${filiereId} introuvable.`);
    if (!element) throw new BadRequestException(`Element #${elementId} introuvable.`);
    if (!etudiant) throw new BadRequestException(`Etudiant #${etudiantId} introuvable.`);

    const [row] = await this.prisma.$queryRaw<any[]>`
      INSERT INTO "ElementDispense"
        (etudiant_id, element_id, annee_id, filiere_id, active, motif, created_by, updated_at)
      VALUES
        (${etudiantId}, ${elementId}, ${anneeId}, ${filiereId}, ${active}, ${motif}, ${user?.compte_id || null}, now())
      ON CONFLICT (etudiant_id, element_id, annee_id, filiere_id) DO UPDATE SET
        active = EXCLUDED.active,
        motif = EXCLUDED.motif,
        created_by = EXCLUDED.created_by,
        updated_at = now()
      RETURNING *
    `;

    return row;
  }

  async saveGradebook(dto: SaveGradebookDto, user?: any) {
    await this.ensureControleSemestreColumn();
    await this.ensureElementDispenseTable();
    this.validateGradebook(dto, user);
    await this.assertElementPlanMatchesSemester(dto.annee_id, dto.filiere_id, dto.element_id, dto.semestre);
    await this.assertSemesterOpen({
      anneeId: dto.annee_id,
      filiereId: dto.filiere_id,
      niveauId: dto.niveau_id,
      semestre: dto.semestre,
    });
    const officialWeights = await this.getGradeWeights({
      annee_id: dto.annee_id,
      filiere_id: dto.filiere_id,
      element_id: dto.element_id,
    });
    const weights = this.sanitizeWeights(officialWeights.weights || this.defaultGradeWeights);

    return this.prisma.$transaction(async (tx) => {
      const affectation = dto.affectation_id
        ? await tx.affectationEnseignant.findUnique({ where: { id_affectation: dto.affectation_id } })
        : await tx.affectationEnseignant.findFirst({
            where: {
              prof_id: dto.prof_id,
              element_id: dto.element_id,
              annee_id: dto.annee_id,
              ...(dto.filiere_id ? { filiere_id: dto.filiere_id } : {}),
              ...(dto.niveau_id ? { niveau_id: dto.niveau_id } : {}),
              ...(dto.groupe_id ? { groupe_id: dto.groupe_id } : {}),
            },
          });

      const session = await this.ensureSession(tx, dto.annee_id, "NORMALE");
      const controls = await this.ensureGradebookControls(tx, dto, session.id_session, affectation?.id_affectation || null, weights);
      if (this.hasRetakeValues(dto)) {
        const retakeSession = await this.ensureSession(tx, dto.annee_id, "RATTRAPAGE");
        const retakeControl = await this.ensureRetakeControl(
          tx,
          dto,
          retakeSession.id_session,
          affectation?.id_affectation || null,
        );
        controls.set("retakeExam_1", retakeControl);
        controls.set("rattrapage_1", retakeControl);
      }
      let saved = 0;
      const activeDispenses = new Set(
        (await tx.$queryRaw<any[]>`
          SELECT etudiant_id
          FROM "ElementDispense"
          WHERE annee_id = ${Number(dto.annee_id)}
            AND filiere_id = ${Number(dto.filiere_id)}
            AND element_id = ${Number(dto.element_id)}
            AND active = true
        `).map((row: any) => Number(row.etudiant_id)),
      );

      for (const record of dto.records || []) {
        if (activeDispenses.has(Number(record.etudiant_id))) continue;
        for (const [valueKey, rawValue] of Object.entries(record.values || {})) {
          if (rawValue === "" || rawValue === null || rawValue === undefined) continue;
          const value = Number(rawValue);
          this.validateNoteValue(value);
          const controle = controls.get(valueKey);
          if (!controle) continue;

          const existingNote = await tx.note.findUnique({
            where: {
              controle_id_etudiant_id: {
                controle_id: controle.id_controle,
                etudiant_id: record.etudiant_id,
              },
            },
            select: { valeur: true, est_validee: true },
          });
          if (user?.roles?.includes('PROFESSEUR') && existingNote?.est_validee && Number(existingNote.valeur) !== value) {
            throw new BadRequestException('Cette saisie est verrouillee apres enregistrement.');
          }

          await tx.note.upsert({
            where: {
              controle_id_etudiant_id: {
                controle_id: controle.id_controle,
                etudiant_id: record.etudiant_id,
              },
            },
            create: {
              controle_id: controle.id_controle,
              etudiant_id: record.etudiant_id,
              prof_id: dto.prof_id,
              valeur: value,
              est_validee: false,
            },
            update: {
              valeur: value,
              prof_id: dto.prof_id,
              est_absent: false,
              date_saisie: new Date(),
            },
          });
          saved += 1;
        }

        await this.lockCompletedGradebookNotes(tx, record.etudiant_id, controls);
        await this.recalculateResultatElement(tx, record.etudiant_id, dto.element_id, dto.annee_id, dto.semestre, dto.filiere_id);
      }

      if (saved > 0) {
        const element = await tx.element.findUnique({
          where: { id_element: dto.element_id },
          select: { module_id: true },
        });
        if (element) {
          await this.invalidateGradePublication(tx, {
            annee_id: dto.annee_id,
            filiere_id: dto.filiere_id,
            niveau_id: dto.niveau_id,
            semestre: dto.semestre,
            module_id: element.module_id,
            element_id: dto.element_id,
          }, user);
        }
      }

      await tx.auditLog.create({
        data: {
          compte_id: user?.compte_id || null,
          action: "UPSERT",
          entite: "Gradebook",
          entite_id: dto.element_id,
          nouvelle_valeur: JSON.stringify({
            annee_id: dto.annee_id,
            filiere_id: dto.filiere_id,
            niveau_id: dto.niveau_id || null,
            semestre: dto.semestre || null,
            element_id: dto.element_id,
            prof_id: dto.prof_id,
            weights,
            records: dto.records?.length || 0,
            notes: saved,
          }),
        },
      });

      return { saved };
    });
  }

  async findOne(id: number) {
    await this.ensureControleSemestreColumn();
    const note = await this.prisma.note.findUnique({
      where: { id_note: id },
      include: {
        controle: {
          include: {
            affectation: true,
            element: {
              include: {
                module: {
                  include: { plans: true },
                },
              },
            },
            session: true,
          },
        },
        etudiant: {
          include: {
            personne: true,
            inscriptions: {
              include: { groupe: { include: { section: true } }, filiere: true, niveau: true },
            },
          },
        },
        prof: {
          include: { personne: true },
        },
      },
    });

    if (!note) {
      throw new NotFoundException(`Note #${id} introuvable`);
    }

    return note;
  }

  async update(id: number, dto: UpdateNoteDto, user?: any) {
    await this.ensureControleSemestreColumn();
    this.validateNoteValue(dto.valeur);

    const existingNote = await this.findOne(id);
    if (
      user?.roles?.includes('PROFESSEUR') &&
      existingNote.est_validee &&
      dto.valeur !== undefined &&
      Number(dto.valeur) !== Number(existingNote.valeur)
    ) {
      throw new BadRequestException('Cette saisie est verrouillee apres enregistrement.');
    }

    // If changing student or controle, verify uniqueness
    if (
      (dto.controle_id && dto.controle_id !== existingNote.controle_id) ||
      (dto.etudiant_id && dto.etudiant_id !== existingNote.etudiant_id)
    ) {
      const conflict = await this.prisma.note.findUnique({
        where: {
          controle_id_etudiant_id: {
            controle_id: dto.controle_id ?? existingNote.controle_id,
            etudiant_id: dto.etudiant_id ?? existingNote.etudiant_id,
          },
        },
      });

      if (conflict && conflict.id_note !== id) {
        throw new ConflictException(
          "Cet étudiant possède déjà une note pour ce contrôle.",
        );
      }
    }

    this.logger.log(`Mise à jour de la note #${id}`);
    await this.assertNoteSemesterOpen(existingNote);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.note.update({
        where: { id_note: id },
        data: dto,
      });

      const plan = existingNote.controle.element?.module?.plans?.find((item: any) =>
        Number(item.annee_id) === Number(existingNote.controle.session.annee_id)
        && String(item.semestre || '').toUpperCase() === String(existingNote.controle.semestre || '').toUpperCase(),
      );
      const filiereId = existingNote.controle.affectation?.filiere_id || plan?.filiere_id;
      if (filiereId) {
        await this.invalidateGradePublication(tx, {
          annee_id: existingNote.controle.session.annee_id,
          filiere_id: filiereId,
          niveau_id: existingNote.controle.affectation?.niveau_id || null,
          semestre: existingNote.controle.semestre,
          module_id: existingNote.controle.element.module_id,
          element_id: existingNote.controle.element_id,
        }, user);
      }

      await this.recalculateResultatElement(
        tx,
        updated.etudiant_id,
        existingNote.controle.element_id,
        existingNote.controle.session.annee_id,
        existingNote.controle.semestre,
      );

      await tx.auditLog.create({
        data: {
          compte_id: user?.compte_id || null,
          action: "UPDATE",
          entite: "Note",
          entite_id: id,
          ancienne_valeur: JSON.stringify({ valeur: existingNote.valeur }),
          nouvelle_valeur: JSON.stringify({ valeur: updated.valeur }),
        },
      });

      return updated;
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de la note #${id}`);
    return this.prisma.note.delete({ where: { id_note: id } });
  }

  private validateNoteValue(value?: number | null) {
    if (value === undefined || value === null) return;

    const note = Number(value);
    if (!Number.isFinite(note) || note < 0 || note > 20) {
      throw new BadRequestException("La note doit être comprise entre 0 et 20 inclus.");
    }
  }

  private sanitizeWeights(input: Record<string, number>) {
    const weights: Record<string, number> = { ...this.defaultGradeWeights, ...(input || {}) };
    for (const key of Object.keys(weights)) {
      const value = Number(weights[key]);
      weights[key] = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
    }
    return weights;
  }

  private gradeWeightScope(input: { annee_id: number; filiere_id: number; element_id: number; prof_id?: number | null }) {
    return [
      `annee:${input.annee_id || 0}`,
      `filiere:${input.filiere_id || 0}`,
      `element:${input.element_id || 0}`,
      `prof:${input.prof_id || "default"}`,
    ].join("|");
  }

  private validateGradebook(dto: SaveGradebookDto, user?: any) {
    if (user?.roles?.includes("PROFESSEUR") && user?.prof_id && user.prof_id !== dto.prof_id) {
      throw new BadRequestException("Un professeur ne peut enregistrer que ses propres notes.");
    }
    if (!dto.records?.length) {
      throw new BadRequestException("Aucune note à enregistrer.");
    }
    if (!dto.semestre || !/^S\d+$/i.test(String(dto.semestre))) {
      throw new BadRequestException("Semestre requis pour enregistrer les notes.");
    }
  }

  private async ensureSession(tx: any, anneeId: number, type: "NORMALE" | "RATTRAPAGE") {
    return tx.sessionExamen.upsert({
      where: { annee_id_type: { annee_id: anneeId, type } },
      create: {
        annee_id: anneeId,
        type,
        libelle: type === "NORMALE" ? "Session normale" : "Session de rattrapage",
      },
      update: {},
    });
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

  private computeGroupedControlsAverage(controles: any[]) {
    const requiredGroups = new Set(["controleContinu", "travauxPratiques", "examenFinal"]);
    const groups = new Map<string, { weight: number; values: number[] }>();

    for (const controle of controles) {
      const groupKey = this.controlGroupKey(controle);
      if (groupKey === "autre") continue;
      const current = groups.get(groupKey) || { weight: 0, values: [] };
      current.weight += Math.max(0, Number(controle.coefficient) || 0);
      for (const note of controle.notes || []) {
        if (note.valeur === null || note.valeur === undefined) continue;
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

    return totalWeight > 0 ? weightedSum / totalWeight : null;
  }

  private computeRetakeAverageFromControls(controles: any[], retakeExam: number) {
    const groups = new Map<string, { weight: number; values: number[] }>();

    for (const controle of controles) {
      const groupKey = this.controlGroupKey(controle);
      if (groupKey === "autre") continue;
      const current = groups.get(groupKey) || { weight: 0, values: [] };
      current.weight += Math.max(0, Number(controle.coefficient) || 0);
      for (const note of controle.notes || []) {
        if (note.valeur === null || note.valeur === undefined) continue;
        current.values.push(note.est_absent && !note.est_justifie ? 0 : Number(note.valeur));
      }
      groups.set(groupKey, current);
    }

    const tpGroup = groups.get("travauxPratiques");
    if (!tpGroup?.values.length) return null;
    const tpAverage = tpGroup.values.reduce((sum, value) => sum + value, 0) / tpGroup.values.length;
    const totalWeight = Array.from(groups.values()).reduce((sum, group) => group.values.length ? sum + group.weight : sum, 0);
    const tpWeight = Math.max(0, Number(tpGroup.weight) || 0);
    if (!totalWeight || tpWeight >= totalWeight) return retakeExam;

    return ((tpAverage * tpWeight) + (retakeExam * (totalWeight - tpWeight))) / totalWeight;
  }

  private async validationThreshold(tx: any, input: { anneeId: number; etudiantId: number; filiereId?: number | null }) {
    let filiere: any = null;
    if (input.filiereId) {
      filiere = await tx.filiere.findUnique({
        where: { id_filiere: Number(input.filiereId) },
        select: { type: true },
      });
    }
    if (!filiere) {
      const inscription = await tx.inscriptionAnnuelle.findFirst({
        where: { etudiant_id: Number(input.etudiantId), annee_id: Number(input.anneeId) },
        include: { filiere: { select: { type: true } } },
      });
      filiere = inscription?.filiere;
    }
    return String(filiere?.type || "").toUpperCase() === "CYCLE_INGENIEUR" ? 12 : 10;
  }

  private assessmentDefinitions(weights: Record<string, number>) {
    return [
      { group: "controleContinu", type: "CONTROLE_CONTINU", prefix: "CC", count: 4, coefficient: Number(weights.controleContinu || 0) / 4 },
      { group: "travauxPratiques", type: "TP_NOTE", prefix: "TP", count: 4, coefficient: Number(weights.travauxPratiques || 0) / 4 },
      { group: "activiteParascolaire", type: "CONTROLE_CONTINU", prefix: "AP", count: 3, coefficient: Number(weights.activiteParascolaire || 0) / 3 },
      { group: "examenFinal", type: "EXAMEN_NORMAL", prefix: "Examen", count: 1, coefficient: Number(weights.examenFinal || 0) },
    ];
  }

  private hasRetakeValues(dto: SaveGradebookDto) {
    return (dto.records || []).some((record) =>
      Object.entries(record.values || {}).some(([key, value]) =>
        this.isRetakeValueKey(key) && value !== "" && value !== null && value !== undefined,
      ),
    );
  }

  private isRetakeValueKey(valueKey: string) {
    return ["retakeExam_1", "rattrapage_1", "examenRattrapage_1"].includes(valueKey);
  }

  private async lockCompletedGradebookNotes(tx: any, etudiantId: number, controls: Map<string, any>) {
    const normalControls = Array.from(controls.values()).filter(
      (controle: any) => String(controle?.type || '').toUpperCase() !== 'EXAMEN_RATTRAPAGE',
    );
    const enteredNotes = normalControls.length
      ? await tx.note.findMany({
          where: {
            etudiant_id: etudiantId,
            controle_id: { in: normalControls.map((controle: any) => controle.id_controle) },
            valeur: { not: null },
          },
          select: { controle_id: true },
        })
      : [];
    const enteredControlIds = new Set(enteredNotes.map((note: any) => Number(note.controle_id)));
    const completedGroups = new Set<string>(
      normalControls
        .filter((controle: any) => enteredControlIds.has(Number(controle.id_controle)))
        .map((controle: any) => this.controlGroupKey(controle)),
    );
    const requiredGroups = ['controleContinu', 'travauxPratiques', 'examenFinal'];
    if (requiredGroups.every((group) => completedGroups.has(group))) {
      await tx.note.updateMany({
        where: {
          etudiant_id: etudiantId,
          controle_id: { in: normalControls.map((controle: any) => controle.id_controle) },
        },
        data: { est_validee: true },
      });
    }

    const retakeControls = Array.from(controls.values()).filter(
      (controle: any) => String(controle?.type || '').toUpperCase() === 'EXAMEN_RATTRAPAGE',
    );
    if (retakeControls.length) {
      await tx.note.updateMany({
        where: {
          etudiant_id: etudiantId,
          controle_id: { in: retakeControls.map((controle: any) => controle.id_controle) },
          valeur: { not: null },
        },
        data: { est_validee: true },
      });
    }
  }

  private async ensureGradebookControls(tx: any, dto: SaveGradebookDto, sessionId: number, affectationId: number | null, weights: Record<string, number>) {
    const controls = new Map<string, any>();

    for (const definition of this.assessmentDefinitions(weights)) {
      for (let index = 1; index <= definition.count; index += 1) {
        const valueKey = `${definition.group}_${index}`;
        const libelle = definition.count > 1 ? `${definition.prefix}${index}` : definition.prefix;
        const existing = await tx.controle.findFirst({
          where: {
            element_id: dto.element_id,
            session_id: sessionId,
            affectation_id: affectationId,
            semestre: String(dto.semestre).trim().toUpperCase(),
            libelle,
          },
        });

        const data = {
          element_id: dto.element_id,
          session_id: sessionId,
          affectation_id: affectationId,
          semestre: String(dto.semestre).trim().toUpperCase(),
          type: definition.type,
          libelle,
          coefficient: definition.coefficient,
          est_eliminatoire: false,
        };

        const controle = existing
          ? await tx.controle.update({ where: { id_controle: existing.id_controle }, data })
          : await tx.controle.create({ data });

        controls.set(valueKey, controle);
      }
    }

    return controls;
  }

  private async ensureRetakeControl(tx: any, dto: SaveGradebookDto, sessionId: number, affectationId: number | null) {
    const libelle = "Examen rattrapage";
    const data = {
      element_id: dto.element_id,
      session_id: sessionId,
      affectation_id: affectationId,
      semestre: String(dto.semestre).trim().toUpperCase(),
      type: "EXAMEN_RATTRAPAGE",
      libelle,
      coefficient: 1,
      est_eliminatoire: false,
    };

    const existing = await tx.controle.findFirst({
      where: {
        element_id: dto.element_id,
        session_id: sessionId,
        affectation_id: affectationId,
        semestre: String(dto.semestre).trim().toUpperCase(),
        libelle,
      },
    });

    return existing
      ? tx.controle.update({ where: { id_controle: existing.id_controle }, data })
      : tx.controle.create({ data });
  }

  private async syncControlCoefficients(tx: any, anneeId: number, filiereId: number, elementId: number, weights: Record<string, number>, semestre?: string | null) {
    const session = await tx.sessionExamen.findUnique({
      where: { annee_id_type: { annee_id: anneeId, type: "NORMALE" } },
    });
    if (!session) return;

    for (const definition of this.assessmentDefinitions(weights)) {
      for (let index = 1; index <= definition.count; index += 1) {
        const libelle = definition.count > 1 ? `${definition.prefix}${index}` : definition.prefix;
        await tx.controle.updateMany({
          where: {
            element_id: elementId,
            session_id: session.id_session,
            libelle,
            ...(semestre ? { semestre: String(semestre).trim().toUpperCase() } : {}),
            affectation: { filiere_id: filiereId },
          },
          data: { coefficient: definition.coefficient },
        });
      }
    }
  }

  private async assertElementPlanMatchesSemester(anneeId: number, filiereId: number, elementId: number, semestre?: string | null) {
    const normalizedSemestre = semestre ? String(semestre).trim().toUpperCase() : "";
    if (!anneeId || !filiereId || !elementId || !normalizedSemestre) return;

    const match = await this.prisma.element.findFirst({
      where: {
        id_element: Number(elementId),
        module: {
          plans: {
            some: {
              annee_id: Number(anneeId),
              filiere_id: Number(filiereId),
              semestre: normalizedSemestre as any,
            },
          },
        },
      },
      select: { id_element: true },
    });

    if (!match) {
      throw new BadRequestException("Cet element n'appartient pas au semestre selectionne pour cette filiere et cette annee.");
    }
  }

  private async assertSemesterOpen(input: { anneeId: number; filiereId?: number | null; niveauId?: number | null; semestre?: string | null }) {
    const semestre = input.semestre ? String(input.semestre).trim().toUpperCase() : "";
    if (!input.anneeId || !input.filiereId || !input.niveauId || !semestre) return;

    try {
      const rows = await this.prisma.$queryRaw<Array<{ id_closure: number }>>`
        SELECT id_closure
        FROM "AcademicClosure"
        WHERE annee_id = ${Number(input.anneeId)}
          AND filiere_id = ${Number(input.filiereId)}
          AND niveau_id = ${Number(input.niveauId)}
          AND semestre = ${semestre}
          AND target_type = 'SEMESTRE'
          AND statut = 'CLOTURE'
        LIMIT 1
      `;
      if (rows.length) {
        throw new BadRequestException(`Le semestre ${semestre} est cloture. Les notes ne peuvent plus etre modifiees.`);
      }
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
    }
  }

  private async assertNoteSemesterOpen(note: any) {
    const anneeId = Number(note?.controle?.session?.annee_id || 0);
    const affectation = note?.controle?.affectation || {};
    const inscription = (note?.etudiant?.inscriptions || []).find((item: any) => Number(item.annee_id) === anneeId) || {};
    const filiereId = Number(affectation.filiere_id || inscription.filiere_id || 0);
    const niveauId = Number(affectation.niveau_id || inscription.niveau_id || 0);
    const plans = note?.controle?.element?.module?.plans || [];
    const plan = plans.find((item: any) =>
      Number(item.annee_id) === anneeId &&
      (!filiereId || Number(item.filiere_id) === filiereId)
    );

    await this.assertSemesterOpen({
      anneeId,
      filiereId,
      niveauId,
      semestre: plan?.semestre,
    });
  }

  private async ensureControleSemestreColumn() {
    await this.prisma.$executeRawUnsafe(`ALTER TABLE "Controle" ADD COLUMN IF NOT EXISTS "semestre" VARCHAR(10)`);
    await this.prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "Controle_session_id_semestre_idx"
      ON "Controle"("session_id", "semestre")
    `);
    await this.prisma.$executeRawUnsafe(`
      UPDATE "Controle" c
      SET semestre = matched.semestre
      FROM (
        SELECT DISTINCT ON (c2.id_controle)
          c2.id_controle,
          pe.semestre::text AS semestre
        FROM "Controle" c2
        JOIN "SessionExamen" s ON s.id_session = c2.session_id
        JOIN "Element" el ON el.id_element = c2.element_id
        JOIN "PlanEtude" pe ON pe.module_id = el.module_id AND pe.annee_id = s.annee_id
        LEFT JOIN "AffectationEnseignant" ae ON ae.id_affectation = c2.affectation_id
        WHERE c2.semestre IS NULL
          AND (ae.filiere_id IS NULL OR pe.filiere_id = ae.filiere_id)
        ORDER BY c2.id_controle, pe.semestre
      ) matched
      WHERE c.id_controle = matched.id_controle
        AND c.semestre IS NULL
    `);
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
}
