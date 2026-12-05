import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateFiliereDto } from "./dto/create-filiere.dto";
import { UpdateFiliereDto } from "./dto/update-filiere.dto";
import {
  getDurationForFiliereType,
  isNiveauCompatibleWithFiliereType,
} from "../../common/academic-cycle";
import { autoAssignSections } from "../../common/auto-section-assignment";

@Injectable()
export class FilieresService {
  private readonly logger = new Logger(FilieresService.name);
  private readonly sidiBennourSuptechSanteCodes = new Set([
    "STS-L-LIDSED",
    "STS-L-LIDE-S",
    "STS-L-LGIH",
    "STS-L-LGILH",
    "STS-L-LSG",
    "STE-L-QHSE",
    "STS-L-QHSE",
  ]);
  private readonly continuingPublicFormations = [
    ...this.buildContinuingFormations("SupTech Santé", "suptech-sante", "STS", [
      ["FC-STS-LMM", "Licence en Maintenance Médicale (L2M)", "LICENCE", "https://suptech-sante.ma/LMM"],
      ["FC-STS-LGIH", "Licence en Génie Industriel et Logistique Hospitalière (LGILH)", "LICENCE", "https://suptech-sante.ma/LGILH"],
      ["FC-STS-LIDSED", "Licence en Informatique Décisionnelle et e-Santé (LIDe-S)", "LICENCE", "https://suptech-sante.ma/LIDSED"],
      ["FC-STS-LSG", "Licence en Sciences de Gestion (LSG)", "LICENCE", "https://suptech-sante.ma/LSG"],
      ["FC-STS-LBM", "Licence en Techniques de Laboratoires de Biologie Médicale (LTech-Labo)", "LICENCE", "https://suptech-sante.ma/LBM"],
      ["FC-STS-LIP", "Licence Infirmier Polyvalent (LIP)", "LICENCE", "https://suptech-sante.ma/LIP"],
      ["FC-STS-LIAR", "Licence Infirmier en Anesthésie et Réanimation (LIAR)", "LICENCE", "https://suptech-sante.ma/LIAR"],
      ["FC-STS-LIIBO", "Licence Infirmier en Instrumentalisation de Bloc Opératoire (L2IBO)", "LICENCE", "https://suptech-sante.ma/LIIBO"],
      ["FC-STS-LMMDSS", "Licence en Management et Marketing Digital du Sport et Santé", "LICENCE", "https://suptech-sante.ma/LMMDSS"],
      ["FC-STS-LIFDM", "Licence en Ingénierie et fabrication des dispositifs médicaux", "LICENCE", "https://suptech-sante.ma/LIFDM"],
      ["FC-STS-MDMAR", "Master en dispositifs médicaux et affaires réglementaires", "MASTER", "https://suptech-sante.ma/MDMAR"],
      ["FC-STS-MMGB", "Master en Maintenance et Génie biomédical", "MASTER", "https://suptech-sante.ma/MMGB"],
      ["FC-STS-MEMT", "Master en entreprenariat et Management Technologique", "MASTER", "https://suptech-sante.ma/MEMT"],
    ]),
    ...this.buildContinuingFormations("SupTech Environnement", "suptech-environnement", "STE", [
      ["FC-STE-L-GASTEA", "Génie de l'Assainissement et des Systèmes de Traitement des Eaux", "LICENCE", "https://www.suptech-environnement.ma/GASTE_FC"],
      ["FC-STE-L-QHSE", "Qualité, Hygiène, Sécurité et Environnement", "LICENCE", "https://www.suptech-environnement.ma/QHSE_FC"],
      ["FC-STE-L-TER", "Technologies des Energies Renouvelables", "LICENCE", "https://www.suptech-environnement.ma/TER_FC"],
      ["FC-STE-L-GILVH", "Gestion Intégrée du Littoral et Valorisation Halieutique", "LICENCE", "https://www.suptech-environnement.ma/GILVH_FC"],
      ["FC-STE-L-MSP-PI", "Licence en Métiers Subaquatiques et Plongée Sous-Marine Plongeur Inspecteur", "LICENCE", "https://www.suptech-environnement.ma/MSPMS_O1_FC"],
      ["FC-STE-L-MSP-TPO", "Licence en Métiers Subaquatiques et Plongée Sous-Marine Option 2 : Travaux Publics, Ouvrages", "LICENCE", "https://www.suptech-environnement.ma/MSPMS_O2_FC"],
      ["FC-STE-M-GEAAH", "Master en Génie de l'Eau, de l’Assainissement et des Aménagements Hydroagricoles", "MASTER", "https://www.suptech-environnement.ma/GEAAH_FC"],
    ]),
  ];

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateFiliereDto) {
    const departement = await this.prisma.departement.findUnique({
      where: { id_departement: dto.departement_id },
    });

    if (!departement) {
      throw new BadRequestException(
        `Département #${dto.departement_id} introuvable`,
      );
    }

    this.logger.log(
      `Création filière "${dto.code}" pour département #${dto.departement_id}`,
    );
    return this.prisma.filiere.create({
      data: {
        ...dto,
        duree_annees: getDurationForFiliereType(dto.type),
      },
    });
  }

  async findAll(page: number, limit: number, ecoleId?: number) {
    const skip = (page - 1) * limit;

    const whereClause = ecoleId
      ? {
          departement: {
            ecole_id: ecoleId,
          },
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.filiere.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: { id_filiere: "asc" },
        include: {
          accreditations: {
            where: { est_active: true },
            orderBy: [{ annee_accreditation: "desc" }, { id_accreditation: "asc" }],
          },
          departement: {
            select: {
              id_departement: true,
              nom: true,
              code: true,
              ecole: {
                select: { id_ecole: true, nom: true },
              },
            },
          },
          _count: {
            select: { sections: true, inscriptions: true },
          },
        },
      }),
      this.prisma.filiere.count({ where: whereClause }),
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

  async findCapacities(ecoleId?: number) {
    const whereClause = ecoleId
      ? {
          departement: {
            ecole_id: ecoleId,
          },
        }
      : {};

    const activeYear = await this.prisma.anneeUniversitaire.findFirst({
      where: { est_active: true },
      select: { id_annee: true, libelle: true },
      orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
    });

    if (activeYear) {
      const scopedFilieres = await this.prisma.filiere.findMany({
        where: whereClause,
        select: { id_filiere: true },
      });
      await this.ensureCapacityConfigurationForYear(
        scopedFilieres.map((filiere) => filiere.id_filiere),
        activeYear.id_annee,
      );
      await this.autoAssignCapacitySections(activeYear.id_annee, ecoleId);
    }

    const filieres = await this.prisma.filiere.findMany({
      where: whereClause,
      orderBy: { nom: "asc" },
      include: {
        accreditations: {
          orderBy: [{ annee_accreditation: "desc" }, { id_accreditation: "asc" }],
        },
        departement: {
          select: {
            id_departement: true,
            nom: true,
            code: true,
            ecole: {
              select: { id_ecole: true, nom: true },
            },
          },
        },
        sections: {
          where: activeYear ? { annee_id: activeYear.id_annee } : {},
          orderBy: [{ niveau_id: "asc" }, { numero: "asc" }],
          include: {
            niveau: {
              select: { id_niveau: true, code: true, nom: true },
            },
            annee: {
              select: { id_annee: true, libelle: true },
            },
            groupes: {
              select: {
                id_groupe: true,
                _count: {
                  select: { inscriptions: true },
                },
              },
            },
          },
        },
        _count: {
          select: { inscriptions: true },
        },
      },
    });

    const [levels, levelCapacities, enrollmentCounts, sectionEnrollmentCounts] = await Promise.all([
      this.prisma.niveauEtude.findMany({
        orderBy: { id_niveau: "asc" },
        select: { id_niveau: true, code: true, nom: true },
      }),
      this.findLevelCapacityRows(
        filieres.map((filiere) => filiere.id_filiere),
        activeYear?.id_annee,
      ),
      this.findEnrollmentCountRows(
        filieres.map((filiere) => filiere.id_filiere),
        activeYear?.id_annee,
      ),
      this.findSectionEnrollmentCountRows(
        filieres.map((filiere) => filiere.id_filiere),
        activeYear?.id_annee,
      ),
    ]);

    const levelCapacityMap = new Map(
      levelCapacities.map((row) => [`${row.filiere_id}:${row.niveau_id}`, row.capacite_max]),
    );
    const enrollmentCountMap = new Map(
      enrollmentCounts.map((row) => [`${row.filiere_id}:${row.niveau_id}`, row.inscrits]),
    );
    const sectionEnrollmentCountMap = new Map(
      sectionEnrollmentCounts.map((row) => [row.id_section, row.inscrits]),
    );

    return {
      activeYear,
      data: filieres.map((filiere) => {
        const sections = filiere.sections.map((section) => {
          const enrolledCount = sectionEnrollmentCountMap.get(section.id_section) || 0;

          return {
            id_section: section.id_section,
            numero: section.numero,
            capacite_max: section.capacite_max,
            niveau: section.niveau,
            annee: section.annee,
            inscrits: enrolledCount,
            places_restantes: section.capacite_max !== null ? Math.max(section.capacite_max - enrolledCount, 0) : null,
          };
        });
        const allowedLevels = levels.filter((level) => this.isLevelAllowedForFiliere(filiere.type, level));
        const niveauRows = allowedLevels.map((level) => {
          const levelSections = sections.filter((section) => section.niveau?.id_niveau === level.id_niveau);
          const capacity = levelCapacityMap.get(`${filiere.id_filiere}:${level.id_niveau}`) || null;
          const sectionsCapacity = levelSections.reduce((sum, section) => sum + (section.capacite_max || 0), 0);
          const enrolled = enrollmentCountMap.get(`${filiere.id_filiere}:${level.id_niveau}`) || 0;

          return {
            niveau: level,
            capacite_max: capacity,
            capacite_sections: sectionsCapacity,
            inscrits: enrolled,
            places_restantes: capacity !== null ? Math.max(capacity - enrolled, 0) : null,
            repartition_complete: capacity !== null && capacity === sectionsCapacity,
            sections: levelSections,
          };
        });
        const levelCapacityTotal = niveauRows.reduce((sum, niveau) => sum + (niveau.capacite_max || 0), 0);
        const sectionsCapacityTotal = niveauRows.reduce((sum, niveau) => sum + niveau.capacite_sections, 0);
        const hasConfiguredLevels = niveauRows.some((niveau) => niveau.capacite_max !== null);
        const totalCapacity = hasConfiguredLevels ? levelCapacityTotal : null;
        const totalStudents = niveauRows.reduce((sum, niveau) => sum + niveau.inscrits, 0);

        return {
          id_filiere: filiere.id_filiere,
          nom: filiere.nom,
          code: filiere.code,
          code_ministere: filiere.code_ministere || null,
          diplome_ministere: filiere.diplome_ministere || null,
          annee_accreditation: filiere.annee_accreditation || null,
          accreditations: filiere.accreditations || [],
          type: filiere.type,
          duree_annees: filiere.duree_annees,
          capacite_max: totalCapacity,
          capacite_niveaux: levelCapacityTotal,
          capacite_sections: sectionsCapacityTotal,
          departement: filiere.departement,
          admis: totalStudents,
          inscrits: totalStudents,
          places_restantes: totalCapacity ? Math.max(totalCapacity - totalStudents, 0) : null,
          taux_remplissage: totalCapacity ? Math.min(100, Math.round((totalStudents / totalCapacity) * 100)) : null,
          niveaux: niveauRows,
          sections,
        };
      }),
    };
  }

  async findPublicFormations(filters: { ecoleId?: number; ecoleSlug?: string } = {}) {
    const rows = await this.loadPublicFiliereRows(filters.ecoleId);
    const mapped = [
      ...rows.map((filiere: any) => this.mapPublicFormation(filiere)),
      ...this.continuingPublicFormations,
    ];
    const filtered = filters.ecoleSlug
      ? mapped.filter((filiere) => filiere.school.some((school: any) => school.slug === filters.ecoleSlug))
      : mapped;

    return {
      data: filtered,
      meta: {
        total: filtered.length,
      },
    };
  }

  async findPublicFormationByCode(code: string) {
    const continuingFormation = this.continuingPublicFormations.find(
      (formation) => formation.code.toLowerCase() === code.toLowerCase(),
    );
    if (continuingFormation) return continuingFormation;

    const rows = await this.loadPublicFiliereRows(undefined, code);
    const filiere = rows[0];

    if (!filiere) {
      throw new NotFoundException(`Formation "${code}" introuvable`);
    }

    return this.mapPublicFormation(filiere);
  }

  private async loadPublicFiliereRows(ecoleId?: number, code?: string) {
    const activeYear = await this.prisma.anneeUniversitaire.findFirst({
      where: { est_active: true },
      select: { id_annee: true },
      orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
    });

    const whereClause: any = { est_suspendue: false };
    if (code) whereClause.code = code;
    if (ecoleId) {
      whereClause.departement = {
        ecole_id: ecoleId,
      };
    }

    return this.prisma.filiere.findMany({
      where: whereClause,
      orderBy: { nom: "asc" },
      include: {
        accreditations: {
          orderBy: [{ annee_accreditation: "desc" }, { id_accreditation: "asc" }],
        },
        departement: {
          include: {
            campus: {
              include: {
                campus: true,
              },
            },
            ecole: {
              include: {
                campus: {
                  include: {
                    campus: true,
                  },
                },
              },
            },
          },
        },
        plans: {
          where: activeYear ? { annee_id: activeYear.id_annee } : undefined,
          include: {
            module: true,
          },
        },
      },
    });
  }

  private mapPublicFormation(filiere: any) {
    const ecole = filiere.departement?.ecole;
    const schoolSlug = ecole ? this.slugifyEcoleName(ecole.nom) : "";
    const filiereCode = String(filiere.code || "").toUpperCase();
    const campusLinks = filiere.departement?.campus?.length
      ? filiere.departement.campus
      : ecole?.campus || [];
    const schools = ecole
      ? campusLinks
          .map((link: any) => link?.campus)
          .filter(Boolean)
          .filter((campus: any) => {
            const campusName = (campus.ville || campus.nom || "").toLowerCase();
            if (campusName === "essaouira") return schoolSlug === "suptech-sante" || schoolSlug === "suptech-environnement";
            if (campusName === "sidi bennour") {
              return schoolSlug === "suptech-sante" && this.sidiBennourSuptechSanteCodes.has(filiereCode);
            }
            return true;
          })
          .sort((a: any, b: any) => (a.id_campus || 0) - (b.id_campus || 0))
          .map((campus: any) => ({
            id: ecole.id_ecole,
            nom: ecole.nom,
            slug: schoolSlug,
            campusId: campus.id_campus,
            campus: campus.ville || campus.nom || "Campus",
          }))
      : [];
    this.addSidiBennourSuptechSanteSchool(schools, filiereCode, ecole?.id_ecole);
    const programmeMap = new Map<string, Array<{ code: string; nom: string }>>();

    [...(filiere.plans || [])]
      .sort((a: any, b: any) => this.semestreOrder(a.semestre) - this.semestreOrder(b.semestre))
      .forEach((plan: any) => {
        const semestre = plan.semestre || "S1";
        const modules = programmeMap.get(semestre) || [];
        modules.push({
          code: plan.module?.code || "",
          nom: plan.module?.nom || "",
        });
        programmeMap.set(semestre, modules);
      });

    return {
      id: filiere.id_filiere,
      source: "erp",
      nom: filiere.nom,
      code: filiere.code,
      code_ministere: filiere.code_ministere || null,
      diplome_ministere: filiere.diplome_ministere || null,
      annee_accreditation: filiere.annee_accreditation || null,
      accreditations: filiere.accreditations || [],
      type: this.mapPublicFiliereType(filiere.type),
      modalite: "initiale",
      duree: filiere.duree_annees,
      capacite: filiere.capacite_max,
      departement: filiere.departement?.nom || "",
      description: ecole
        ? `Découvrez la formation ${filiere.nom} proposée par ${ecole.nom}.`
        : `Découvrez la formation ${filiere.nom}.`,
      school: schools,
      programme: Array.from(programmeMap.entries()).map(([semestre, modules]) => ({
        nom: this.formatSemestreName(semestre),
        modules,
      })),
    };
  }

  private mapPublicFiliereType(type: string) {
    return type === "PREPA" ? "CLASSE_PREPA" : type;
  }

  private buildContinuingFormations(
    schoolName: string,
    schoolSlug: string,
    schoolPrefix: string,
    rows: Array<[string, string, string, string]>,
  ) {
    return rows.map(([code, nom, type, externalUrl], index) => ({
      id: `${schoolPrefix}-FC-${index + 1}`,
      source: "external",
      nom,
      code,
      type,
      modalite: "continue",
      duree: type === "MASTER" ? 2 : 1,
      capacite: null,
      departement: "Formation Continue",
      description: `${nom} est une formation continue proposée par ${schoolName} sur le campus Mohammedia.`,
      externalUrl,
      school: [{
        id: schoolPrefix,
        nom: schoolName,
        slug: schoolSlug,
        campusId: 1,
        campus: "Mohammedia",
      }],
      prerequis: [{
        item: type === "MASTER"
          ? "Bac +3 ou diplôme équivalent reconnu."
          : "Bac +2 ou diplôme équivalent reconnu.",
      }],
      debouches: [],
      frais: null,
      programme: [],
    }));
  }

  private addSidiBennourSuptechSanteSchool(schools: any[], filiereCode: string, fallbackSchoolId?: number) {
    if (!this.sidiBennourSuptechSanteCodes.has(filiereCode)) return;

    const exists = schools.some((school) => (
      school?.slug === "suptech-sante" && school?.campus === "Sidi Bennour"
    ));
    if (exists) return;

    schools.push({
      id: fallbackSchoolId || 0,
      nom: "SupTech Santé",
      slug: "suptech-sante",
      campusId: 9003,
      campus: "Sidi Bennour",
    });
  }

  private semestreOrder(semestre: string) {
    const number = Number(semestre.replace(/\D/g, ""));
    return Number.isFinite(number) ? number : 0;
  }

  private formatSemestreName(semestre: string) {
    const number = Number(semestre.replace(/\D/g, ""));
    return Number.isFinite(number) && number > 0 ? `Semestre ${number}` : semestre;
  }

  private slugifyEcoleName(name: string) {
    const normalized = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

    if (normalized.includes("sante")) return "suptech-sante";
    if (normalized.includes("informatique") || normalized.includes("info")) return "suptech-info";
    if (normalized.includes("environnement")) return "suptech-environnement";

    return normalized
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async updateNiveauCapacity(filiereId: number, niveauId: number, anneeId: number, capacity: number) {
    const [filiere, niveau] = await Promise.all([
      this.prisma.filiere.findUnique({ where: { id_filiere: filiereId } }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: niveauId } }),
    ]);

    if (!filiere) throw new NotFoundException(`Filiere #${filiereId} introuvable`);
    if (!niveau) throw new NotFoundException(`Niveau #${niveauId} introuvable`);

    if (!this.isLevelAllowedForFiliere(filiere.type, niveau)) {
      throw new BadRequestException(`Le niveau ${niveau.code} n'est pas compatible avec le cycle ${filiere.type}.`);
    }

    const sectionTotal = await this.prisma.section.aggregate({
      where: { filiere_id: filiereId, annee_id: anneeId, niveau_id: niveauId },
      _sum: { capacite_max: true },
    });
    const allocated = sectionTotal._sum.capacite_max || 0;
    if (capacity < allocated) {
      throw new BadRequestException(
        `La capacite du niveau (${capacity}) ne peut pas etre inferieure au total des sections existantes (${allocated}).`,
      );
    }

    const currentEnrollments = await this.findEnrollmentCountRows([filiereId], anneeId);
    const enrolled = currentEnrollments.find(
      (row) => Number(row.filiere_id) === filiereId && Number(row.niveau_id) === niveauId,
    )?.inscrits || 0;

    if (capacity < enrolled) {
      throw new BadRequestException(
        `La capacite du niveau (${capacity}) ne peut pas etre inferieure aux places deja reservees (${enrolled}).`,
      );
    }

    await this.prisma.$executeRaw`
      INSERT INTO "FiliereNiveauCapacite" (filiere_id, annee_id, niveau_id, capacite_max)
      VALUES (${filiereId}, ${anneeId}, ${niveauId}, ${capacity})
      ON CONFLICT (filiere_id, annee_id, niveau_id)
      DO UPDATE SET capacite_max = EXCLUDED.capacite_max
    `;

    return { filiere_id: filiereId, annee_id: anneeId, niveau_id: niveauId, capacite_max: capacity };
  }

  private async ensureCapacityConfigurationForYear(filiereIds: number[], anneeId: number) {
    for (const filiereId of filiereIds) {
      const [capacityCount, sectionCount] = await Promise.all([
        this.prisma.filiereNiveauCapacite.count({
          where: {
            filiere_id: filiereId,
            annee_id: anneeId,
          },
        }),
        this.prisma.section.count({
          where: {
            filiere_id: filiereId,
            annee_id: anneeId,
          },
        }),
      ]);
      const affectationCount = await this.countFiliereAffectations(filiereId, anneeId);

      if (capacityCount > 0 && sectionCount > 0 && affectationCount > 0) continue;

      const sourceYearId = await this.findLatestAcademicSetupYear(filiereId, anneeId);
      if (!sourceYearId) continue;

      if (capacityCount === 0) {
        await this.copyLevelCapacitiesToYear(filiereId, sourceYearId, anneeId);
      }
      const maps = sectionCount === 0
        ? await this.copySectionsAndGroupsToYear(filiereId, sourceYearId, anneeId)
        : await this.mapSectionsAndGroupsBetweenYears(filiereId, sourceYearId, anneeId);
      if (sectionCount === 0) {
        await this.autoAssignCapacitySections(anneeId);
      }
      if (affectationCount === 0) {
        await this.copyAffectationsToYear(filiereId, sourceYearId, anneeId, maps);
      }
    }
  }

  private async countFiliereAffectations(filiereId: number, anneeId: number) {
    return this.prisma.affectationEnseignant.count({
      where: {
        annee_id: anneeId,
        OR: [
          { filiere_id: filiereId },
          {
            element: {
              module: {
                plans: {
                  some: {
                    annee_id: anneeId,
                    filiere_id: filiereId,
                  },
                },
              },
            },
          },
        ],
      },
    });
  }

  private async findLatestAcademicSetupYear(filiereId: number, targetAnneeId: number) {
    const [targetYear, capacityYears, sectionYears] = await Promise.all([
      this.prisma.anneeUniversitaire.findUnique({
        where: { id_annee: targetAnneeId },
        select: { date_debut: true },
      }),
      this.prisma.filiereNiveauCapacite.findMany({
        where: {
          filiere_id: filiereId,
          annee_id: { not: targetAnneeId },
        },
        select: {
          annee_id: true,
          annee: {
            select: { date_debut: true },
          },
        },
      }),
      this.prisma.section.findMany({
        where: {
          filiere_id: filiereId,
          annee_id: { not: targetAnneeId },
        },
        select: {
          annee_id: true,
          annee: {
            select: { date_debut: true },
          },
        },
      }),
    ]);

    const years = new Map<number, { annee_id: number; date_debut: Date | null }>();
    [...capacityYears, ...sectionYears].forEach((row: any) => {
      years.set(Number(row.annee_id), {
        annee_id: Number(row.annee_id),
        date_debut: row.annee?.date_debut || null,
      });
    });
    const rows = Array.from(years.values());
    if (!rows.length) return null;

    const eligibleRows = targetYear?.date_debut
      ? rows.filter((row) => !row.date_debut || row.date_debut.getTime() <= targetYear.date_debut.getTime())
      : rows;
    const candidates = eligibleRows.length ? eligibleRows : rows;

    candidates.sort((a, b) => {
      const dateA = a.date_debut?.getTime?.() || 0;
      const dateB = b.date_debut?.getTime?.() || 0;
      if (dateA !== dateB) return dateB - dateA;
      return b.annee_id - a.annee_id;
    });

    return candidates[0].annee_id;
  }

  private async copyLevelCapacitiesToYear(filiereId: number, sourceYearId: number, targetYearId: number) {
    const capacities = await this.prisma.filiereNiveauCapacite.findMany({
      where: {
        filiere_id: filiereId,
        annee_id: sourceYearId,
      },
      select: {
        filiere_id: true,
        niveau_id: true,
        capacite_max: true,
      },
    });
    if (!capacities.length) return;

    await this.prisma.filiereNiveauCapacite.createMany({
      data: capacities.map((capacity: any) => ({
        filiere_id: capacity.filiere_id,
        annee_id: targetYearId,
        niveau_id: capacity.niveau_id,
        capacite_max: capacity.capacite_max,
      })),
      skipDuplicates: true,
    });
  }

  private async copySectionsAndGroupsToYear(filiereId: number, sourceYearId: number, targetYearId: number) {
    const sections = await this.prisma.section.findMany({
      where: {
        filiere_id: filiereId,
        annee_id: sourceYearId,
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
    if (!sections.length) return { sectionMap, groupMap };

    for (const section of sections) {
      const targetSection = await this.prisma.section.upsert({
        where: {
          filiere_id_annee_id_niveau_id_numero: {
            filiere_id: section.filiere_id,
            annee_id: targetYearId,
            niveau_id: section.niveau_id,
            numero: section.numero,
          },
        },
        create: {
          filiere_id: section.filiere_id,
          annee_id: targetYearId,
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
        const targetGroup = await this.prisma.groupe.upsert({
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

  private async mapSectionsAndGroupsBetweenYears(filiereId: number, sourceYearId: number, targetYearId: number) {
    const [sourceSections, targetSections] = await Promise.all([
      this.prisma.section.findMany({
        where: {
          filiere_id: filiereId,
          annee_id: sourceYearId,
        },
        include: {
          groupes: true,
        },
      }),
      this.prisma.section.findMany({
        where: {
          filiere_id: filiereId,
          annee_id: targetYearId,
        },
        include: {
          groupes: true,
        },
      }),
    ]);
    const targetSectionByKey = new Map(
      targetSections.map((section: any) => [`${section.niveau_id}:${section.numero}`, section]),
    );
    const sectionMap = new Map<number, number>();
    const groupMap = new Map<number, number>();

    for (const sourceSection of sourceSections) {
      const targetSection = targetSectionByKey.get(`${sourceSection.niveau_id}:${sourceSection.numero}`);
      if (!targetSection) continue;
      sectionMap.set(sourceSection.id_section, targetSection.id_section);

      const targetGroupByKey = new Map(
        (targetSection.groupes || []).map((groupe: any) => [`${groupe.numero}:${groupe.type}`, groupe]),
      );
      for (const sourceGroup of sourceSection.groupes || []) {
        const targetGroup = targetGroupByKey.get(`${sourceGroup.numero}:${sourceGroup.type}`) as any;
        if (targetGroup) {
          groupMap.set(sourceGroup.id_groupe, targetGroup.id_groupe);
        }
      }
    }

    return { sectionMap, groupMap };
  }

  private async copyAffectationsToYear(
    filiereId: number,
    sourceYearId: number,
    targetYearId: number,
    maps: { sectionMap: Map<number, number>; groupMap: Map<number, number> },
  ) {
    const affectations = await this.prisma.affectationEnseignant.findMany({
      where: {
        annee_id: sourceYearId,
        OR: [
          { filiere_id: filiereId },
          {
            element: {
              module: {
                plans: {
                  some: {
                    annee_id: sourceYearId,
                    filiere_id: filiereId,
                  },
                },
              },
            },
          },
        ],
      },
      include: {
        groupe: true,
      },
      orderBy: { id_affectation: "asc" },
    });
    if (!affectations.length) return;

    for (const affectation of affectations) {
      const sourceSectionId = affectation.section_id || affectation.groupe?.section_id || null;
      const targetSectionId = sourceSectionId ? maps.sectionMap.get(Number(sourceSectionId)) || null : null;
      const targetGroupId = affectation.groupe_id ? maps.groupMap.get(Number(affectation.groupe_id)) || null : null;
      const data = {
        prof_id: affectation.prof_id,
        element_id: affectation.element_id,
        annee_id: targetYearId,
        filiere_id: affectation.filiere_id,
        niveau_id: affectation.niveau_id,
        section_id: targetSectionId,
        groupe_id: targetGroupId,
        type_seance: affectation.type_seance,
        volume_horaire: affectation.volume_horaire,
        est_validee: affectation.est_validee,
      };

      const existing = await this.prisma.affectationEnseignant.findFirst({
        where: {
          prof_id: data.prof_id,
          element_id: data.element_id,
          annee_id: data.annee_id,
          filiere_id: data.filiere_id,
          niveau_id: data.niveau_id,
          section_id: data.section_id,
          groupe_id: data.groupe_id,
          type_seance: data.type_seance,
        },
      });
      if (existing) continue;

      await this.prisma.affectationEnseignant.create({ data });
    }
  }

  private async findLevelCapacityRows(filiereIds: number[], anneeId?: number) {
    if (!filiereIds.length || !anneeId) return [];
    const ids = filiereIds.join(",");
    return this.prisma.$queryRawUnsafe<Array<{ filiere_id: number; annee_id: number; niveau_id: number; capacite_max: number }>>(
      `SELECT filiere_id, annee_id, niveau_id, capacite_max
       FROM "FiliereNiveauCapacite"
       WHERE annee_id = $1 AND filiere_id IN (${ids})`,
      anneeId,
    );
  }

  private async autoAssignCapacitySections(anneeId: number, ecoleId?: number) {
    const scopes = await this.prisma.section.findMany({
      where: {
        annee_id: anneeId,
        ...(ecoleId ? { filiere: { departement: { ecole_id: ecoleId } } } : {}),
      },
      distinct: ["filiere_id", "annee_id", "niveau_id"],
      select: {
        filiere_id: true,
        annee_id: true,
        niveau_id: true,
      },
    });

    for (const scope of scopes) {
      await this.prisma.$transaction(async (tx) => {
        await autoAssignSections(tx, {
          filiereId: scope.filiere_id,
          anneeId: scope.annee_id,
          niveauId: scope.niveau_id,
        });
      });
    }
  }

  private async findEnrollmentCountRows(filiereIds: number[], anneeId?: number) {
    if (!filiereIds.length || !anneeId) return [];
    const ids = filiereIds.join(",");
    return this.prisma.$queryRawUnsafe<Array<{ filiere_id: number; niveau_id: number; inscrits: number }>>(
      `SELECT ia.filiere_id, ia.niveau_id, COUNT(*)::int AS inscrits
       FROM "InscriptionAnnuelle" ia
       WHERE ia.status NOT IN ('ABANDONNEE', 'SUSPENDUE', 'REFUSEE')
         AND ia.annee_id = $1
         AND ia.filiere_id IN (${ids})
       GROUP BY ia.filiere_id, ia.niveau_id`,
      anneeId,
    );
  }

  private async findSectionEnrollmentCountRows(filiereIds: number[], anneeId?: number) {
    if (!filiereIds.length || !anneeId) return [];
    const ids = filiereIds.join(",");
    return this.prisma.$queryRawUnsafe<Array<{ id_section: number; inscrits: number }>>(
      `SELECT s.id_section, COUNT(*)::int AS inscrits
       FROM "InscriptionAnnuelle" ia
       INNER JOIN "Groupe" g ON g.id_groupe = ia.groupe_id
       INNER JOIN "Section" s ON s.id_section = g.section_id
       WHERE ia.status NOT IN ('ABANDONNEE', 'SUSPENDUE', 'REFUSEE')
         AND ia.annee_id = $1
         AND s.annee_id = $1
         AND ia.filiere_id IN (${ids})
       GROUP BY s.id_section`,
      anneeId,
    );
  }

  private isLevelAllowedForFiliere(type: string, niveau: { code?: string | null; nom?: string | null }) {
    return isNiveauCompatibleWithFiliereType(type, niveau);
  }

  async findOne(id: number) {
    const filiere = await this.prisma.filiere.findUnique({
      where: { id_filiere: id },
      include: {
        accreditations: {
          orderBy: [{ annee_accreditation: "desc" }, { id_accreditation: "asc" }],
        },
        departement: { include: { ecole: true } },
        plans: true,
        sections: true,
      },
    });

    if (!filiere) {
      throw new NotFoundException(`Filière #${id} introuvable`);
    }

    return filiere;
  }

  async update(id: number, dto: UpdateFiliereDto) {
    await this.findOne(id);

    if (dto.departement_id) {
      const departement = await this.prisma.departement.findUnique({
        where: { id_departement: dto.departement_id },
      });
      if (!departement) {
        throw new BadRequestException(
          `Département #${dto.departement_id} introuvable`,
        );
      }
    }

    if (dto.capacite_max !== undefined && dto.capacite_max !== null) {
      const capacity = Number(dto.capacite_max);
      if (!Number.isInteger(capacity) || capacity < 1) {
        throw new BadRequestException("La capacite maximale de la filiere doit etre positive.");
      }

      const activeYear = await this.prisma.anneeUniversitaire.findFirst({
        where: { est_active: true },
        select: { id_annee: true },
        orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
      });

      if (activeYear) {
        const [levelCapacities, enrolled] = await Promise.all([
          this.prisma.filiereNiveauCapacite.aggregate({
            where: { filiere_id: id, annee_id: activeYear.id_annee },
            _sum: { capacite_max: true },
          }),
          this.prisma.inscriptionAnnuelle.count({
            where: {
              filiere_id: id,
              annee_id: activeYear.id_annee,
              status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
            },
          }),
        ]);

        const levelCapacityTotal = levelCapacities._sum.capacite_max || 0;
        if (capacity < levelCapacityTotal) {
          throw new BadRequestException(
            `La capacite de la filiere (${capacity}) ne peut pas etre inferieure a la somme des capacites de niveaux (${levelCapacityTotal}).`,
          );
        }

        if (capacity < enrolled) {
          throw new BadRequestException(
            `La capacite de la filiere (${capacity}) ne peut pas etre inferieure aux places deja reservees (${enrolled}).`,
          );
        }
      }
    }

    this.logger.log(`Mise à jour filière #${id}`);
    return this.prisma.filiere.update({
      where: { id_filiere: id },
      data: {
        ...dto,
        ...(dto.type ? { duree_annees: getDurationForFiliereType(dto.type) } : {}),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression filière #${id}`);
    return this.prisma.filiere.delete({
      where: { id_filiere: id },
    });
  }
}
