import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateSectionDto } from "./dto/create-section.dto";
import { UpdateSectionDto } from "./dto/update-section.dto";
import { CloneSectionsDto } from "./dto/clone-sections.dto";
import { isNiveauCompatibleWithFiliereType } from "../../common/academic-cycle";
import { autoAssignSections } from "../../common/auto-section-assignment";
import { backfillSectionLearningGroupMemberships, ensureSectionLearningGroups } from "../../common/section-learning-groups";

@Injectable()
export class SectionsService {
  private readonly logger = new Logger(SectionsService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSectionDto) {
    // Validate relations
    const [filiere, annee, niveau] = await Promise.all([
      this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: dto.niveau_id } }),
    ]);

    if (!filiere) {
      throw new BadRequestException(`Filière #${dto.filiere_id} introuvable.`);
    }
    if (!annee) {
      throw new BadRequestException(`Année universitaire #${dto.annee_id} introuvable.`);
    }
    if (!niveau) {
      throw new BadRequestException(`Niveau d'étude #${dto.niveau_id} introuvable.`);
    }

    this.ensureNiveauBelongsToFiliereCycle(filiere.type, niveau);

    // Check composite unique constraint
    const existing = await this.prisma.section.findUnique({
      where: {
        filiere_id_annee_id_niveau_id_numero: {
          filiere_id: dto.filiere_id,
          annee_id: dto.annee_id,
          niveau_id: dto.niveau_id,
          numero: dto.numero,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        "Une section avec ce numéro existe déjà pour cette filière, cette année et ce niveau.",
      );
    }

    this.logger.log(`Création de la section numéro ${dto.numero}`);
    this.ensureNiveauBelongsToFiliereCycle(filiere.type, niveau);

    await this.ensureFiliereCapacityIsNotExceeded(
      dto.filiere_id,
      dto.annee_id,
      dto.niveau_id,
      dto.capacite_max,
    );

    return this.prisma.$transaction(async (tx) => {
      const section = await tx.section.create({ data: dto });
      await ensureSectionLearningGroups(tx, section.id_section);
      await autoAssignSections(tx, {
        filiereId: section.filiere_id,
        anneeId: section.annee_id,
        niveauId: section.niveau_id,
      });
      return section;
    });
  }

  async findAll(page: number, limit: number, filiereId?: number, niveauId?: number, anneeId?: number) {
    const skip = (page - 1) * limit;

    const whereClause = {
      ...(filiereId ? { filiere_id: filiereId } : {}),
      ...(niveauId ? { niveau_id: niveauId } : {}),
      ...(anneeId ? { annee_id: anneeId } : {}),
    };

    const existingSections = await this.prisma.section.findMany({
      where: whereClause,
      select: { id_section: true },
    });
    if (existingSections.length) {
      await this.prisma.$transaction(async (tx) => {
        for (const section of existingSections) {
          await backfillSectionLearningGroupMemberships(tx, section.id_section);
        }
      });
    }

    const [data, total] = await Promise.all([
      this.prisma.section.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: [
          { annee_id: "desc" },
          { filiere_id: "asc" },
          { niveau_id: "asc" },
          { numero: "asc" },
        ],
        include: {
          _count: {
            select: { groupes: true },
          },
        },
      }),
      this.prisma.section.count({ where: whereClause }),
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

  async cloneFromPreviousYear(dto: CloneSectionsDto) {
    const [filiere, targetYear, niveau] = await Promise.all([
      this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
      this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.annee_id } }),
      this.prisma.niveauEtude.findUnique({ where: { id_niveau: dto.niveau_id } }),
    ]);

    if (!filiere) throw new BadRequestException(`Filiere #${dto.filiere_id} introuvable.`);
    if (!targetYear) throw new BadRequestException(`Annee universitaire #${dto.annee_id} introuvable.`);
    if (!niveau) throw new BadRequestException(`Niveau #${dto.niveau_id} introuvable.`);

    this.ensureNiveauBelongsToFiliereCycle(filiere.type, niveau);

    const existingTargetSections = await this.prisma.section.findMany({
      where: {
        filiere_id: dto.filiere_id,
        annee_id: dto.annee_id,
        niveau_id: dto.niveau_id,
      },
      orderBy: { numero: "asc" },
    });

    if (existingTargetSections.length) {
      return {
        cloned: false,
        source_annee_id: dto.source_annee_id || null,
        data: existingTargetSections,
      };
    }

    const sourceYear = dto.source_annee_id
      ? await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: dto.source_annee_id } })
      : await this.prisma.anneeUniversitaire.findFirst({
        where: { date_debut: { lt: targetYear.date_debut } },
        orderBy: { date_debut: "desc" },
      });

    if (!sourceYear) {
      throw new BadRequestException("Aucune annee precedente disponible pour cloner les sections.");
    }

    const sourceSections = await this.prisma.section.findMany({
      where: {
        filiere_id: dto.filiere_id,
        annee_id: sourceYear.id_annee,
        niveau_id: dto.niveau_id,
      },
      orderBy: { numero: "asc" },
    });

    if (!sourceSections.length) {
      throw new BadRequestException("Aucune section source trouvee pour cette filiere et ce niveau dans l'annee precedente.");
    }

    const sourceCapacity = await this.prisma.filiereNiveauCapacite.findFirst({
      where: {
        filiere_id: dto.filiere_id,
        annee_id: sourceYear.id_annee,
        niveau_id: dto.niveau_id,
      },
      select: { capacite_max: true },
    });
    const sectionsCapacity = sourceSections.reduce((sum, section) => sum + Number(section.capacite_max || 0), 0);
    const targetCapacity = Number(sourceCapacity?.capacite_max || sectionsCapacity || 0);

    const clonedSections = await this.prisma.$transaction(async (tx) => {
      if (targetCapacity > 0) {
        const existingCapacity = await tx.filiereNiveauCapacite.findFirst({
          where: {
            filiere_id: dto.filiere_id,
            annee_id: dto.annee_id,
            niveau_id: dto.niveau_id,
          },
          select: { id_capacite: true, capacite_max: true },
        });

        if (existingCapacity) {
          if (Number(existingCapacity.capacite_max || 0) < targetCapacity) {
            await tx.filiereNiveauCapacite.update({
              where: { id_capacite: existingCapacity.id_capacite },
              data: { capacite_max: targetCapacity },
            });
          }
        } else {
          await tx.filiereNiveauCapacite.create({
            data: {
              filiere_id: dto.filiere_id,
              annee_id: dto.annee_id,
              niveau_id: dto.niveau_id,
              capacite_max: targetCapacity,
            },
          });
        }
      }

      for (const section of sourceSections) {
        const clonedSection = await tx.section.create({
          data: {
            filiere_id: dto.filiere_id,
            annee_id: dto.annee_id,
            niveau_id: dto.niveau_id,
            numero: section.numero,
            capacite_max: section.capacite_max,
          },
        });
        await ensureSectionLearningGroups(tx, clonedSection.id_section);
      }

      await autoAssignSections(tx, {
        filiereId: dto.filiere_id,
        anneeId: dto.annee_id,
        niveauId: dto.niveau_id,
      });

      return tx.section.findMany({
        where: {
          filiere_id: dto.filiere_id,
          annee_id: dto.annee_id,
          niveau_id: dto.niveau_id,
        },
        orderBy: { numero: "asc" },
      });
    });

    return {
      cloned: true,
      source_annee_id: sourceYear.id_annee,
      data: clonedSections,
    };
  }

  async findOne(id: number) {
    const existing = await this.prisma.section.findUnique({
      where: { id_section: id },
      select: { id_section: true },
    });
    if (existing) {
      await this.prisma.$transaction(async (tx) => backfillSectionLearningGroupMemberships(tx, id));
    }
    const section = await this.prisma.section.findUnique({
      where: { id_section: id },
      include: {
        filiere: true,
        annee: true,
        niveau: true,
        groupes: {
          orderBy: { numero: "asc" },
        },
      },
    });

    if (!section) {
      throw new NotFoundException(`Section #${id} introuvable`);
    }

    return section;
  }

  async update(id: number, dto: UpdateSectionDto) {
    const existingSection = await this.findOne(id);
    const changesSectionScope = [dto.filiere_id, dto.annee_id, dto.niveau_id, dto.numero]
      .some((value) => value !== undefined);

    if (dto.capacite_max !== undefined && !changesSectionScope) {
      return this.updateCapacityWithTransfer(existingSection, dto.capacite_max);
    }

    // If updating composite key fields, check uniqueness
    if (
      (dto.filiere_id && dto.filiere_id !== existingSection.filiere_id) ||
      (dto.annee_id && dto.annee_id !== existingSection.annee_id) ||
      (dto.niveau_id && dto.niveau_id !== existingSection.niveau_id) ||
      (dto.numero && dto.numero !== existingSection.numero)
    ) {
      const existingConflict = await this.prisma.section.findUnique({
        where: {
          filiere_id_annee_id_niveau_id_numero: {
            filiere_id: dto.filiere_id ?? existingSection.filiere_id,
            annee_id: dto.annee_id ?? existingSection.annee_id,
            niveau_id: dto.niveau_id ?? existingSection.niveau_id,
            numero: dto.numero ?? existingSection.numero,
          },
        },
      });

      if (existingConflict && existingConflict.id_section !== id) {
        throw new ConflictException(
          "Une section avec ce numéro existe déjà pour cette filière, cette année et ce niveau.",
        );
      }
    }

    this.logger.log(`Mise à jour de la section #${id}`);
    if (dto.filiere_id || dto.niveau_id) {
      const [filiere, niveau] = await Promise.all([
        this.prisma.filiere.findUnique({
          where: { id_filiere: dto.filiere_id ?? existingSection.filiere_id },
          select: { type: true },
        }),
        this.prisma.niveauEtude.findUnique({
          where: { id_niveau: dto.niveau_id ?? existingSection.niveau_id },
          select: { code: true, nom: true },
        }),
      ]);

      if (filiere && niveau) {
        this.ensureNiveauBelongsToFiliereCycle(filiere.type, niveau);
      }
    }

    await this.ensureFiliereCapacityIsNotExceeded(
      dto.filiere_id ?? existingSection.filiere_id,
      dto.annee_id ?? existingSection.annee_id,
      dto.niveau_id ?? existingSection.niveau_id,
      dto.capacite_max ?? existingSection.capacite_max,
      id,
    );

    return this.prisma.$transaction(async (tx) => {
      const section = await tx.section.update({
        where: { id_section: id },
        data: dto,
      });
      await autoAssignSections(tx, {
        filiereId: section.filiere_id,
        anneeId: section.annee_id,
        niveauId: section.niveau_id,
      });
      return section;
    });
  }

  async remove(id: number) {
    const section = await this.findOne(id);

    this.logger.log(`Suppression de la section #${id}`);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id_section FROM "Section" WHERE id_section = ${id} FOR UPDATE`;
      const groupIds = section.groupes.map((group) => group.id_groupe);
      const activeStudents = groupIds.length
        ? await tx.inscriptionAnnuelle.count({
            where: {
              groupe_id: { in: groupIds },
              status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
            },
          })
        : 0;

      if (activeStudents > 0) {
        throw new BadRequestException(
          `Cette section contient ${activeStudents} etudiant(s). Reaffectez-les avant de supprimer la section.`,
        );
      }

      if (groupIds.length) {
        await tx.inscriptionAnnuelle.updateMany({
          where: { groupe_id: { in: groupIds } },
          data: { groupe_id: null },
        });
        await tx.inscriptionGroupe.deleteMany({
          where: { groupe_id: { in: groupIds } },
        });
      }
      await tx.affectationEnseignant.updateMany({
        where: {
          OR: [
            { section_id: id },
            ...(groupIds.length ? [{ groupe_id: { in: groupIds } }] : []),
          ],
        },
        data: { section_id: null, groupe_id: null },
      });
      await tx.cahierTexte.updateMany({
        where: {
          OR: [
            { section_id: id },
            ...(groupIds.length ? [{ groupe_id: { in: groupIds } }] : []),
          ],
        },
        data: { section_id: null, groupe_id: null },
      });
      if (groupIds.length) {
        await tx.groupe.deleteMany({ where: { id_groupe: { in: groupIds } } });
      }
      await tx.section.delete({ where: { id_section: id } });

      await autoAssignSections(tx, {
        filiereId: section.filiere_id,
        anneeId: section.annee_id,
        niveauId: section.niveau_id,
      });
      return { deleted: true, id_section: id };
    });
  }

  private async updateCapacityWithTransfer(existingSection: any, requestedCapacity: number) {
    const capacity = Number(requestedCapacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new BadRequestException("La capacite de la section doit etre un entier positif.");
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id_section
        FROM "Section"
        WHERE filiere_id = ${existingSection.filiere_id}
          AND annee_id = ${existingSection.annee_id}
          AND niveau_id = ${existingSection.niveau_id}
        FOR UPDATE
      `;

      const [levelCapacity, sections] = await Promise.all([
        tx.filiereNiveauCapacite.findFirst({
          where: {
            filiere_id: existingSection.filiere_id,
            annee_id: existingSection.annee_id,
            niveau_id: existingSection.niveau_id,
          },
          select: { capacite_max: true },
        }),
        tx.section.findMany({
          where: {
            filiere_id: existingSection.filiere_id,
            annee_id: existingSection.annee_id,
            niveau_id: existingSection.niveau_id,
          },
          orderBy: { numero: "asc" },
        }),
      ]);

      if (!levelCapacity) {
        throw new BadRequestException("Veuillez d'abord definir la capacite maximale de ce niveau.");
      }

      const target = sections.find((section) => section.id_section === existingSection.id_section);
      if (!target) throw new NotFoundException(`Section #${existingSection.id_section} introuvable.`);

      const activeStudentCount = async (sectionId: number) => tx.inscriptionAnnuelle.count({
        where: {
          groupe: { section_id: sectionId },
          filiere_id: existingSection.filiere_id,
          annee_id: existingSection.annee_id,
          niveau_id: existingSection.niveau_id,
          status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        },
      });
      const targetStudents = await activeStudentCount(target.id_section);
      if (capacity < targetStudents) {
        throw new BadRequestException(
          `La capacite de la section (${capacity}) ne peut pas etre inferieure aux etudiants deja affectes (${targetStudents}).`,
        );
      }

      const currentTotal = sections.reduce((sum, section) => sum + Number(section.capacite_max || 0), 0);
      let placesToTransfer = Math.max(
        currentTotal - Number(target.capacite_max || 0) + capacity - Number(levelCapacity.capacite_max),
        0,
      );

      if (placesToTransfer > 0) {
        const donors = await Promise.all(
          sections
            .filter((section) => section.id_section !== target.id_section)
            .map(async (section) => {
              const students = await activeStudentCount(section.id_section);
              const minimum = Math.max(students, 1);
              return {
                section,
                minimum,
                available: Math.max(Number(section.capacite_max || 0) - minimum, 0),
              };
            }),
        );
        donors.sort((a, b) => b.available - a.available || b.section.numero - a.section.numero);
        const availablePlaces = donors.reduce((sum, donor) => sum + donor.available, 0);
        if (availablePlaces < placesToTransfer) {
          throw new BadRequestException(
            `Impossible de transferer ${placesToTransfer} place(s). Les autres sections ne disposent que de ${availablePlaces} place(s) libres sans depasser leurs inscrits.`,
          );
        }

        for (const donor of donors) {
          if (placesToTransfer <= 0) break;
          const transferred = Math.min(donor.available, placesToTransfer);
          if (transferred <= 0) continue;
          await tx.section.update({
            where: { id_section: donor.section.id_section },
            data: { capacite_max: Number(donor.section.capacite_max || 0) - transferred },
          });
          placesToTransfer -= transferred;
        }
      }

      const updated = await tx.section.update({
        where: { id_section: target.id_section },
        data: { capacite_max: capacity },
      });
      await autoAssignSections(tx, {
        filiereId: target.filiere_id,
        anneeId: target.annee_id,
        niveauId: target.niveau_id,
      });
      return updated;
    });
  }

  private async ensureFiliereCapacityIsNotExceeded(
    filiereId: number,
    anneeId: number,
    niveauId: number,
    nextSectionCapacity?: number | null,
    excludedSectionId?: number,
  ) {
    if (!nextSectionCapacity) {
      return;
    }

    if (excludedSectionId) {
      const assignedStudents = await this.prisma.inscriptionAnnuelle.count({
        where: {
          groupe: { section_id: excludedSectionId },
          filiere_id: filiereId,
          annee_id: anneeId,
          niveau_id: niveauId,
          status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
        },
      });

      if (nextSectionCapacity < assignedStudents) {
        throw new BadRequestException(
          `La capacite de la section (${nextSectionCapacity}) ne peut pas etre inferieure aux etudiants deja affectes (${assignedStudents}).`,
        );
      }
    }

    const levelCapacity = await this.prisma.filiereNiveauCapacite.findFirst({
      where: {
        filiere_id: filiereId,
        annee_id: anneeId,
        niveau_id: niveauId,
      },
      select: { capacite_max: true },
    });

    if (!levelCapacity) {
      throw new BadRequestException("Veuillez d'abord definir la capacite maximale de ce niveau avant de creer des sections.");
    }

    const existingSections = await this.prisma.section.findMany({
      where: {
        filiere_id: filiereId,
        annee_id: anneeId,
        niveau_id: niveauId,
        ...(excludedSectionId ? { id_section: { not: excludedSectionId } } : {}),
      },
      select: { capacite_max: true },
    });

    const totalCapacity = existingSections.reduce(
      (sum, section) => sum + (section.capacite_max || 0),
      0,
    ) + nextSectionCapacity;

    if (totalCapacity > levelCapacity.capacite_max) {
      throw new BadRequestException(
        `La capacite totale des sections (${totalCapacity}) depasse la capacite maximale du niveau (${levelCapacity.capacite_max}).`,
      );
    }
  }

  private ensureNiveauBelongsToFiliereCycle(type: string, niveau: { code?: string | null; nom?: string | null }) {
    if (!isNiveauCompatibleWithFiliereType(type, niveau)) {
      throw new BadRequestException(
        `Le niveau ${niveau.code} n'est pas compatible avec le cycle ${type}.`,
      );
    }
  }
}
