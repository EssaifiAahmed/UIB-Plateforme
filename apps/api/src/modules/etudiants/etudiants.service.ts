import {
  Injectable,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateEtudiantDto } from "./dto/create-etudiant.dto";
import { UpdateEtudiantDto } from "./dto/update-etudiant.dto";
import { UpdateOwnStudentProfileDto } from "./dto/student-profile-settings.dto";
import { autoAssignSections } from "../../common/auto-section-assignment";
import * as bcrypt from "bcryptjs";

@Injectable()
export class EtudiantsService {
  private readonly logger = new Logger(EtudiantsService.name);

  constructor(private prisma: PrismaService) {}

  private readonly studentProfileSettingEntity = "StudentProfileEditingSetting";

  async getStudentProfileEditingSetting() {
    const latest = await this.prisma.auditLog.findFirst({
      where: { entite: this.studentProfileSettingEntity, action: "UPSERT" },
      orderBy: [{ date_action: "desc" }, { id_audit: "desc" }],
    });
    if (!latest?.nouvelle_valeur) return { enabled: false, updatedAt: null };
    try {
      const payload = JSON.parse(latest.nouvelle_valeur);
      return { enabled: payload.enabled === true, updatedAt: latest.date_action };
    } catch {
      return { enabled: false, updatedAt: latest.date_action };
    }
  }

  async updateStudentProfileEditingSetting(enabled: boolean, compteId?: number | null) {
    const previous = await this.getStudentProfileEditingSetting();
    const saved = await this.prisma.auditLog.create({
      data: {
        compte_id: compteId || null,
        action: "UPSERT",
        entite: this.studentProfileSettingEntity,
        ancienne_valeur: JSON.stringify({ enabled: previous.enabled }),
        nouvelle_valeur: JSON.stringify({ enabled: enabled === true }),
      },
    });
    return { enabled: enabled === true, updatedAt: saved.date_action };
  }

  async updateOwnProfile(personneId: number, email: string | undefined, dto: UpdateOwnStudentProfileDto) {
    const setting = await this.getStudentProfileEditingSetting();
    if (!setting.enabled) {
      throw new ForbiddenException("La modification du profil étudiant est actuellement désactivée par le Super Admin.");
    }

    const normalizedEmail = email?.trim().toLowerCase();
    const student = await this.prisma.etudiant.findFirst({
      where: {
        OR: [
          { personne_id: Number(personneId) },
          ...(normalizedEmail
            ? [
                { personne: { email_academique: normalizedEmail } },
                { personne: { email_personnel: normalizedEmail } },
              ]
            : []),
        ],
      },
      select: { id_etudiant: true, personne_id: true },
    });
    if (!student) throw new NotFoundException("Profil étudiant introuvable.");

    await this.prisma.personne.update({
      where: { id_personne: student.personne_id },
      data: {
        ...(dto.email_personnel !== undefined && { email_personnel: dto.email_personnel.trim() || null }),
        ...(dto.date_naissance !== undefined && { date_naissance: dto.date_naissance ? new Date(dto.date_naissance) : null }),
        ...(dto.nationalite !== undefined && { nationalite: dto.nationalite.trim() || null }),
        ...(dto.sexe !== undefined && { sexe: dto.sexe.trim() || null }),
        ...(dto.telephone !== undefined && { telephone: dto.telephone.trim() || null }),
        ...(dto.adresse !== undefined && { adresse: dto.adresse.trim() || null }),
        ...(dto.photo_url !== undefined && { photo_url: dto.photo_url.trim() || null }),
      },
    });

    return this.findOne(student.id_etudiant);
  }

  private getTuitionByFormationType(type?: string | null) {
    switch (type) {
      case "MASTER":
        return 32000;
      case "CYCLE_INGENIEUR":
        return 42000;
      case "LICENCE":
        return 28000;
      case "PREPA":
        return 38000;
      default:
        return 0;
    }
  }

