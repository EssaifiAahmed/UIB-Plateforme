import {
  Injectable,
  NotFoundException,
  Logger,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateModuleDto } from "./dto/create-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";

@Injectable()
export class ModulesService {
  private readonly logger = new Logger(ModulesService.name);

  constructor(private prisma: PrismaService) {}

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

  async create(dto: CreateModuleDto) {
    const existing = await this.prisma.module.findUnique({
      where: { code: dto.code },
    });

    if (existing) {
      throw new ConflictException(
        `Un module avec le code "${dto.code}" existe déjà.`,
      );
    }

    this.logger.log(`Création du module "${dto.code}"`);
    return this.prisma.module.create({ data: dto });
  }

  async findAll(page: number, limit: number, ecoleId?: number) {
    const skip = (page - 1) * limit;

    const whereClause = ecoleId
      ? {
          plans: {
            some: {
              filiere: {
                departement: {
                  ecole_id: ecoleId,
                },
              },
            },
          },
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.module.findMany({
        skip,
        take: limit,
        where: whereClause,
        orderBy: { id_module: "asc" },
        include: {
          _count: {
            select: { elements: true, plans: true },
          },
        },
      }),
      this.prisma.module.count({ where: whereClause }),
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

  async findAbsenceLimits(filters: {
    anneeId?: string | number;
    filiereId?: string | number;
    ecoleId?: string | number;
  }) {
    await this.ensureModuleAbsenceLimitTable();

    const anneeId = filters.anneeId ? Number(filters.anneeId) : undefined;
    const filiereId = filters.filiereId ? Number(filters.filiereId) : undefined;
    const ecoleId = filters.ecoleId ? Number(filters.ecoleId) : undefined;

    const where: any = {};
    if (Number.isFinite(anneeId)) where.annee_id = anneeId;
    if (Number.isFinite(filiereId)) where.filiere_id = filiereId;
    if (Number.isFinite(ecoleId)) {
      where.filiere = {
        departement: {
          ecole_id: ecoleId,
        },
      };
    }

    const plans = await this.prisma.planEtude.findMany({
      where,
      include: {
        annee: true,
        module: true,
        filiere: {
          include: {
            departement: true,
          },
        },
      },
      orderBy: [{ filiere_id: "asc" }, { semestre: "asc" }, { module_id: "asc" }],
    });

    const limitWhere: string[] = [];
    const params: number[] = [];
    if (Number.isFinite(anneeId)) {
      params.push(Number(anneeId));
      limitWhere.push(`annee_id = $${params.length}`);
    }
    if (Number.isFinite(filiereId)) {
      params.push(Number(filiereId));
      limitWhere.push(`filiere_id = $${params.length}`);
    }

    const limits = await this.prisma.$queryRawUnsafe<any[]>(
      `
        SELECT filiere_id, module_id, annee_id, max_absences, updated_at
        FROM "ModuleAbsenceLimit"
        ${limitWhere.length ? `WHERE ${limitWhere.join(" AND ")}` : ""}
      `,
      ...params,
    );

    const limitsByKey = new Map(
      limits.map((limit) => [
        `${limit.filiere_id}-${limit.module_id}-${limit.annee_id}`,
        limit,
      ]),
    );

    return {
      data: plans.map((plan) => {
        const limit = limitsByKey.get(
          `${plan.filiere_id}-${plan.module_id}-${plan.annee_id}`,
        );
        return {
          filiere_id: plan.filiere_id,
          module_id: plan.module_id,
          annee_id: plan.annee_id,
          semestre: plan.semestre,
          max_absences: Number(limit?.max_absences ?? 0),
          updated_at: limit?.updated_at || null,
          annee: plan.annee,
          filiere: plan.filiere,
          module: plan.module,
        };
      }),
    };
  }

  async updateAbsenceLimit(dto: {
    filiere_id?: number;
    module_id?: number;
    annee_id?: number;
    max_absences?: number;
  }) {
    await this.ensureModuleAbsenceLimitTable();

    const filiereId = Number(dto.filiere_id);
    const moduleId = Number(dto.module_id);
    const anneeId = Number(dto.annee_id);
    const maxAbsences = Number(dto.max_absences);

    if (
      !Number.isInteger(filiereId) ||
      !Number.isInteger(moduleId) ||
      !Number.isInteger(anneeId) ||
      !Number.isInteger(maxAbsences) ||
      maxAbsences < 0
    ) {
      throw new BadRequestException("Parametres de seuil d'absence invalides.");
    }

    const plan = await this.prisma.planEtude.findUnique({
      where: {
        filiere_id_module_id_annee_id: {
          filiere_id: filiereId,
          module_id: moduleId,
          annee_id: anneeId,
        },
      },
      include: {
        module: true,
        filiere: true,
        annee: true,
      },
    });

    if (!plan) {
      throw new BadRequestException(
        "Ce module n'est pas planifie pour cette filiere et cette annee universitaire.",
      );
    }

    await this.prisma.$executeRawUnsafe(
      `
        INSERT INTO "ModuleAbsenceLimit" (filiere_id, module_id, annee_id, max_absences, updated_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        ON CONFLICT (filiere_id, module_id, annee_id)
        DO UPDATE SET
          max_absences = EXCLUDED.max_absences,
          updated_at = CURRENT_TIMESTAMP
      `,
      filiereId,
      moduleId,
      anneeId,
      maxAbsences,
    );

    return {
      filiere_id: filiereId,
      module_id: moduleId,
      annee_id: anneeId,
      semestre: plan.semestre,
      max_absences: maxAbsences,
      filiere: plan.filiere,
      module: plan.module,
      annee: plan.annee,
    };
  }

  async findOne(id: number) {
    const moduleItem = await this.prisma.module.findUnique({
      where: { id_module: id },
      include: {
        elements: true,
      },
    });

    if (!moduleItem) {
      throw new NotFoundException(`Module #${id} introuvable`);
    }

    return moduleItem;
  }

  async update(id: number, dto: UpdateModuleDto) {
    await this.findOne(id);

    if (dto.code) {
      const existing = await this.prisma.module.findUnique({
        where: { code: dto.code },
      });
      if (existing && existing.id_module !== id) {
        throw new ConflictException(
          `Un module avec le code "${dto.code}" existe déjà.`,
        );
      }
    }

    this.logger.log(`Mise à jour du module #${id}`);
    return this.prisma.module.update({
      where: { id_module: id },
      data: dto,
    });
  }

  async remove(id: number) {
    const moduleItem = await this.findOne(id);

    this.logger.log(`Suppression du module #${id}`);

    const [plans, elements] = await Promise.all([
      this.prisma.planEtude.count({ where: { module_id: id } }),
      this.prisma.element.count({ where: { module_id: id } }),
    ]);

    if (plans > 0 || elements > 0) {
      return {
        ...moduleItem,
        detached: false,
        deleted: false,
        message:
          "Ce module est utilisé par des filières. Retirez-le depuis le plan d'études de la filière concernée.",
      };
    }

    return this.prisma.module.delete({ where: { id_module: id } });
  }
}
