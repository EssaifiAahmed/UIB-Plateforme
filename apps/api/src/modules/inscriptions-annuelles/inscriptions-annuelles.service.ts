import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateInscriptionDto } from "./dto/create-inscription.dto";
import { UpdateInscriptionDto } from "./dto/update-inscription.dto";
import {
  extractLevelNumberFromNiveau,
  isNiveauCompatibleWithFiliereType,
} from "../../common/academic-cycle";
import { autoAssignSections } from "../../common/auto-section-assignment";
import { assignInscriptionToLearningGroups } from "../../common/section-learning-groups";

@Injectable()
export class InscriptionsAnnuellesService {
  private readonly logger = new Logger(InscriptionsAnnuellesService.name);

  constructor(private prisma: PrismaService) { }

  async create(dto: CreateInscriptionDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Validate all parent references
      const [etudiant, annee, filiere, niveau] = await Promise.all([
        tx.etudiant.findUnique({ where: { id_etudiant: dto.etudiant_id } }),
        tx.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
        tx.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
        tx.niveauEtude.findUnique({ where: { id_niveau: dto.niveau_id } }),
      ]);

      if (!etudiant) throw new BadRequestException(`Étudiant #${dto.etudiant_id} introuvable.`);
      if (!annee) throw new BadRequestException(`Année #${dto.annee_id} introuvable.`);
      if (!filiere) throw new BadRequestException(`Filière #${dto.filiere_id} introuvable.`);
      if (!niveau) throw new BadRequestException(`Niveau #${dto.niveau_id} introuvable.`);

      if (dto.groupe_id) {
        const groupe = await tx.groupe.findUnique({
          where: { id_groupe: dto.groupe_id },
        });
        if (!groupe) throw new BadRequestException(`Groupe #${dto.groupe_id} introuvable.`);
      }

      // 2. Validate composite unique constraint: One active enrollment per academic year
      const existing = await tx.inscriptionAnnuelle.findUnique({
        where: {
          etudiant_id_annee_id: {
            etudiant_id: dto.etudiant_id,
            annee_id: dto.annee_id,
          },
        },
      });

      if (existing) {
        throw new ConflictException(
          "Cet étudiant est déjà inscrit pour cette année universitaire.",
        );
      }

      this.logger.log(`Création inscription pour Étudiant #${dto.etudiant_id} en Année #${dto.annee_id}`);
      const inscription = await tx.inscriptionAnnuelle.create({
        data: {
          etudiant_id: dto.etudiant_id,
          annee_id: dto.annee_id,
          filiere_id: dto.filiere_id,
          niveau_id: dto.niveau_id,
          groupe_id: dto.groupe_id,
          status: dto.status,
          est_redoublant: dto.est_redoublant,
          est_tardive: dto.est_tardive,
        },
      });

      // Fill only a section that still has capacity. This also removes the
      // newest assignment if an explicitly selected group is already full.
      await autoAssignSections(tx, {
        filiereId: dto.filiere_id,
        anneeId: dto.annee_id,
        niveauId: dto.niveau_id,
        inscriptionId: inscription.id_inscription,
      });

      return inscription;
    });
  }

  async findAll(page: number, limit: number, ecoleId?: number, campusId?: number) {
    const skip = (page - 1) * limit;

    const whereClause: any = {};
    if (ecoleId) {
      whereClause.filiere = {
        departement: {
          ecole_id: ecoleId,
        },
      };
    }
    if (campusId) {
      whereClause.etudiant = {
        ...(whereClause.etudiant || {}),
        campus_id: campusId,
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.inscriptionAnnuelle.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: [{ annee_id: "desc" }, { id_inscription: "desc" }],
        include: {
          etudiant: {
            select: {
              id_etudiant: true,
              personne_id: true,
              campus_id: true,
              code_massar: true,
              code_apogee: true,
              personne: {
                select: { nom: true, prenom: true },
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
                  id_departement: true,
                  nom: true,
                  ecole_id: true,
                  ecole: { select: { id_ecole: true, nom: true } },
                },
              },
            },
          },
          niveau: { select: { id_niveau: true, code: true, nom: true } },
          annee: { select: { id_annee: true, libelle: true, est_active: true } },
          groupe: { include: { section: true } },
          groupes: { include: { groupe: { include: { section: true } } } },
        },
      }),
      this.prisma.inscriptionAnnuelle.count({
        where: whereClause,
      }),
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

  async findByEtudiant(etudiantId: number) {
    return this.prisma.inscriptionAnnuelle.findMany({
      where: { etudiant_id: etudiantId },
      orderBy: { annee_id: "desc" },
      include: {
        annee: true,
        filiere: true,
        niveau: true,
        groupe: { include: { section: true } },
        groupes: { include: { groupe: { include: { section: true } } } },
      },
    });
  }

  async findOne(id: number) {
    const inscription = await this.prisma.inscriptionAnnuelle.findUnique({
      where: { id_inscription: id },
      include: {
        etudiant: {
          select: {
            id_etudiant: true,
            personne_id: true,
            campus_id: true,
            code_massar: true,
            code_apogee: true,
            personne: { select: { nom: true, prenom: true } },
          },
        },
        annee: true,
        filiere: true,
        niveau: true,
        groupe: { include: { section: true } },
        groupes: { include: { groupe: { include: { section: true } } } },
      },
    });

    if (!inscription) {
      throw new NotFoundException(`Inscription #${id} introuvable`);
    }

    return inscription;
  }

  async assignSection(id: number, sectionId: number) {
    return this.prisma.$transaction(async (tx) => {
      const inscription = await tx.inscriptionAnnuelle.findUnique({
        where: { id_inscription: id },
        include: {
          filiere: { select: { id_filiere: true, type: true } },
          niveau: { select: { id_niveau: true, code: true, nom: true } },
          annee: { select: { id_annee: true, libelle: true } },
          groupe: { include: { section: true } },
        },
      });

      if (!inscription) {
        throw new NotFoundException(`Inscription #${id} introuvable`);
      }

      const section = await tx.section.findUnique({
        where: { id_section: sectionId },
        include: {
          niveau: { select: { id_niveau: true, code: true, nom: true } },
          annee: { select: { id_annee: true, libelle: true } },
          groupes: {
            orderBy: { numero: "asc" },
          },
        },
      });

      if (!section) {
        throw new BadRequestException(`Section #${sectionId} introuvable.`);
      }

      const targetSection = await this.resolveAssignableSection(tx, inscription, section);

      if (!targetSection) {
        throw new BadRequestException(
          "La section choisie ne correspond pas a la filiere, l'annee et le niveau de l'etudiant.",
        );
      }

      if (inscription.groupe?.section_id === targetSection.id_section) {
        await assignInscriptionToLearningGroups(tx, inscription.id_inscription, targetSection.id_section);
        return tx.inscriptionAnnuelle.findUnique({
          where: { id_inscription: id },
          include: {
            etudiant: { include: { personne: { select: { nom: true, prenom: true } } } },
            annee: true,
            filiere: true,
            niveau: true,
            groupe: { include: { section: true } },
            groupes: { include: { groupe: { include: { section: true } } } },
          },
        });
      }

      if (targetSection.capacite_max) {
        const assignedCount = await tx.inscriptionAnnuelle.count({
          where: {
            groupe: {
              section_id: targetSection.id_section,
            },
          },
        });

        if (assignedCount >= targetSection.capacite_max) {
          throw new BadRequestException(
            `La section ${targetSection.numero} est deja pleine (${assignedCount}/${targetSection.capacite_max}).`,
          );
        }
      }

      this.logger.log(`Affectation inscription #${id} a la section #${targetSection.id_section}`);
      await assignInscriptionToLearningGroups(tx, id, targetSection.id_section);
      return tx.inscriptionAnnuelle.findUnique({
        where: { id_inscription: id },
        include: {
          etudiant: {
            include: {
              personne: { select: { nom: true, prenom: true } },
            },
          },
          annee: true,
          filiere: true,
          niveau: true,
          groupe: {
            include: {
              section: true,
            },
          },
          groupes: { include: { groupe: { include: { section: true } } } },
        },
      });
    });
  }

  private async resolveAssignableSection(tx: any, inscription: any, selectedSection: any) {
    if (selectedSection.filiere_id !== inscription.filiere_id) {
      return null;
    }

    const exactMatch =
      selectedSection.annee_id === inscription.annee_id &&
      selectedSection.niveau_id === inscription.niveau_id;

    if (exactMatch) {
      return selectedSection;
    }

    const selectedLevelNumber = extractLevelNumberFromNiveau(selectedSection.niveau);
    const inscriptionLevelNumber = extractLevelNumberFromNiveau(inscription.niveau);
    const equivalentLevel =
      selectedSection.niveau_id === inscription.niveau_id ||
      (
        selectedLevelNumber !== null &&
        inscriptionLevelNumber !== null &&
        selectedLevelNumber === inscriptionLevelNumber &&
        isNiveauCompatibleWithFiliereType(inscription.filiere.type, selectedSection.niveau) &&
        isNiveauCompatibleWithFiliereType(inscription.filiere.type, inscription.niveau)
      );

    if (!equivalentLevel) {
      return null;
    }

    const existingTarget = await tx.section.findUnique({
      where: {
        filiere_id_annee_id_niveau_id_numero: {
          filiere_id: inscription.filiere_id,
          annee_id: inscription.annee_id,
          niveau_id: inscription.niveau_id,
          numero: selectedSection.numero,
        },
      },
      include: {
        niveau: { select: { id_niveau: true, code: true, nom: true } },
        annee: { select: { id_annee: true, libelle: true } },
        groupes: { orderBy: { numero: "asc" } },
      },
    });

    if (existingTarget) {
      return existingTarget;
    }

    await this.ensureCapacityForClonedSection(tx, inscription, selectedSection);

    return tx.section.create({
      data: {
        filiere_id: inscription.filiere_id,
        annee_id: inscription.annee_id,
        niveau_id: inscription.niveau_id,
        numero: selectedSection.numero,
        capacite_max: selectedSection.capacite_max,
      },
      include: {
        niveau: { select: { id_niveau: true, code: true, nom: true } },
        annee: { select: { id_annee: true, libelle: true } },
        groupes: { orderBy: { numero: "asc" } },
      },
    });
  }

  private async ensureCapacityForClonedSection(tx: any, inscription: any, selectedSection: any) {
    const clonedCapacity = Number(selectedSection.capacite_max || 0);
    if (clonedCapacity < 1) {
      return;
    }

    const currentSections = await tx.section.findMany({
      where: {
        filiere_id: inscription.filiere_id,
        annee_id: inscription.annee_id,
        niveau_id: inscription.niveau_id,
      },
      select: { capacite_max: true },
    });
    const requiredCapacity = currentSections.reduce(
      (sum: number, section: any) => sum + Number(section.capacite_max || 0),
      0,
    ) + clonedCapacity;

    const existingCapacity = await tx.filiereNiveauCapacite.findFirst({
      where: {
        filiere_id: inscription.filiere_id,
        annee_id: inscription.annee_id,
        niveau_id: inscription.niveau_id,
      },
      select: { id_capacite: true, capacite_max: true },
    });

    if (!existingCapacity) {
      await tx.filiereNiveauCapacite.create({
        data: {
          filiere_id: inscription.filiere_id,
          annee_id: inscription.annee_id,
          niveau_id: inscription.niveau_id,
          capacite_max: requiredCapacity,
        },
      });
      return;
    }

    if (Number(existingCapacity.capacite_max || 0) < requiredCapacity) {
      await tx.filiereNiveauCapacite.update({
        where: { id_capacite: existingCapacity.id_capacite },
        data: { capacite_max: requiredCapacity },
      });
    }
  }

  async update(id: number, dto: UpdateInscriptionDto) {
    const existingInscription = await this.findOne(id);

    // If attempting to change student or year, verify uniqueness
    if (
      (dto.etudiant_id && dto.etudiant_id !== existingInscription.etudiant_id) ||
      (dto.annee_id && dto.annee_id !== existingInscription.annee_id)
    ) {
      const existingConflict = await this.prisma.inscriptionAnnuelle.findUnique({
        where: {
          etudiant_id_annee_id: {
            etudiant_id: dto.etudiant_id ?? existingInscription.etudiant_id,
            annee_id: dto.annee_id ?? existingInscription.annee_id,
          },
        },
      });

      if (existingConflict && existingConflict.id_inscription !== id) {
        throw new ConflictException(
          "Cet étudiant possède déjà une inscription pour cette année universitaire.",
        );
      }
    }

    this.logger.log(`Mise à jour de l'inscription #${id}`);
    return this.prisma.inscriptionAnnuelle.update({
      where: { id_inscription: id },
      data: {
        ...dto,
        status: dto.status,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    this.logger.log(`Suppression de l'inscription #${id}`);
    return this.prisma.inscriptionAnnuelle.delete({
      where: { id_inscription: id },
    });
  }
}