  private computeFinancialAmounts(filiereType?: string | null, scholarshipRate = 0) {
    const tuition = this.getTuitionByFormationType(filiereType);
    const montantTotal = tuition ? tuition + 3550 : 38550;
    const safeRate = Math.max(0, Math.min(100, Number(scholarshipRate) || 0));
    const montantBourse = Math.round((montantTotal * safeRate) / 100);
    const montantNet = Math.max(montantTotal - montantBourse, 0);
    return { montantTotal, montantBourse, montantNet };
  }

  private async resolveManagedCampusFilter(ecoleId?: number, campusId?: number) {
    if (!campusId || !ecoleId) {
      return campusId;
    }

    const scope = await this.prisma.ecole.findUnique({
      where: { id_ecole: ecoleId },
      select: {
        nom: true,
        campus: {
          select: {
            campus_id: true,
            campus: {
              select: { ville: true },
            },
          },
        },
      },
    });

    if (!scope) {
      return campusId;
    }

    const isEnvironmentSchool = scope.nom.toLowerCase().includes("environnement");
    const selectedCampus = scope.campus.find((item) => item.campus_id === campusId);
    const isMohammediaAdminCampus = selectedCampus?.campus.ville.toLowerCase().includes("mohammedia");

    if (!isEnvironmentSchool || !isMohammediaAdminCampus) {
      return campusId;
    }

    const managedCampusIds = scope.campus
      .map((item) => item.campus_id)
      .filter((id): id is number => Number.isInteger(id));

    return managedCampusIds.length > 0 ? { in: managedCampusIds } : campusId;
  }

