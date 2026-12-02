import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAffectationEnseignantDto } from "./dto/create-affectation.dto";
import { UpdateAffectationEnseignantDto } from "./dto/update-affectation.dto";

@Injectable()
export class AffectationsEnseignantsService {
  private readonly logger = new Logger(AffectationsEnseignantsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateAffectationEnseignantDto, scopeEcoleId?: number) {
    await this.ensureAffectationScopeColumns(this.prisma);

    return this.prisma.$transaction(async (tx) => {
      const [prof, element, annee] = await Promise.all([
        tx.professeur.findUnique({ where: { id_prof: dto.prof_id } }),
        tx.element.findUnique({ where: { id_element: dto.element_id } }),
        tx.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
      ]);

      if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
      if (!element) throw new BadRequestException(`Element #${dto.element_id} introuvable.`);
      if (!annee) throw new BadRequestException(`Annee #${dto.annee_id} introuvable.`);

      await this.validateSchoolScope(tx, prof.id_prof, element.id_element, scopeEcoleId);
      const scope = await this.resolveAffectationScope(tx, dto, element, scopeEcoleId);
      await this.ensureTeachingLinks(tx, prof.id_prof, scope.filiere_id);
      const stableScope = await this.buildStableScope(tx, scope);
      const existingStableRows = await this.findStableAffectations(tx, {
        prof_id: dto.prof_id,
        element_id: dto.element_id,
        filiere_id: scope.filiere_id,
        niveau_id: scope.niveau_id,
        type_seance: dto.type_seance,
      }, stableScope);
      if (existingStableRows.some((row: any) => Number(row.annee_id) === Number(dto.annee_id))) {
        throw new ConflictException(
          "Ce professeur est deja affecte a cet element avec le meme type de seance. L'affectation reste valable pour toutes les annees universitaires.",
        );
      }

      if (prof.charge_horaire_min) {
        const currentAffectations = await tx.affectationEnseignant.findMany({
          where: { prof_id: dto.prof_id, annee_id: dto.annee_id },
        });

        const sumVolume = currentAffectations.reduce((acc, curr) => acc + curr.volume_horaire, 0);
        const newVolume = dto.volume_horaire || 0;

        if (sumVolume + newVolume > prof.charge_horaire_min) {
          throw new BadRequestException(
            `Le volume horaire total (${sumVolume + newVolume}h) depasse la charge horaire definie (${prof.charge_horaire_min}h) pour ce professeur.`,
          );
        }
      }

      this.logger.log(`Creation affectation pour Prof #${dto.prof_id} - Element #${dto.element_id}`);
      return this.createStableAffectationsForAllYears(tx, {
        dto,
        scope,
        stableScope,
        existingStableRows,
      });
    });
  }

