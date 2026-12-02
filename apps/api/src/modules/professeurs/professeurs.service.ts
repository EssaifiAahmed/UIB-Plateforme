import {
  Injectable,
  ConflictException,
  BadRequestException,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateProfesseurDto } from "./dto/create-professeur.dto";
import { UpdateProfesseurDto } from "./dto/update-professeur.dto";
import { UpdateProfesseurAccessDto } from "./dto/update-professeur-access.dto";
import * as bcrypt from "bcryptjs";

@Injectable()
export class ProfesseursService {
  private readonly logger = new Logger(ProfesseursService.name);

  constructor(private prisma: PrismaService) {}

  private normalizeLabel(value?: string | null) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  private campusKey(campus?: { nom?: string | null; ville?: string | null } | null) {
    const label = this.normalizeLabel([campus?.nom, campus?.ville].filter(Boolean).join(" "));
    if (label.includes("mohammedia")) return "mohammedia";
    if (label.includes("essaouira")) return "essaouira";
    if (label.includes("sidi") && label.includes("bennour")) return "sidi-bennour";
    return label;
  }

  private schoolKey(ecole?: { nom?: string | null } | null) {
    const name = this.normalizeLabel(ecole?.nom);
    if (name.includes("sante")) return "sante";
    if (name.includes("environnement")) return "environnement";
    if (name.includes("informatique") || name.includes("sciences informatiques")) return "informatique";
    return name;
  }

  private isOfficialSchoolCampus(ecole: { nom?: string | null }, campus: { nom?: string | null; ville?: string | null }) {
    const allowed: Record<string, string[]> = {
      sante: ["mohammedia", "essaouira", "sidi-bennour"],
      environnement: ["mohammedia"],
      informatique: ["mohammedia"],
    };
    const schoolAllowedCampuses = allowed[this.schoolKey(ecole)];
    if (!schoolAllowedCampuses) return true;
    return schoolAllowedCampuses.includes(this.campusKey(campus));
  }