  /**
   * Creates a full student profile in a single atomic transaction:
   * 1. Validates uniqueness (email, code_apogee, code_massar)
   * 2. Validates that the campus exists
   * 3. Hashes the password
   * 4. Creates Personne → CompteUtilisateur → Etudiant
   */
  async create(dto: CreateEtudiantDto) {
    return this.prisma.$transaction(async (tx) => {
      const emailLower = dto.email.toLowerCase().trim();
      let selectedFiliereType: string | null = null;

      // ── 1. Check for duplicate personal email ─────────────
      const existingPerson = await tx.personne.findFirst({
        where: {
          OR: [
            { email_personnel: { equals: emailLower, mode: "insensitive" } },
            { email_academique: { equals: emailLower, mode: "insensitive" } }
          ]
        },
      });
      if (existingPerson) {
        throw new ConflictException(
          `Une personne avec l'adresse email "${emailLower}" existe déjà`,
        );
      }

      if (dto.cin || dto.passeport) {
        const existingIdentity = await tx.personne.findFirst({
          where: {
            OR: [
              ...(dto.cin ? [{ cin: dto.cin }] : []),
              ...(dto.passeport ? [{ passeport: dto.passeport }] : []),
            ],
          },
        });

        if (existingIdentity) {
          throw new ConflictException(
            "Une personne avec ce document d'identification existe déjà",
          );
        }
      }

      // ── 1.5. Generate unique academic email ───────────────
      const normalizedPrenom = dto.prenom.trim().toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/[^a-z0-9]/g, ""); // remove special characters
      const normalizedNom = dto.nom.trim().toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove accents
        .replace(/[^a-z0-9]/g, ""); // remove special characters
      const basePrefix = `${normalizedPrenom}.${normalizedNom}`;

      let generatedEmail = `${basePrefix}@uib.ma`;
      let counter = 1;

      while (true) {
        const existsInPersonne = await tx.personne.findUnique({
          where: { email_academique: generatedEmail },
        });
        const existsInCompte = await tx.compteUtilisateur.findUnique({
          where: { email_connexion: generatedEmail },
        });

        if (!existsInPersonne && !existsInCompte) {
          break;
        }

        generatedEmail = `${basePrefix}${counter}@uib.ma`;
        counter++;
      }

      // ── 2. Check for duplicate code_apogee ────────────────
      const existingApogee = await tx.etudiant.findUnique({
        where: { code_apogee: dto.code_apogee },
      });
      if (existingApogee) {
        throw new ConflictException(
          `Un étudiant avec le code Apogée "${dto.code_apogee}" existe déjà`,
        );
      }

      // ── 3. Check for duplicate code_massar (if provided and not 'be') ──
      if (dto.code_massar && dto.code_massar.trim().toLowerCase() !== "be") {
        const existingMassar = await tx.etudiant.findFirst({
          where: { code_massar: dto.code_massar.trim().toUpperCase() },
        });
        if (existingMassar) {
          throw new ConflictException(
            `Un étudiant avec le code Massar "${dto.code_massar}" existe déjà`,
          );
        }
      }

      // ── 4. Validate that the campus exists ────────────────
      const campus = await tx.campus.findUnique({
        where: { id_campus: dto.campus_id },
      });
      if (!campus) {
        throw new BadRequestException(
          `Campus #${dto.campus_id} introuvable`,
        );
      }

      if (dto.filiere_id) {
        const filiere = await tx.filiere.findUnique({
          where: { id_filiere: dto.filiere_id },
          select: { id_filiere: true, type: true },
        });

        if (!filiere) {
          throw new BadRequestException(`Filière #${dto.filiere_id} introuvable`);
        }

        selectedFiliereType = String(filiere.type);

        if (dto.filiere_type && filiere.type !== dto.filiere_type) {
          throw new BadRequestException(
            "La filière sélectionnée ne correspond pas au type de filière choisi.",
          );
        }
      }

      // ── 5. Hash the password ──────────────────────────────
      if (dto.demande_bourse) {
        const taux = Number(dto.taux_bourse);
        if (!Number.isFinite(taux) || taux < 0 || taux > 100) {
          throw new BadRequestException("Le taux de bourse doit être compris entre 0 et 100.");
        }
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(dto.password, salt);

      // ── 6. Create the Personne record ─────────────────────
      const personne = await tx.personne.create({
        data: {
          nom: dto.nom,
          prenom: dto.prenom,
          cin: dto.cin || null,
          passeport: dto.passeport || null,
          date_naissance: dto.date_naissance
            ? new Date(dto.date_naissance)
            : null,
          nationalite: dto.nationalite || null,
          sexe: dto.sexe || null,
          adresse: dto.adresse || null,
          telephone: dto.telephone || null,
          email_personnel: emailLower,
          email_academique: generatedEmail,
        },
      });

      this.logger.log(
        `Personne créée: ${personne.nom} ${personne.prenom} (ID: ${personne.id_personne})`,
      );

      // ── 7. Create the CompteUtilisateur ───────────────────
      await tx.compteUtilisateur.create({
        data: {
          personne_id: personne.id_personne,
          email_connexion: generatedEmail,
          mot_de_passe_hash: hashedPassword,
          role_principal: "ETUDIANT",
          email_verifie: true,
        },
      });

      this.logger.log(`Compte utilisateur créé pour: ${generatedEmail}`);

      // ── 8. Create the Etudiant record ─────────────────────
      const etudiant = await tx.etudiant.create({
        data: {
          personne_id: personne.id_personne,
          campus_id: dto.campus_id,
          code_apogee: dto.code_apogee,
          code_massar: dto.code_massar || null,
          bac_serie: dto.bac_serie || null,
          bac_annee: dto.bac_annee || null,
          bac_mention: dto.bac_mention || null,
          bac_note: dto.bac_note || null,
          dernier_diplome: dto.dernier_diplome || null,
          bac2_diploma_type: dto.dernier_diplome === "bac+2" ? dto.bac2_diploma_type || null : null,
          bac2_field: dto.dernier_diplome === "bac+2" ? dto.bac2_field || null : null,
          bac3_diploma_type: dto.dernier_diplome === "bac+3" ? dto.bac3_diploma_type || null : null,
          bac3_field: dto.dernier_diplome === "bac+3" ? dto.bac3_field || null : null,
          notes_s1: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s1 ?? null : null,
          notes_s2: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s2 ?? null : null,
          notes_s3: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s3 ?? null : null,
          notes_s4: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s4 ?? null : null,
          notes_s5: dto.dernier_diplome === "bac+3" ? dto.notes_s5 ?? null : null,
          notes_s6: dto.dernier_diplome === "bac+3" ? dto.notes_s6 ?? null : null,
        },
      });

      this.logger.log(
        `Étudiant créé: ${dto.code_apogee} (ID: ${etudiant.id_etudiant})`,
      );

      // ── 8.5. Automatic annual enrollment if manual registration parameters exist ──
      if (dto.filiere_id && dto.niveau_id) {
        // Retrieve the currently active academic year
        const activeYear = await tx.anneeUniversitaire.findFirst({
          where: { est_active: true },
          orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
        });

        if (!activeYear) {
          throw new BadRequestException(
            "Aucune année universitaire active n'est configurée pour effectuer l'inscription.",
          );
        }

        const inscription = await tx.inscriptionAnnuelle.create({
          data: {
            etudiant_id: etudiant.id_etudiant,
            annee_id: activeYear.id_annee,
            filiere_id: dto.filiere_id,
            niveau_id: dto.niveau_id,
            status: "ACTIVE",
            date_inscription: new Date(),
          },
        });

        await autoAssignSections(tx, {
          filiereId: dto.filiere_id,
          anneeId: activeYear.id_annee,
          niveauId: dto.niveau_id,
          inscriptionId: inscription.id_inscription,
        });

        if (dto.demande_bourse && dto.decision_bourse === "ATTRIBUEE") {
          const taux = Number(dto.taux_bourse || 0);
          const bourse = await tx.bourse.create({
            data: {
              etudiant_id: etudiant.id_etudiant,
              annee_id: activeYear.id_annee,
              type_selection: "ETUDE_DOSSIER" as any,
              taux,
              decision: "ATTRIBUEE" as any,
            },
          });
          const amounts = this.computeFinancialAmounts(selectedFiliereType || dto.filiere_type, taux);
          await tx.dossierFinancier.upsert({
            where: {
              etudiant_id_annee_id: {
                etudiant_id: etudiant.id_etudiant,
                annee_id: activeYear.id_annee,
              },
            },
            create: {
              etudiant_id: etudiant.id_etudiant,
              annee_id: activeYear.id_annee,
              bourse_id: bourse.id_bourse,
              montant_total: amounts.montantTotal,
              montant_bourse: amounts.montantBourse,
              montant_net: amounts.montantNet,
              statut: "EN_ATTENTE" as any,
            },
            update: {
              bourse_id: bourse.id_bourse,
              montant_total: amounts.montantTotal,
              montant_bourse: amounts.montantBourse,
              montant_net: amounts.montantNet,
              statut: "EN_ATTENTE" as any,
            },
          });
        }

        this.logger.log(
          `Inscription annuelle automatique créée pour l'étudiant ID ${etudiant.id_etudiant} (Filière ID: ${dto.filiere_id}, Niveau ID: ${dto.niveau_id}, Année ID: ${activeYear.id_annee})`,
        );
      }

      // ── 9. Return the full profile (no password) ──────────
      return {
        id_etudiant: etudiant.id_etudiant,
        code_apogee: etudiant.code_apogee,
        code_massar: etudiant.code_massar,
        campus_id: etudiant.campus_id,
        email_academique: generatedEmail,
        email_personnel: emailLower,
        personne: {
          id_personne: personne.id_personne,
          nom: personne.nom,
          prenom: personne.prenom,
          email: generatedEmail,
          email_personnel: personne.email_personnel,
          cin: personne.cin,
          passeport: personne.passeport,
          date_naissance: personne.date_naissance,
          nationalite: personne.nationalite,
          sexe: personne.sexe,
          telephone: personne.telephone,
          adresse: personne.adresse,
        },
      };
    });
  }