  async findAll(page: number, limit: number) {
    await this.ensureAffectationScopeColumns(this.prisma);

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.affectationEnseignant.findMany({
        skip,
        take: limit,
        orderBy: [{ annee_id: "desc" }, { id_affectation: "desc" }],
        include: {
          prof: { include: { personne: { select: { nom: true, prenom: true } } } },
          element: { select: { nom: true, code: true } },
          filiere: { select: { id_filiere: true, nom: true, code: true, type: true } },
          niveau: { select: { id_niveau: true, nom: true, code: true } },
          section: { select: { numero: true } },
          groupe: { select: { numero: true, type: true } },
          annee: { select: { libelle: true } },
        },
      }),
      this.prisma.affectationEnseignant.count(),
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

  async findByProfAndAnnee(profId: number, anneeId: number, scopeEcoleId?: number) {
    await this.ensureAffectationScopeColumns(this.prisma);

    if (scopeEcoleId) {
      await this.ensureProfInScope(profId, scopeEcoleId);
    }

    await this.carryForwardAffectationsToYear(profId, anneeId);

    return this.prisma.affectationEnseignant.findMany({
      where: {
        prof_id: profId,
        annee_id: anneeId,
      },
      select: {
        id_affectation: true,
        prof_id: true,
        element_id: true,
        annee_id: true,
        filiere_id: true,
        niveau_id: true,
        section_id: true,
        groupe_id: true,
        type_seance: true,
        volume_horaire: true,
        est_validee: true,
        date_affectation: true,
        element: {
          select: {
            id_element: true,
            nom: true,
            code: true,
            module: {
              select: {
                id_module: true,
                nom: true,
                code: true,
                plans: {
                  where: { annee_id: anneeId },
                  select: {
                    filiere_id: true,
                    semestre: true,
                  },
                },
              },
            },
            poids_filieres: {
              select: {
                filiere: {
                  select: {
                    id_filiere: true,
                    nom: true,
                    code: true,
                    type: true,
                  },
                },
              },
            },
          },
        },
        filiere: {
          select: {
            id_filiere: true,
            nom: true,
            code: true,
            type: true,
            departement: {
              select: {
                ecole: {
                  select: {
                    id_ecole: true,
                    nom: true,
                  },
                },
              },
            },
          },
        },
        niveau: {
          select: {
            id_niveau: true,
            nom: true,
            code: true,
          },
        },
        section: {
          select: {
            id_section: true,
            numero: true,
          },
        },
        groupe: {
          select: {
            id_groupe: true,
            numero: true,
            type: true,
          },
        },
      },
      orderBy: { id_affectation: "asc" },
    });
  }

  private async carryForwardAffectationsToYear(profId: number, anneeId: number) {
    const targetYear = await this.prisma.anneeUniversitaire.findUnique({
      where: { id_annee: anneeId },
      select: { id_annee: true, date_debut: true },
    });
    if (!targetYear) return;

    await this.prisma.$transaction(async (tx) => {
      // PostgreSQL returns `void` for this lock function. Execute it as a command
      // so Prisma does not try to deserialize the `void` result as query data.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${profId}, ${anneeId})`;

      const [currentRows, previousRows] = await Promise.all([
        tx.affectationEnseignant.findMany({
          where: { prof_id: profId, annee_id: anneeId },
          include: {
            section: true,
            groupe: { include: { section: true } },
          },
        }),
        tx.affectationEnseignant.findMany({
          where: {
            prof_id: profId,
            annee: { date_debut: { lt: targetYear.date_debut } },
          },
          include: {
            annee: { select: { date_debut: true } },
            section: true,
            groupe: { include: { section: true } },
          },
          orderBy: [
            { annee: { date_debut: "desc" } },
            { id_affectation: "desc" },
          ],
        }),
      ]);

      const stableKey = (row: any) => {
        const scope = this.buildStableScopeFromAffectation(row);
        return [
          row.element_id,
          row.filiere_id,
          row.niveau_id,
          row.type_seance,
          scope.sectionNumero ?? "",
          scope.groupeNumero ?? "",
          scope.groupeType ?? "",
        ].join(":");
      };

      const existingKeys = new Set(currentRows.map(stableKey));
      const processedKeys = new Set<string>();

      for (const source of previousRows) {
        const key = stableKey(source);
        if (existingKeys.has(key) || processedKeys.has(key)) continue;
        processedKeys.add(key);

        if (!source.filiere_id || !source.niveau_id) continue;
        const stableScope = this.buildStableScopeFromAffectation(source);
        const targetScope = await this.resolveStableScopeForYear(
          tx,
          {
            filiere_id: source.filiere_id,
            niveau_id: source.niveau_id,
            section_id: source.section_id,
            groupe_id: source.groupe_id,
          },
          stableScope,
          anneeId,
        );
        if (!targetScope) continue;

        await tx.affectationEnseignant.create({
          data: {
            prof_id: source.prof_id,
            element_id: source.element_id,
            annee_id: anneeId,
            filiere_id: targetScope.filiere_id,
            niveau_id: targetScope.niveau_id,
            section_id: targetScope.section_id,
            groupe_id: targetScope.groupe_id,
            type_seance: source.type_seance,
            volume_horaire: source.volume_horaire,
            est_validee: source.est_validee,
          },
        });
        existingKeys.add(key);
      }
    });
  }

  async findOne(id: number, scopeEcoleId?: number) {
    await this.ensureAffectationScopeColumns(this.prisma);

    const affectation = await this.prisma.affectationEnseignant.findUnique({
      where: { id_affectation: id },
      include: {
        prof: { include: { personne: true } },
        element: true,
        filiere: true,
        niveau: true,
        section: true,
        groupe: true,
        annee: true,
      },
    });

    if (!affectation) {
      throw new NotFoundException(`Affectation #${id} introuvable`);
    }

    await this.validateSchoolScope(this.prisma, affectation.prof_id, affectation.element_id, scopeEcoleId);

    return affectation;
  }

  async update(id: number, dto: UpdateAffectationEnseignantDto, scopeEcoleId?: number) {
    await this.ensureAffectationScopeColumns(this.prisma);

    const existing = await this.findOne(id, scopeEcoleId);

    if (dto.prof_id) {
      const prof = await this.prisma.professeur.findUnique({ where: { id_prof: dto.prof_id } });
      if (!prof) throw new BadRequestException(`Professeur #${dto.prof_id} introuvable.`);
    }
    if (dto.element_id) {
      const element = await this.prisma.element.findUnique({ where: { id_element: dto.element_id } });
      if (!element) throw new BadRequestException(`Element #${dto.element_id} introuvable.`);
    }
    if (dto.annee_id) {
      const annee = await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } });
      if (!annee) throw new BadRequestException(`Annee #${dto.annee_id} introuvable.`);
    }

    await this.validateSchoolScope(
      this.prisma,
      dto.prof_id ?? existing.prof_id,
      dto.element_id ?? existing.element_id,
      scopeEcoleId,
    );
    const element = dto.element_id
      ? await this.prisma.element.findUnique({ where: { id_element: dto.element_id } })
      : await this.prisma.element.findUnique({ where: { id_element: existing.element_id } });
    const scope = await this.resolveAffectationScope(
      this.prisma,
      {
        ...existing,
        ...dto,
        prof_id: dto.prof_id ?? existing.prof_id,
        element_id: dto.element_id ?? existing.element_id,
        annee_id: dto.annee_id ?? existing.annee_id,
        filiere_id: dto.filiere_id ?? existing.filiere_id ?? undefined,
        niveau_id: dto.niveau_id ?? existing.niveau_id ?? undefined,
        section_id: dto.section_id ?? existing.section_id ?? undefined,
        groupe_id: dto.groupe_id ?? existing.groupe_id ?? undefined,
      },
      element,
      scopeEcoleId,
    );
    await this.ensureTeachingLinks(this.prisma, dto.prof_id ?? existing.prof_id, scope.filiere_id);
    await this.assertNoDuplicateAffectation(this.prisma, {
      prof_id: dto.prof_id ?? existing.prof_id,
      element_id: dto.element_id ?? existing.element_id,
      filiere_id: scope.filiere_id,
      niveau_id: scope.niveau_id,
      section_id: scope.section_id,
      groupe_id: scope.groupe_id,
      type_seance: dto.type_seance ?? existing.type_seance,
      excludeId: id,
    });

    this.logger.log(`Mise a jour de l'affectation #${id}`);
    return this.prisma.affectationEnseignant.update({
      where: { id_affectation: id },
      data: {
        ...dto,
        filiere_id: scope.filiere_id,
        niveau_id: scope.niveau_id,
        section_id: scope.section_id,
        groupe_id: scope.groupe_id,
      },
    });
  }

  async remove(id: number, scopeEcoleId?: number) {
    await this.ensureAffectationScopeColumns(this.prisma);

    const affectation = await this.prisma.affectationEnseignant.findUnique({
      where: { id_affectation: id },
      include: {
        filiere: {
          include: {
            departement: {
              select: { ecole_id: true },
            },
          },
        },
        section: true,
        groupe: {
          include: {
            section: true,
          },
        },
      },
    });

    if (!affectation) {
      throw new NotFoundException(`Affectation #${id} introuvable.`);
    }

    // Sécurité : vérifier que la filière de l'affectation appartient à l'école du directeur connecté
    if (scopeEcoleId) {
      const affectationEcoleId = affectation.filiere?.departement?.ecole_id;
      if (affectationEcoleId && affectationEcoleId !== scopeEcoleId) {
        this.logger.warn(
          `Tentative de suppression non autorisée : Directeur école #${scopeEcoleId} ` +
          `a tenté de supprimer l'affectation #${id} appartenant à l'école #${affectationEcoleId}`,
        );
        throw new ForbiddenException(
          "Vous n'êtes pas autorisé à supprimer cette affectation car elle appartient à une filière d'une autre école.",
        );
      }
    }

    const stableScope = this.buildStableScopeFromAffectation(affectation);
    const stableRows = await this.findStableAffectations(this.prisma, {
      prof_id: affectation.prof_id,
      element_id: affectation.element_id,
      filiere_id: affectation.filiere_id,
      niveau_id: affectation.niveau_id,
      type_seance: affectation.type_seance,
    }, stableScope);
    const stableIds = stableRows.map((row: any) => Number(row.id_affectation));

    this.logger.log(`Suppression de la serie d'affectations liee a #${id}`);
    return this.prisma.affectationEnseignant.deleteMany({
      where: { id_affectation: { in: stableIds.length ? stableIds : [id] } },
    });
  }

  private async ensureProfInScope(profId: number, scopeEcoleId: number) {
    const prof = await this.prisma.professeur.findUnique({
      where: { id_prof: profId },
      select: {
        ecole_id: true,
        departements: {
          where: { departement: { ecole_id: scopeEcoleId } },
          select: { prof_id: true },
        },
        filieres: {
          where: { filiere: { departement: { ecole_id: scopeEcoleId } } },
          select: { prof_id: true },
        },
      },
    });

    if (!prof) {
      throw new BadRequestException(`Professeur #${profId} introuvable.`);
    }

    if (prof.ecole_id !== scopeEcoleId && !prof.departements.length && !prof.filieres.length) {
      throw new BadRequestException("Ce professeur n'appartient pas a votre ecole.");
    }
  }

  private async validateSchoolScope(
    tx: any,
    profId: number,
    elementId: number,
    scopeEcoleId?: number,
  ) {
    if (!scopeEcoleId) return;

    const [prof, element] = await Promise.all([
      tx.professeur.findUnique({
        where: { id_prof: profId },
        select: { ecole_id: true },
      }),
      tx.element.findUnique({
        where: { id_element: elementId },
        select: { id_element: true },
      }),
    ]);

    if (!prof) {
      throw new BadRequestException(`Professeur #${profId} introuvable.`);
    }

    if (!element) {
      throw new BadRequestException(`Element #${elementId} introuvable.`);
    }

    const elementInSchool = await tx.element.count({
      where: {
        id_element: elementId,
        OR: [
          {
            poids_filieres: {
              some: {
                filiere: {
                  departement: {
                    ecole_id: scopeEcoleId,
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
                      ecole_id: scopeEcoleId,
                    },
                  },
                },
              },
            },
          },
        ],
      },
    });

    if (elementInSchool === 0) {
      throw new BadRequestException("Cet element n'appartient pas aux modules de votre ecole.");
    }
  }

  private async ensureAffectationScopeColumns(tx: any) {
    await tx.$executeRawUnsafe(`
      ALTER TABLE "AffectationEnseignant"
        ADD COLUMN IF NOT EXISTS "filiere_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "niveau_id" INTEGER
    `);
    await tx.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'AffectationEnseignant_filiere_id_fkey'
        ) THEN
          ALTER TABLE "AffectationEnseignant"
            ADD CONSTRAINT "AffectationEnseignant_filiere_id_fkey"
            FOREIGN KEY ("filiere_id") REFERENCES "Filiere"("id_filiere") ON DELETE SET NULL ON UPDATE CASCADE;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'AffectationEnseignant_niveau_id_fkey'
        ) THEN
          ALTER TABLE "AffectationEnseignant"
            ADD CONSTRAINT "AffectationEnseignant_niveau_id_fkey"
            FOREIGN KEY ("niveau_id") REFERENCES "NiveauEtude"("id_niveau") ON DELETE SET NULL ON UPDATE CASCADE;
        END IF;
      END $$
    `);
    await tx.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "AffectationEnseignant_annee_id_filiere_id_niveau_id_idx"
      ON "AffectationEnseignant"("annee_id", "filiere_id", "niveau_id")
    `);
  }

  private async resolveAffectationScope(
    tx: any,
    dto: any,
    element: any,
    scopeEcoleId?: number,
  ) {
    const filiereId = Number(dto.filiere_id || 0);
    const niveauId = Number(dto.niveau_id || 0);

    if (!filiereId || !niveauId) {
      throw new BadRequestException("La filiere et le niveau sont requis pour affecter un professeur.");
    }

    const [filiere, niveau] = await Promise.all([
      tx.filiere.findUnique({
        where: { id_filiere: filiereId },
        include: { departement: true },
      }),
      tx.niveauEtude.findUnique({
        where: { id_niveau: niveauId },
      }),
    ]);

    if (!filiere) throw new BadRequestException(`Filiere #${filiereId} introuvable.`);
    if (!niveau) throw new BadRequestException(`Niveau #${niveauId} introuvable.`);

    if (scopeEcoleId && filiere.departement?.ecole_id !== scopeEcoleId) {
      throw new BadRequestException("Cette filiere n'appartient pas a votre ecole.");
    }

    const elementId = Number(dto.element_id);
    const moduleId = Number(element?.module_id || 0);
    const elementLinkedToFiliere = await tx.elementFiliere.count({
      where: { element_id: elementId, filiere_id: filiereId },
    });
    const moduleLinkedToFiliere = moduleId
      ? await tx.planEtude.count({
          where: {
            filiere_id: filiereId,
            module_id: moduleId,
            annee_id: Number(dto.annee_id),
          },
        })
      : 0;

    if (!moduleLinkedToFiliere) {
      throw new BadRequestException("Le module de cet element n'est pas rattache a la filiere selectionnee pour cette annee.");
    }

    if (!elementLinkedToFiliere) {
      throw new BadRequestException("Cet element a ete retire de la filiere selectionnee et ne peut plus etre affecte.");
    }

    const requestedSectionId = dto.section_id ? Number(dto.section_id) : null;
    const requestedGroupeId = dto.groupe_id ? Number(dto.groupe_id) : null;
    let sectionId = requestedSectionId;

    if (requestedGroupeId) {
      const groupe = await tx.groupe.findUnique({
        where: { id_groupe: requestedGroupeId },
        include: { section: true },
      });
      if (!groupe) throw new BadRequestException(`Groupe #${requestedGroupeId} introuvable.`);
      if (groupe.section.filiere_id !== filiereId || groupe.section.niveau_id !== niveauId) {
        throw new BadRequestException("Le groupe choisi ne correspond pas a la filiere et au niveau selectionnes.");
      }
      if (Number(groupe.section.annee_id) !== Number(dto.annee_id)) {
        throw new BadRequestException("Le groupe choisi n'appartient pas a l'annee universitaire selectionnee.");
      }
      if (requestedSectionId && requestedSectionId !== groupe.section_id) {
        throw new BadRequestException("Le groupe choisi n'appartient pas a la section selectionnee.");
      }
      if (["TD", "TP"].includes(String(dto.type_seance)) && groupe.type !== dto.type_seance) {
        throw new BadRequestException(`Une seance ${dto.type_seance} doit etre associee a un groupe ${dto.type_seance}.`);
      }
      sectionId = groupe.section_id;
    }

    if (sectionId) {
      const section = await tx.section.findUnique({ where: { id_section: sectionId } });
      if (!section || section.filiere_id !== filiereId || section.niveau_id !== niveauId || Number(section.annee_id) !== Number(dto.annee_id)) {
        throw new BadRequestException("La section choisie ne correspond pas au perimetre d'affectation.");
      }
    }

    return {
      filiere_id: filiereId,
      niveau_id: niveauId,
      section_id: sectionId,
      groupe_id: requestedGroupeId,
    };
  }

  private async assertNoDuplicateAffectation(
    tx: any,
    input: {
      prof_id: number;
      element_id: number;
      filiere_id: number | null;
      niveau_id: number | null;
      section_id: number | null;
      groupe_id: number | null;
      type_seance: string;
      excludeId?: number;
    },
  ) {
    const stableScope = await this.buildStableScope(tx, input);
    const duplicates = await this.findStableAffectations(tx, input, stableScope);
    const hasDuplicate = duplicates.some((row: any) => Number(row.id_affectation) !== Number(input.excludeId || 0));
    if (hasDuplicate) {
      throw new ConflictException(
        "Ce professeur est deja affecte a cet element avec le meme type de seance. L'affectation reste valable pour toutes les annees universitaires.",
      );
    }
  }

  private async buildStableScope(tx: any, scope: { section_id?: number | null; groupe_id?: number | null }) {
    if (scope.groupe_id) {
      const groupe = await tx.groupe.findUnique({
        where: { id_groupe: Number(scope.groupe_id) },
        include: { section: true },
      });
      return {
        sectionNumero: groupe?.section?.numero ?? null,
        groupeNumero: groupe?.numero ?? null,
        groupeType: groupe?.type ?? null,
      };
    }

    if (scope.section_id) {
      const section = await tx.section.findUnique({
        where: { id_section: Number(scope.section_id) },
      });
      return {
        sectionNumero: section?.numero ?? null,
        groupeNumero: null,
        groupeType: null,
      };
    }

    return {
      sectionNumero: null,
      groupeNumero: null,
      groupeType: null,
    };
  }

  private buildStableScopeFromAffectation(affectation: any) {
    if (affectation.groupe_id) {
      return {
        sectionNumero: affectation.groupe?.section?.numero ?? affectation.section?.numero ?? null,
        groupeNumero: affectation.groupe?.numero ?? null,
        groupeType: affectation.groupe?.type ?? null,
      };
    }

    if (affectation.section_id) {
      return {
        sectionNumero: affectation.section?.numero ?? null,
        groupeNumero: null,
        groupeType: null,
      };
    }

    return {
      sectionNumero: null,
      groupeNumero: null,
      groupeType: null,
    };
  }

  private async findStableAffectations(
    tx: any,
    input: {
      prof_id: number;
      element_id: number;
      filiere_id: number | null;
      niveau_id: number | null;
      type_seance: string;
    },
    _stableScope: { sectionNumero: number | null; groupeNumero: number | null; groupeType: string | null },
  ) {
    const rows = await tx.affectationEnseignant.findMany({
      where: {
        prof_id: Number(input.prof_id),
        element_id: Number(input.element_id),
        filiere_id: input.filiere_id,
        niveau_id: input.niveau_id,
        type_seance: input.type_seance,
      },
      include: {
        section: true,
        groupe: {
          include: {
            section: true,
          },
        },
      },
      orderBy: [{ annee_id: "asc" }, { id_affectation: "asc" }],
    });

    return rows;
  }

  private matchesStableScope(
    row: any,
    stableScope: { sectionNumero: number | null; groupeNumero: number | null; groupeType: string | null },
  ) {
    if (stableScope.groupeNumero !== null) {
      return Number(row.groupe?.numero) === Number(stableScope.groupeNumero)
        && String(row.groupe?.type || "") === String(stableScope.groupeType || "")
        && Number(row.groupe?.section?.numero || row.section?.numero) === Number(stableScope.sectionNumero);
    }

    if (stableScope.sectionNumero !== null) {
      return !row.groupe_id && Number(row.section?.numero) === Number(stableScope.sectionNumero);
    }

    return !row.section_id && !row.groupe_id;
  }

  private async createStableAffectationsForAllYears(
    tx: any,
    input: {
      dto: CreateAffectationEnseignantDto;
      scope: { filiere_id: number; niveau_id: number; section_id: number | null; groupe_id: number | null };
      stableScope: { sectionNumero: number | null; groupeNumero: number | null; groupeType: string | null };
      existingStableRows: any[];
    },
  ) {
    const years = await tx.anneeUniversitaire.findMany({
      select: { id_annee: true },
      orderBy: [{ date_debut: "asc" }, { id_annee: "asc" }],
    });
    const existingYearIds = new Set(input.existingStableRows.map((row: any) => Number(row.annee_id)));
    let selectedYearRow = input.existingStableRows.find((row: any) => Number(row.annee_id) === Number(input.dto.annee_id)) || null;

    for (const year of years) {
      const yearId = Number(year.id_annee);
      if (existingYearIds.has(yearId)) continue;

      const yearScope = yearId === Number(input.dto.annee_id)
        ? input.scope
        : await this.resolveStableScopeForYear(tx, input.scope, input.stableScope, yearId);
      if (!yearScope) continue;

      const data = {
        prof_id: input.dto.prof_id,
        element_id: input.dto.element_id,
        annee_id: yearId,
        filiere_id: yearScope.filiere_id,
        niveau_id: yearScope.niveau_id,
        section_id: yearScope.section_id,
        groupe_id: yearScope.groupe_id,
        type_seance: input.dto.type_seance,
        volume_horaire: input.dto.volume_horaire,
        est_validee: input.dto.est_validee ?? false,
      };

      const existing = await tx.affectationEnseignant.findFirst({ where: data });
      if (existing) {
        if (yearId === Number(input.dto.annee_id)) selectedYearRow = existing;
        continue;
      }

      const created = await tx.affectationEnseignant.create({ data });
      if (yearId === Number(input.dto.annee_id)) selectedYearRow = created;
    }

    return selectedYearRow || input.existingStableRows[0] || null;
  }

  private async resolveStableScopeForYear(
    tx: any,
    baseScope: { filiere_id: number; niveau_id: number; section_id: number | null; groupe_id: number | null },
    stableScope: { sectionNumero: number | null; groupeNumero: number | null; groupeType: string | null },
    anneeId: number,
  ) {
    if (stableScope.sectionNumero === null) {
      return {
        filiere_id: baseScope.filiere_id,
        niveau_id: baseScope.niveau_id,
        section_id: null,
        groupe_id: null,
      };
    }

    const section = await tx.section.findFirst({
      where: {
        filiere_id: baseScope.filiere_id,
        niveau_id: baseScope.niveau_id,
        annee_id: anneeId,
        numero: stableScope.sectionNumero,
      },
    });
    if (!section) return null;

    if (stableScope.groupeNumero === null) {
      return {
        filiere_id: baseScope.filiere_id,
        niveau_id: baseScope.niveau_id,
        section_id: section.id_section,
        groupe_id: null,
      };
    }

    const groupe = await tx.groupe.findFirst({
      where: {
        section_id: section.id_section,
        numero: stableScope.groupeNumero,
        type: stableScope.groupeType as any,
      },
    });
    if (!groupe) return null;

    return {
      filiere_id: baseScope.filiere_id,
      niveau_id: baseScope.niveau_id,
      section_id: section.id_section,
      groupe_id: groupe.id_groupe,
    };
  }

  private async ensureTeachingLinks(
    tx: any,
    profId: number,
    filiereId: number,
  ) {
    const filiere = await tx.filiere.findUnique({
      where: { id_filiere: filiereId },
      select: {
        id_filiere: true,
        departement_id: true,
      },
    });

    if (!filiere) return;

    await tx.profFiliere.createMany({
      data: [{
        prof_id: profId,
        filiere_id: filiere.id_filiere,
      }],
      skipDuplicates: true,
    });

    await tx.profDepartement.createMany({
      data: [{
        prof_id: profId,
        departement_id: filiere.departement_id,
      }],
      skipDuplicates: true,
    });
  }
}
