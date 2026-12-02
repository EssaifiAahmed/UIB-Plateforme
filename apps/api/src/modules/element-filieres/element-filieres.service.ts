import {
  Injectable,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateElementFiliereDto } from "./dto/create-element-filiere.dto";
import { UpdateElementFiliereDto } from "./dto/update-element-filiere.dto";
import { UpdateModuleWeightsDto } from "./dto/update-module-weights.dto";

@Injectable()
export class ElementFilieresService {
  private readonly logger = new Logger(ElementFilieresService.name);

  constructor(private prisma: PrismaService) {}

  async createOrUpdate(dto: CreateElementFiliereDto) {
    this.validatePercentage(dto.poids);

    // Validate relations
    const [element, filiere] = await Promise.all([
      this.prisma.element.findUnique({ where: { id_element: dto.element_id } }),
      this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
    ]);

    if (!element) {
      throw new BadRequestException(`Élément #${dto.element_id} introuvable`);
    }
    if (!filiere) {
      throw new BadRequestException(`Filière #${dto.filiere_id} introuvable`);
    }

    this.logger.log(
      `Upsert du poids de l'élément #${dto.element_id} pour la filière #${dto.filiere_id}`,
    );

    return this.prisma.elementFiliere.upsert({
      where: {
        element_id_filiere_id: {
          element_id: dto.element_id,
          filiere_id: dto.filiere_id,
        },
      },
      update: {
        poids: dto.poids ?? 100,
      },
      create: {
        element_id: dto.element_id,
        filiere_id: dto.filiere_id,
        poids: dto.poids ?? 100,
      },
    });
  }

  async findByFiliere(filiereId: number) {
    return this.prisma.elementFiliere.findMany({
      where: {
        filiere_id: filiereId,
      },
      include: {
        element: true,
      },
    });
  }

  async update(elementId: number, filiereId: number, dto: UpdateElementFiliereDto) {
    this.validatePercentage(dto.poids);

    const existing = await this.prisma.elementFiliere.findUnique({
      where: {
        element_id_filiere_id: {
          element_id: elementId,
          filiere_id: filiereId,
        },
      },
    });

    if (!existing) {
      throw new BadRequestException("Mapping introuvable.");
    }

    this.logger.log(
      `Mise à jour du poids pour l'élément #${elementId} dans la filière #${filiereId}`,
    );

    return this.prisma.elementFiliere.update({
      where: {
        element_id_filiere_id: {
          element_id: elementId,
          filiere_id: filiereId,
        },
      },
      data: {
        poids: dto.poids,
      },
    });
  }

  async updateModuleWeights(dto: UpdateModuleWeightsDto) {
    const total = dto.weights.reduce((sum, item) => sum + item.poids, 0);
    if (total !== 100) {
      throw new BadRequestException(`Le total des ponderations du module doit etre exactement 100%. Total actuel: ${total}%.`);
    }

    const elementIds = dto.weights.map((item) => item.element_id);
    const uniqueElementIds = new Set(elementIds);
    if (uniqueElementIds.size !== elementIds.length) {
      throw new BadRequestException("Un element est present plusieurs fois dans la liste des ponderations.");
    }

    const [filiere, moduleItem, elements, mappedElements] = await Promise.all([
      this.prisma.filiere.findUnique({ where: { id_filiere: dto.filiere_id } }),
      this.prisma.module.findUnique({ where: { id_module: dto.module_id } }),
      this.prisma.element.findMany({
        where: { id_element: { in: elementIds } },
        select: { id_element: true, module_id: true },
      }),
      this.prisma.elementFiliere.findMany({
        where: {
          filiere_id: dto.filiere_id,
          element: { module_id: dto.module_id },
        },
        select: { element_id: true },
      }),
    ]);

    if (!filiere) {
      throw new BadRequestException(`Filiere #${dto.filiere_id} introuvable`);
    }
    if (!moduleItem) {
      throw new BadRequestException(`Module #${dto.module_id} introuvable`);
    }
    if (elements.length !== elementIds.length) {
      throw new BadRequestException("Un ou plusieurs elements sont introuvables.");
    }
    if (elements.some((element) => element.module_id !== dto.module_id)) {
      throw new BadRequestException("Tous les elements doivent appartenir au module selectionne.");
    }

    const mappedIds = new Set(mappedElements.map((item) => item.element_id));
    if (mappedIds.size > 0) {
      const missingIds = [...mappedIds].filter((id) => !uniqueElementIds.has(id));
      if (missingIds.length > 0) {
        throw new BadRequestException("Toutes les ponderations des elements du module doivent etre envoyees ensemble.");
      }
    }

    this.logger.log(
      `Mise a jour des ponderations du module #${dto.module_id} pour la filiere #${dto.filiere_id}`,
    );

    return this.prisma.$transaction(
      dto.weights.map((weight) =>
        this.prisma.elementFiliere.upsert({
          where: {
            element_id_filiere_id: {
              element_id: weight.element_id,
              filiere_id: dto.filiere_id,
            },
          },
          update: { poids: weight.poids },
          create: {
            element_id: weight.element_id,
            filiere_id: dto.filiere_id,
            poids: weight.poids,
          },
        }),
      ),
    );
  }

  async remove(elementId: number, filiereId: number) {
    const existing = await this.prisma.elementFiliere.findUnique({
      where: {
        element_id_filiere_id: {
          element_id: elementId,
          filiere_id: filiereId,
        },
      },
    });

    if (!existing) {
      throw new BadRequestException("Mapping introuvable pour suppression.");
    }

    this.logger.log(
      `Suppression du mapping Élément #${elementId} - Filière #${filiereId}`,
    );

    return this.prisma.$transaction(async (tx) => {
      // An assignment only makes sense while its element is part of the
      // programme for the selected filiere. Remove its whole yearly series.
      const otherMappings = await tx.elementFiliere.count({
        where: {
          element_id: elementId,
          filiere_id: { not: filiereId },
        },
      });
      const assignmentWhere = otherMappings === 0
        ? {
            element_id: elementId,
            OR: [{ filiere_id: filiereId }, { filiere_id: null }],
          }
        : {
            element_id: elementId,
            filiere_id: filiereId,
          };
      const assignments = await tx.affectationEnseignant.findMany({
        where: assignmentWhere,
        select: { id_affectation: true },
      });
      const assignmentIds = assignments.map((assignment) => assignment.id_affectation);

      if (assignmentIds.length) {
        // Seance requires an assignment. Deleting it also keeps removed
        // elements out of calendars and teacher workspaces.
        await tx.seance.deleteMany({
          where: { affectation_id: { in: assignmentIds } },
        });
        await tx.affectationEnseignant.deleteMany({
          where: { id_affectation: { in: assignmentIds } },
        });
      }

      return tx.elementFiliere.delete({
        where: {
          element_id_filiere_id: {
            element_id: elementId,
            filiere_id: filiereId,
          },
        },
      });
    });
  }

  private validatePercentage(poids?: number) {
    if (poids === undefined) return;
    if (!Number.isInteger(poids) || poids < 0 || poids > 100) {
      throw new BadRequestException("La pondération doit être un pourcentage entre 0 et 100.");
    }
  }
}