  /**
   * List all students with pagination and related data
   */
  async findAll(
    page: number,
    limit: number,
    ecoleId?: number,
    campusId?: number,
    filiereId?: number,
    niveauId?: number,
    anneeId?: number,
    sectionId?: number,
    groupeId?: number,
  ) {
    const skip = (page - 1) * limit;
    const campusFilter = await this.resolveManagedCampusFilter(ecoleId, campusId);
    const hasAcademicScope = Boolean(ecoleId || filiereId || niveauId || sectionId || groupeId || anneeId);
    const useLatestScopedInscription = !anneeId && hasAcademicScope;
    const activeYear = !anneeId
      ? await this.prisma.anneeUniversitaire.findFirst({
          where: { est_active: true },
          orderBy: [{ date_debut: "desc" }, { id_annee: "desc" }],
          select: { id_annee: true },
        })
      : null;
    const effectiveAnneeId = anneeId || (!useLatestScopedInscription && hasAcademicScope ? activeYear?.id_annee : undefined);

    const whereClause: any = {
      ...(campusFilter ? { campus_id: campusFilter } : {}),
    };

    const someClause: any = {};
    if (effectiveAnneeId) {
      someClause.annee_id = effectiveAnneeId;
    }
    if (ecoleId) {
      someClause.filiere = {
        departement: {
          ecole_id: ecoleId,
        },
      };
    }
    if (filiereId) {
      someClause.filiere_id = filiereId;
    }
    if (niveauId && !useLatestScopedInscription) {
      someClause.niveau_id = niveauId;
    }
    const learningGroupScopes: any[] = [];
    if (groupeId) {
      learningGroupScopes.push({
        OR: [
          { groupe_id: groupeId },
          { groupes: { some: { groupe_id: groupeId } } },
        ],
      });
    }
    if (sectionId) {
      learningGroupScopes.push({
        OR: [
          { groupe: { section_id: sectionId } },
          { groupes: { some: { groupe: { section_id: sectionId } } } },
        ],
      });
    }
    if (learningGroupScopes.length) {
      someClause.AND = learningGroupScopes;
    }

    if (Object.keys(someClause).length > 0) {
      whereClause.inscriptions = {
        some: someClause,
      };
    }

    const studentQuery = {
      ...(useLatestScopedInscription ? {} : { skip, take: limit }),
        where: whereClause,
        orderBy: { id_etudiant: "asc" },
        select: {
          id_etudiant: true,
          personne_id: true,
          campus_id: true,
          code_massar: true,
          code_apogee: true,
          bac_serie: true,
          bac_annee: true,
          bac_mention: true,
          bac_note: true,
          dernier_diplome: true,
          annee_reserve: true,
          personne: {
            select: {
              id_personne: true,
              nom: true,
              prenom: true,
              email_academique: true,
              email_personnel: true,
              cin: true,
              telephone: true,
              photo_url: true,
              candidat: {
                select: {
                  dossiers: {
                    orderBy: { date_soumission: "desc" },
                    take: 3,
                    select: {
                      id_dossier: true,
                      statut: true,
                      campus_id: true,
                      ecole_id: true,
                      date_soumission: true,
                      campus: {
                        select: { id_campus: true, nom: true, ville: true },
                      },
                      ecole: {
                        select: { id_ecole: true, nom: true },
                      },
                      voeux: {
                        orderBy: { ordre: "asc" },
                        select: {
                          id_voeu: true,
                          ordre: true,
                          statut: true,
                          filiere_id: true,
                          filiere: {
                            select: {
                              id_filiere: true,
                              nom: true,
                              code: true,
                              type: true,
                              departement: {
                                select: {
                                  ecole_id: true,
                                  ecole: {
                                    select: { id_ecole: true, nom: true },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          campus: {
            select: { id_campus: true, nom: true, ville: true },
          },
          inscriptions: {
            ...(useLatestScopedInscription ? {} : { take: 1 }),
            orderBy: [{ annee_id: "desc" }, { id_inscription: "desc" }],
            ...(Object.keys(someClause).length > 0 ? { where: someClause } : {}),
            include: {
              filiere: { select: { id_filiere: true, nom: true, code: true, type: true } },
              niveau: { select: { id_niveau: true, nom: true, code: true } },
              groupe: {
                select: {
                  id_groupe: true,
                  numero: true,
                  section: {
                    select: {
                      id_section: true,
                      numero: true,
                      capacite_max: true,
                    },
                  },
                },
              },
              groupes: {
                include: {
                  groupe: {
                    include: { section: true },
                  },
                },
              },
            },
          },
        },
    } as any;

    const [rawData, rawTotal] = await Promise.all([
      this.prisma.etudiant.findMany(studentQuery),
      useLatestScopedInscription ? Promise.resolve(0) : this.prisma.etudiant.count({ where: whereClause }),
    ]);

    const scopedData = useLatestScopedInscription
      ? rawData
          .map((etudiant: any) => {
            const latestInscription = etudiant.inscriptions?.[0] || null;
            return { ...etudiant, inscriptions: latestInscription ? [latestInscription] : [] };
          })
          .filter((etudiant: any) => {
            const latestInscription = etudiant.inscriptions?.[0];
            if (!latestInscription) return false;
            if (niveauId && Number(latestInscription.niveau_id) !== Number(niveauId)) return false;
            return true;
          })
      : rawData;
    const data = useLatestScopedInscription ? scopedData.slice(skip, skip + limit) : scopedData;
    const total = useLatestScopedInscription ? scopedData.length : rawTotal;

    const enrichedData = data.map((etudiant: any) => {
      const dossiers = etudiant.personne?.candidat?.dossiers || [];
      const admittedVoeu = dossiers
        .flatMap((dossier: any) =>
          (dossier.voeux || []).map((voeu: any) => ({ voeu, dossier })),
        )
        .find(({ voeu, dossier }: any) => {
          const matchesSchool = !ecoleId || voeu.filiere?.departement?.ecole_id === ecoleId;
          const matchesFiliere = !filiereId || voeu.filiere_id === filiereId;
          return matchesSchool && matchesFiliere && (voeu.statut === "ADMIS" || dossier.statut === "ADMIS");
        });

      return {
        ...etudiant,
        admission_filiere: admittedVoeu?.voeu?.filiere || null,
        admission_dossier: admittedVoeu?.dossier
          ? {
              id_dossier: admittedVoeu.dossier.id_dossier,
              statut: admittedVoeu.dossier.statut,
              campus: admittedVoeu.dossier.campus,
              ecole: admittedVoeu.dossier.ecole,
              date_soumission: admittedVoeu.dossier.date_soumission,
            }
          : null,
      };
    });

    return {
      data: enrichedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get a single student by ID with full profile
   */
  async findByPersonne(personneId: number, email?: string) {
    const normalizedEmail = email?.trim().toLowerCase();
    const etudiant = await this.prisma.etudiant.findFirst({
      where: {
        OR: [
          { personne_id: Number(personneId) },
          ...(normalizedEmail
            ? [
                { personne: { email_academique: normalizedEmail } },
                { personne: { email_personnel: normalizedEmail } },
              ]
            : []),
        ],
      },
      select: { id_etudiant: true },
    });
    if (!etudiant) {
      throw new NotFoundException(`Etudiant introuvable pour la personne #${personneId}`);
    }
    return this.findOne(etudiant.id_etudiant);
  }

  async findOne(id: number) {
    const etudiant = await this.prisma.etudiant.findUnique({
      where: { id_etudiant: id },
      select: {
        id_etudiant: true,
        personne_id: true,
        campus_id: true,
        code_massar: true,
        code_apogee: true,
        bac_serie: true,
        bac_annee: true,
        bac_mention: true,
        bac_note: true,
        dernier_diplome: true,
        annee_reserve: true,
        personne: {
          select: {
            id_personne: true,
            nom: true,
            prenom: true,
            email_academique: true,
            email_personnel: true,
            cin: true,
            passeport: true,
            date_naissance: true,
            nationalite: true,
            sexe: true,
            telephone: true,
            adresse: true,
            photo_url: true,
            candidat: {
              include: {
                dossiers: {
                  orderBy: { date_soumission: "desc" },
                  include: {
                    campus: true,
                    ecole: true,
                    voeux: {
                      orderBy: { ordre: "asc" },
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
                      },
                    },
                  },
                },
              },
            },
          },
        },
        campus: {
          select: {
            id_campus: true,
            nom: true,
            ville: true,
          },
        },
        inscriptions: {
          orderBy: [{ annee_id: "desc" }, { id_inscription: "desc" }],
          include: {
            annee: true,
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
            groupe: {
              include: {
                section: true,
              },
            },
            groupes: {
              include: {
                groupe: {
                  include: { section: true },
                },
              },
            },
          },
        },
        absences: {
          orderBy: { date_absence: "desc" },
          include: {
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
                  },
                },
              },
            },
            seance: true,
          },
        },
        notes: {
          orderBy: { date_saisie: "desc" },
          include: {
            controle: {
              include: {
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
                      },
                    },
                  },
                },
              },
            },
          },
        },
        demandes: {
          orderBy: { date_demande: "desc" },
          include: {
            agent: { include: { personne: { select: { nom: true, prenom: true } } } },
          },
        },
        documents: {
          orderBy: { date_generation: "desc" },
          include: {
            annee: true,
          },
        },
      },
    });

    if (!etudiant) {
      throw new NotFoundException(`Étudiant #${id} introuvable`);
    }

    return etudiant;
  }

  async update(id: number, dto: UpdateEtudiantDto) {
    const existing = await this.prisma.etudiant.findUnique({
      where: { id_etudiant: id },
      include: { personne: true, inscriptions: { orderBy: { date_inscription: "desc" }, take: 1 } },
    });

    if (!existing) {
      throw new NotFoundException(`Etudiant #${id} introuvable`);
    }

    if (dto.campus_id) {
      const campus = await this.prisma.campus.findUnique({ where: { id_campus: dto.campus_id } });
      if (!campus) throw new BadRequestException(`Campus #${dto.campus_id} introuvable.`);
    }

    if (dto.filiere_id) {
      const filiere = await this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } });
      if (!filiere) throw new BadRequestException(`Filiere #${dto.filiere_id} introuvable.`);
    }

    if (dto.niveau_id) {
      const niveau = await this.prisma.niveauEtude.findUnique({ where: { id_niveau: dto.niveau_id } });
      if (!niveau) throw new BadRequestException(`Niveau #${dto.niveau_id} introuvable.`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.personne.update({
        where: { id_personne: existing.personne_id },
        data: {
          ...(dto.nom !== undefined && { nom: dto.nom }),
          ...(dto.prenom !== undefined && { prenom: dto.prenom }),
          ...(dto.email !== undefined && { email_personnel: dto.email || null }),
          ...(dto.cin !== undefined && { cin: dto.cin || null }),
          ...(dto.passeport !== undefined && { passeport: dto.passeport || null }),
          ...(dto.date_naissance !== undefined && { date_naissance: dto.date_naissance ? new Date(dto.date_naissance) : null }),
          ...(dto.nationalite !== undefined && { nationalite: dto.nationalite }),
          ...(dto.sexe !== undefined && { sexe: dto.sexe }),
          ...(dto.telephone !== undefined && { telephone: dto.telephone }),
          ...(dto.adresse !== undefined && { adresse: dto.adresse }),
        },
      });

      await tx.etudiant.update({
        where: { id_etudiant: id },
        data: {
          ...(dto.campus_id !== undefined && { campus_id: dto.campus_id }),
          ...(dto.code_apogee !== undefined && { code_apogee: dto.code_apogee }),
          ...(dto.code_massar !== undefined && { code_massar: dto.code_massar || null }),
          ...(dto.dernier_diplome !== undefined && { dernier_diplome: dto.dernier_diplome || null }),
          ...(dto.bac2_diploma_type !== undefined && { bac2_diploma_type: dto.dernier_diplome === "bac+2" ? dto.bac2_diploma_type || null : null }),
          ...(dto.bac2_field !== undefined && { bac2_field: dto.dernier_diplome === "bac+2" ? dto.bac2_field || null : null }),
          ...(dto.bac3_diploma_type !== undefined && { bac3_diploma_type: dto.dernier_diplome === "bac+3" ? dto.bac3_diploma_type || null : null }),
          ...(dto.bac3_field !== undefined && { bac3_field: dto.dernier_diplome === "bac+3" ? dto.bac3_field || null : null }),
          ...(dto.notes_s1 !== undefined && { notes_s1: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s1 ?? null : null }),
          ...(dto.notes_s2 !== undefined && { notes_s2: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s2 ?? null : null }),
          ...(dto.notes_s3 !== undefined && { notes_s3: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s3 ?? null : null }),
          ...(dto.notes_s4 !== undefined && { notes_s4: ["bac+2", "bac+3"].includes(dto.dernier_diplome || "") ? dto.notes_s4 ?? null : null }),
          ...(dto.notes_s5 !== undefined && { notes_s5: dto.dernier_diplome === "bac+3" ? dto.notes_s5 ?? null : null }),
          ...(dto.notes_s6 !== undefined && { notes_s6: dto.dernier_diplome === "bac+3" ? dto.notes_s6 ?? null : null }),
          ...(dto.bac_serie !== undefined && { bac_serie: dto.bac_serie || null }),
          ...(dto.bac_annee !== undefined && { bac_annee: dto.bac_annee || null }),
          ...(dto.bac_mention !== undefined && { bac_mention: dto.bac_mention || null }),
          ...(dto.bac_note !== undefined && { bac_note: dto.bac_note || null }),
        },
      });

      if (dto.filiere_id || dto.niveau_id) {
        const latestInscription = existing.inscriptions[0];
        const annee = latestInscription
          ? { id_annee: latestInscription.annee_id }
          : await tx.anneeUniversitaire.findFirst({ orderBy: { id_annee: "desc" }, select: { id_annee: true } });

        if (annee) {
          if (latestInscription) {
            const nextFiliereId = dto.filiere_id ?? latestInscription.filiere_id;
            const nextNiveauId = dto.niveau_id ?? latestInscription.niveau_id;
            const academicScopeChanged =
              nextFiliereId !== latestInscription.filiere_id ||
              nextNiveauId !== latestInscription.niveau_id;
            const updatedInscription = await tx.inscriptionAnnuelle.update({
              where: { id_inscription: latestInscription.id_inscription },
              data: {
                ...(dto.filiere_id !== undefined && { filiere_id: dto.filiere_id }),
                ...(dto.niveau_id !== undefined && { niveau_id: dto.niveau_id }),
                ...(academicScopeChanged && { groupe_id: null }),
              },
            });

            if (academicScopeChanged) {
              await autoAssignSections(tx, {
                filiereId: nextFiliereId,
                anneeId: updatedInscription.annee_id,
                niveauId: nextNiveauId,
                inscriptionId: updatedInscription.id_inscription,
              });
            }
          } else if (dto.filiere_id && dto.niveau_id) {
            const createdInscription = await tx.inscriptionAnnuelle.create({
              data: {
                etudiant_id: id,
                annee_id: annee.id_annee,
                filiere_id: dto.filiere_id,
                niveau_id: dto.niveau_id,
                status: "ACTIVE" as any,
              },
            });
            await autoAssignSections(tx, {
              filiereId: dto.filiere_id,
              anneeId: createdInscription.annee_id,
              niveauId: dto.niveau_id,
              inscriptionId: createdInscription.id_inscription,
            });
          }
        }
      }
    });

    return this.findOne(id);
  }
}