  /**
   * Creates a full professor profile in a single atomic transaction:
   * 1. Validates uniqueness (email, cin)
   * 2. Hashes the password
   * 3. Creates Personne → CompteUtilisateur → Professeur
   */
  async create(dto: CreateProfesseurDto) {
    return this.prisma.$transaction(async (tx) => {
      const emailLower = dto.email.toLowerCase().trim();

      // ── 1. Check for duplicate email ──────────────────────
      const existingAccount = await tx.compteUtilisateur.findFirst({
        where: {
          OR: [
            { email_connexion: { equals: emailLower, mode: "insensitive" } },
            { personne: { is: { email_academique: { equals: emailLower, mode: "insensitive" } } } },
            { personne: { is: { email_personnel: { equals: emailLower, mode: "insensitive" } } } },
          ],
        },
      });
      if (existingAccount) {
        throw new ConflictException(
          `Un compte avec l'email "${emailLower}" existe déjà`,
        );
      }

      // ── 2. Check for duplicate CIN (if provided) ─────────
      if (dto.cin) {
        const existingCin = await tx.personne.findUnique({
          where: { cin: dto.cin },
        });
        if (existingCin) {
          throw new ConflictException(
            `Une personne avec le CIN "${dto.cin}" existe déjà`,
          );
        }
      }

      const school = await tx.ecole.findUnique({
        where: { id_ecole: dto.ecole_id },
      });
      if (!school) {
        throw new BadRequestException(`École #${dto.ecole_id} introuvable`);
      }

      if (dto.campus_id) {
        const campus = await tx.campus.findUnique({
          where: { id_campus: dto.campus_id },
          select: { id_campus: true, nom: true, ville: true },
        });
        if (!campus) {
          throw new BadRequestException(`Campus #${dto.campus_id} introuvable`);
        }
        if (!this.isOfficialSchoolCampus(school, campus)) {
          throw new BadRequestException(
            `L'ecole ${school.nom} n'est pas autorisee sur le campus ${campus.ville || campus.nom}`,
          );
        }

        const schoolCampus = await tx.ecoleCampus.findUnique({
          where: {
            ecole_id_campus_id: {
              ecole_id: dto.ecole_id,
              campus_id: dto.campus_id,
            },
          },
        });
        if (!schoolCampus) {
          throw new BadRequestException(
            `Le campus #${dto.campus_id} n'est pas associé à l'école #${dto.ecole_id}`,
          );
        }
      }

      const filiereIds = Array.from(new Set(dto.filiere_ids || []));
      const selectedFilieres = filiereIds.length > 0
        ? await tx.filiere.findMany({
            where: {
              id_filiere: { in: filiereIds },
              departement: { ecole_id: dto.ecole_id },
            },
            include: { departement: true },
          })
        : [];

      if (selectedFilieres.length !== filiereIds.length) {
        throw new BadRequestException(
          "Une ou plusieurs filières sélectionnées n'appartiennent pas à votre école.",
        );
      }

      // ── 3. Hash the password ──────────────────────────────
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(dto.password, salt);

      // ── 4. Create the Personne record ─────────────────────
      const personne = await tx.personne.create({
        data: {
          nom: dto.nom,
          prenom: dto.prenom,
          cin: dto.cin || null,
          telephone: dto.telephone || null,
          email_academique: emailLower,
        },
      });

      this.logger.log(
        `Personne créée: ${personne.nom} ${personne.prenom} (ID: ${personne.id_personne})`,
      );

      // ── 5. Create the CompteUtilisateur ───────────────────
      await tx.compteUtilisateur.create({
        data: {
          personne_id: personne.id_personne,
          email_connexion: emailLower,
          mot_de_passe_hash: hashedPassword,
          role_principal: "PROFESSEUR",
          email_verifie: true,
        },
      });

      this.logger.log(`Compte utilisateur créé pour: ${emailLower}`);

      // ── 6. Create the Professeur record ───────────────────
      const professeur = await tx.professeur.create({
        data: {
          personne_id: personne.id_personne,
          statut: dto.statut,
          type_contrat: dto.type_contrat,
          charge_horaire_min: dto.charge_horaire_min,
          ecole_id: dto.ecole_id,
          campus_id: dto.campus_id || null,
          date_recrutement: dto.date_recrutement
            ? new Date(dto.date_recrutement)
            : null,
        },
      });

      this.logger.log(
        `Professeur créé: ${dto.nom} ${dto.prenom} (ID: ${professeur.id_prof})`,
      );

      if (selectedFilieres.length > 0) {
        await tx.profFiliere.createMany({
          data: selectedFilieres.map((filiere) => ({
            prof_id: professeur.id_prof,
            filiere_id: filiere.id_filiere,
          })),
          skipDuplicates: true,
        });

        const departementIds = Array.from(
          new Set(selectedFilieres.map((filiere) => filiere.departement_id)),
        );
        await tx.profDepartement.createMany({
          data: departementIds.map((departementId) => ({
            prof_id: professeur.id_prof,
            departement_id: departementId,
          })),
          skipDuplicates: true,
        });
      }

      // ── 7. Return the full profile (no password) ──────────
      return {
        id_prof: professeur.id_prof,
        statut: professeur.statut,
        type_contrat: professeur.type_contrat,
        charge_horaire_min: professeur.charge_horaire_min,
        date_recrutement: professeur.date_recrutement,
        ecole_id: professeur.ecole_id,
        campus_id: professeur.campus_id,
        filieres: selectedFilieres,
        personne: {
          id_personne: personne.id_personne,
          nom: personne.nom,
          prenom: personne.prenom,
          email: personne.email_academique,
          cin: personne.cin,
          telephone: personne.telephone,
        },
      };
    });
  }

  /**
   * List all professors with pagination and related data
   */
  async findAll(page: number, limit: number, ecoleId?: number, campusId?: number) {
    const skip = (page - 1) * limit;

    const whereClause: any = {};

    if (ecoleId) {
      whereClause.OR = [
        {
          ecole_id: ecoleId,
        },
        {
          departements: {
            some: {
              departement: {
                ecole_id: ecoleId,
              },
            },
          },
        },
      ];
    }

    if (campusId) {
      whereClause.campus_id = campusId;
    }

    const [data, total] = await Promise.all([
      this.prisma.professeur.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: { id_prof: "asc" },
        include: {
          personne: {
            select: {
              id_personne: true,
              nom: true,
              prenom: true,
              email_academique: true,
              cin: true,
              telephone: true,
            },
          },
          departements: {
            include: {
              departement: {
                include: {
                  ecole: { include: { campus: { include: { campus: true } } } },
                },
              },
            },
          },
          filieres: {
            include: {
              filiere: {
                include: {
                  departement: {
                    include: {
                      ecole: { include: { campus: { include: { campus: true } } } },
                    },
                  },
                },
              },
            },
          },
          ecole: {
            include: { campus: { include: { campus: true } } },
          },
          campus: {
            select: { id_campus: true, nom: true, ville: true },
          },
          titres: true,
          _count: {
            select: { affectations: true },
          },
        },
      }),
      this.prisma.professeur.count({ where: whereClause }),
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

  /**
   * Get a single professor by ID with full profile
   */
  async findOne(id: number) {
    const professeur = await this.prisma.professeur.findUnique({
      where: { id_prof: id },
      include: {
        personne: {
          select: {
            id_personne: true,
            nom: true,
            prenom: true,
            email_academique: true,
            cin: true,
            telephone: true,
            adresse: true,
            date_naissance: true,
          },
        },
        departements: {
          include: { departement: { include: { ecole: { include: { campus: { include: { campus: true } } } } } } },
        },
        filieres: {
          include: { filiere: { include: { departement: { include: { ecole: { include: { campus: { include: { campus: true } } } } } } } } },
        },
        ecole: { include: { campus: { include: { campus: true } } } },
        campus: true,
        titres: true,
      },
    });

    if (!professeur) {
      throw new NotFoundException(`Professeur #${id} introuvable`);
    }

    return professeur;
  }

  async findByPersonne(personneId: number) {
    const professeur = await this.prisma.professeur.findUnique({
      where: { personne_id: personneId },
      include: {
        personne: {
          select: {
            id_personne: true,
            nom: true,
            prenom: true,
            email_academique: true,
            cin: true,
            telephone: true,
            adresse: true,
            date_naissance: true,
          },
        },
        ecole: { include: { campus: { include: { campus: true } } } },
        campus: true,
        departements: {
          include: { departement: { include: { ecole: { include: { campus: { include: { campus: true } } } } } } },
        },
        filieres: {
          include: { filiere: { include: { departement: { include: { ecole: { include: { campus: { include: { campus: true } } } } } } } } },
        },
        titres: true,
      },
    });

    if (!professeur) {
      throw new NotFoundException(`Professeur lie a la personne #${personneId} introuvable`);
    }

    return professeur;
  }

  /**
   * Update professor and/or linked Personne fields
   */
  async update(id: number, dto: UpdateProfesseurDto) {
    const existing = await this.findOne(id);

    // Separate Personne fields from Professeur fields
    const { nom, prenom, cin, telephone, ...profFields } = dto;

    return this.prisma.$transaction(async (tx) => {
      // If CIN is being updated, check uniqueness
      if (cin && cin !== existing.personne.cin) {
        const existingCin = await tx.personne.findUnique({
          where: { cin },
        });
        if (existingCin) {
          throw new ConflictException(
            `Une personne avec le CIN "${cin}" existe déjà`,
          );
        }
      }

      // Update Personne if identity fields are provided
      if (nom || prenom || cin !== undefined || telephone !== undefined) {
        await tx.personne.update({
          where: { id_personne: existing.personne.id_personne },
          data: {
            ...(nom && { nom }),
            ...(prenom && { prenom }),
            ...(cin !== undefined && { cin: cin || null }),
            ...(telephone !== undefined && { telephone: telephone || null }),
          },
        });
      }

      // Update Professeur fields
      const { date_recrutement, ...restProfFields } = profFields;
      const updateData = {
        ...restProfFields,
        ...(date_recrutement && { date_recrutement: new Date(date_recrutement) }),
      };

      const updated = await tx.professeur.update({
        where: { id_prof: id },
        data: updateData,
        include: {
          personne: {
            select: {
              id_personne: true,
              nom: true,
              prenom: true,
              email_academique: true,
              cin: true,
              telephone: true,
            },
          },
        },
      });

      this.logger.log(`Mise à jour professeur #${id}`);
      return updated;
    });
  }

  async updateAccess(id: number, dto: UpdateProfesseurAccessDto) {
    await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      const school = await tx.ecole.findUnique({
        where: { id_ecole: dto.ecole_id },
      });
      if (!school) {
        throw new BadRequestException(`Ecole #${dto.ecole_id} introuvable`);
      }

      if (dto.campus_id) {
        const campus = await tx.campus.findUnique({
          where: { id_campus: dto.campus_id },
          select: { id_campus: true, nom: true, ville: true },
        });
        if (!campus) {
          throw new BadRequestException(`Campus #${dto.campus_id} introuvable`);
        }
        if (!this.isOfficialSchoolCampus(school, campus)) {
          throw new BadRequestException(
            `L'ecole ${school.nom} n'est pas autorisee sur le campus ${campus.ville || campus.nom}`,
          );
        }

        const schoolCampus = await tx.ecoleCampus.findUnique({
          where: {
            ecole_id_campus_id: {
              ecole_id: dto.ecole_id,
              campus_id: dto.campus_id,
            },
          },
        });
        if (!schoolCampus) {
          throw new BadRequestException(
            `Le campus #${dto.campus_id} n'est pas associe a l'ecole #${dto.ecole_id}`,
          );
        }
      }

      const filiereIds = Array.from(new Set((dto.filiere_ids || []).map(Number).filter(Boolean)));
      const selectedFilieres = filiereIds.length
        ? await tx.filiere.findMany({
            where: { id_filiere: { in: filiereIds } },
            include: { departement: true },
          })
        : [];

      if (selectedFilieres.length !== filiereIds.length) {
        throw new BadRequestException("Une ou plusieurs filieres selectionnees sont introuvables.");
      }

      await tx.professeur.update({
        where: { id_prof: id },
        data: {
          ecole_id: dto.ecole_id,
          campus_id: dto.campus_id || null,
          statut: dto.statut || "PERMANENT",
        },
      });

      await tx.profFiliere.deleteMany({ where: { prof_id: id } });
      if (selectedFilieres.length) {
        await tx.profFiliere.createMany({
          data: selectedFilieres.map((filiere) => ({
            prof_id: id,
            filiere_id: filiere.id_filiere,
          })),
          skipDuplicates: true,
        });
      }

      await tx.profDepartement.deleteMany({ where: { prof_id: id } });
      const departementIds = Array.from(
        new Set(selectedFilieres.map((filiere) => filiere.departement_id)),
      );
      if (departementIds.length) {
        await tx.profDepartement.createMany({
          data: departementIds.map((departementId) => ({
            prof_id: id,
            departement_id: departementId,
          })),
          skipDuplicates: true,
        });
      }

      this.logger.log(`Mise a jour acces inter-ecoles professeur #${id}`);
      return this.findOne(id);
    });
  }

  /**
   * Delete a professor (cascading to Personne/CompteUtilisateur is handled by DB constraints)
   */
  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression professeur #${id}`);
    return this.prisma.professeur.delete({
      where: { id_prof: id },
    });
  }
}
