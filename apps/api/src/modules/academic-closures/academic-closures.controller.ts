import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../../prisma/prisma.service";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { RolesGuard } from "../../auth/guards/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { isNiveauCompatibleWithFiliereType } from "../../common/academic-cycle";
import { DeliberationsService } from "../deliberations/deliberations.service";

type ClosureTarget = "SEMESTRE" | "ANNEE" | "ECOLE";
type ClosureStatus = "EN_COURS" | "CLOTURE";

@ApiTags("Academic Closures")
@ApiBearerAuth()
@Controller("academic-closures")
@Roles("SUPER_ADMIN", "DIRECTEUR_PEDAGOGIQUE")
@UseGuards(JwtAuthGuard, RolesGuard)
export class AcademicClosuresController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly deliberationsService: DeliberationsService,
  ) {}

  @Get()
  @ApiOperation({ summary: "Lister les clotures academiques par formation, filiere et niveau" })
  @ApiResponse({ status: 200, description: "Etat des clotures." })
  async findAll(
    @Request() req: any,
    @Query("anneeId") anneeId?: string,
    @Query("ecoleId") ecoleId?: string,
    @Query("formationType") formationType?: string,
    @Query("filiereId") filiereId?: string,
    @Query("niveauId") niveauId?: string,
  ) {
    await this.ensureClosureTable();
    const parsedAnneeId = Number(anneeId || 0);
    const scopedEcoleId = this.getScopedEcoleId(req, ecoleId);
    const filters: Prisma.Sql[] = [];

    if (parsedAnneeId) filters.push(Prisma.sql`ac.annee_id = ${parsedAnneeId}`);
    if (scopedEcoleId) filters.push(Prisma.sql`ac.ecole_id = ${scopedEcoleId}`);
    if (formationType) filters.push(Prisma.sql`ac.formation_type = ${String(formationType).trim().toUpperCase()}`);
    if (filiereId) filters.push(Prisma.sql`ac.filiere_id = ${Number(filiereId)}`);
    if (niveauId) filters.push(Prisma.sql`ac.niveau_id = ${Number(niveauId)}`);

    const where = filters.length ? Prisma.sql`WHERE ${Prisma.join(filters, " AND ")}` : Prisma.empty;

    const rows = await this.prisma.$queryRaw<any[]>`
      SELECT
        ac.id_closure,
        ac.annee_id,
        ac.ecole_id,
        ac.formation_type,
        ac.filiere_id,
        ac.niveau_id,
        ac.target_type,
        ac.semestre,
        ac.statut,
        ac.note,
        ac.closed_by,
        ac.closed_at,
        ac.created_at,
        ac.updated_at,
        au.libelle AS annee_libelle,
        e.nom AS ecole_nom,
        f.nom AS filiere_nom,
        f.code AS filiere_code,
        n.nom AS niveau_nom,
        n.code AS niveau_code
      FROM "AcademicClosure" ac
      JOIN "AnneeUniversitaire" au ON au.id_annee = ac.annee_id
      LEFT JOIN "Ecole" e ON e.id_ecole = ac.ecole_id
      LEFT JOIN "Filiere" f ON f.id_filiere = ac.filiere_id
      LEFT JOIN "NiveauEtude" n ON n.id_niveau = ac.niveau_id
      ${where}
      ORDER BY ac.annee_id DESC, ac.formation_type ASC, f.nom ASC, n.code ASC, ac.target_type ASC, ac.semestre ASC
    `;

    return { data: rows };
  }

  @Post("semester")
  @ApiOperation({ summary: "Cloturer un semestre" })
  @ApiResponse({ status: 201, description: "Semestre cloture." })
  async closeSemester(@Request() req: any, @Body() body: any) {
    const anneeId = Number(body.annee_id);
    const ecoleId = this.getScopedEcoleId(req, body.ecole_id);
    const formationType = String(body.formation_type || "").trim().toUpperCase();
    const filiereId = Number(body.filiere_id || 0);
    const niveauId = Number(body.niveau_id || 0);
    const semestre = String(body.semestre || "").trim().toUpperCase();

    if (!anneeId || !formationType || !filiereId || !niveauId || !semestre) {
      throw new BadRequestException("Annee, type de formation, filiere, niveau et semestre requis.");
    }
    if (!/^S\d+$/.test(semestre)) {
      throw new BadRequestException("Semestre invalide.");
    }

    await this.assertYearExists(anneeId);
    await this.assertScopeExists(formationType, filiereId, niveauId, ecoleId);
    const closure = await this.upsertClosure({
      anneeId,
      ecoleId,
      formationType,
      filiereId,
      niveauId,
      targetType: "SEMESTRE",
      semestre,
      statut: "CLOTURE",
      note: body.note,
      userId: this.getUserId(req),
    });
    return { closure };
  }

  @Post("year/simulate")
  @ApiOperation({ summary: "Simuler la cloture annuelle sans modifier la base" })
  @ApiResponse({ status: 200, description: "Rapport de simulation." })
  async simulateYear(@Request() req: any, @Body() body: any) {
    const { anneeId, ecoleId, formationType, filiereId, niveauId, requiredSemesters } =
      this.parseYearClosureBody(req, body);

    await this.assertYearExists(anneeId);
    await this.assertScopeExists(formationType, filiereId, niveauId, ecoleId);
    await this.assertRequiredSemestersClosed(anneeId, ecoleId, formationType, filiereId, niveauId, requiredSemesters);

    const simulation = await this.deliberationsService.simulateAnnualProgression({
      anneeId,
      ecoleId,
      formationType,
      filiereId,
      niveauId,
      userId: this.getUserId(req),
    });

    return { simulation };
  }

  @Post("year")
  @ApiOperation({ summary: "Cloturer une annee universitaire" })
  @ApiResponse({ status: 201, description: "Annee universitaire cloturee." })
  async closeYear(@Request() req: any, @Body() body: any) {
    const { anneeId, ecoleId, formationType, filiereId, niveauId, requiredSemesters } =
      this.parseYearClosureBody(req, body);

    await this.assertYearExists(anneeId);
    await this.assertScopeExists(formationType, filiereId, niveauId, ecoleId);
    await this.assertRequiredSemestersClosed(anneeId, ecoleId, formationType, filiereId, niveauId, requiredSemesters);
    await this.ensureClosureTable();
    await this.deliberationsService.ensureProgressionTable();

    return this.prisma.$transaction(async (tx) => {
      const closure = await this.upsertClosure({
        anneeId,
        ecoleId,
        formationType,
        filiereId,
        niveauId,
        targetType: "ANNEE",
        semestre: null,
        statut: "CLOTURE",
        note: body.note,
        userId: this.getUserId(req),
      }, tx);

      const progression = await this.deliberationsService.processAnnualProgressionInTransaction({
        anneeId,
        ecoleId,
        formationType,
        filiereId,
        niveauId,
        userId: this.getUserId(req),
      }, tx);

      return { closure, progression };
    });
  }

  @Post("reopen")
  @ApiOperation({ summary: "Reouvrir une cloture academique" })
  @ApiResponse({ status: 200, description: "Cloture reouverte." })
  async reopen(@Request() req: any, @Body() body: any) {
    const anneeId = Number(body.annee_id);
    const ecoleId = this.getScopedEcoleId(req, body.ecole_id);
    const formationType = String(body.formation_type || "").trim().toUpperCase();
    const filiereId = Number(body.filiere_id || 0);
    const niveauId = Number(body.niveau_id || 0);
    const targetType = String(body.target_type || "").toUpperCase() as ClosureTarget;
    const semestre = body.semestre ? String(body.semestre).trim().toUpperCase() : null;

    if (!anneeId || !formationType || !filiereId || !niveauId || !["SEMESTRE", "ANNEE"].includes(targetType)) {
      throw new BadRequestException("Annee, type de formation, filiere, niveau et type de cloture requis.");
    }
    if (targetType === "SEMESTRE" && !semestre) {
      throw new BadRequestException("Semestre requis pour une reouverture de semestre.");
    }

    await this.assertYearExists(anneeId);
    await this.assertScopeExists(formationType, filiereId, niveauId, ecoleId);
    return this.upsertClosure({
      anneeId,
      ecoleId,
      formationType,
      filiereId,
      niveauId,
      targetType,
      semestre: targetType === "SEMESTRE" ? semestre : null,
      statut: "EN_COURS",
      note: body.note,
      userId: this.getUserId(req),
    });
  }

  @Post("school-year")
  @ApiOperation({ summary: "Cloturer l'annee universitaire pour toute une ecole" })
  @ApiResponse({ status: 201, description: "Annee universitaire cloturee pour l'ecole." })
  @Roles("SUPER_ADMIN")
  async closeSchoolYear(@Request() req: any, @Body() body: any) {
    const anneeId = Number(body.annee_id);
    const ecoleId = Number(body.ecole_id || 0);

    if (!anneeId || !ecoleId) {
      throw new BadRequestException("Annee et ecole requises.");
    }

    await this.assertYearExists(anneeId);
    await this.ensureClosureTable();

    const requiredScopes = await this.getRequiredSchoolScopes(ecoleId);
    if (!requiredScopes.length) {
      throw new BadRequestException("Aucune filiere/niveau actif trouve pour cette ecole.");
    }

    const annualClosures = await this.prisma.$queryRaw<Array<{ filiere_id: number; niveau_id: number }>>`
      SELECT filiere_id, niveau_id
      FROM "AcademicClosure"
      WHERE annee_id = ${anneeId}
        AND ecole_id = ${ecoleId}
        AND target_type = 'ANNEE'
        AND statut = 'CLOTURE'
        AND filiere_id IS NOT NULL
        AND niveau_id IS NOT NULL
    `;
    const closedSet = new Set(annualClosures.map((item) => `${item.filiere_id}:${item.niveau_id}`));
    const missing = requiredScopes.filter((scope) => !closedSet.has(`${scope.filiereId}:${scope.niveauId}`));

    if (missing.length) {
      const preview = missing
        .slice(0, 8)
        .map((scope) => `${scope.filiereNom} - ${scope.niveauNom}`)
        .join(", ");
      const suffix = missing.length > 8 ? `, +${missing.length - 8} autres` : "";
      throw new BadRequestException(`Impossible de cloturer l'ecole. Niveaux non clotures: ${preview}${suffix}.`);
    }

    return this.upsertClosure({
      anneeId,
      ecoleId,
      formationType: null,
      filiereId: null,
      niveauId: null,
      targetType: "ECOLE",
      semestre: null,
      statut: "CLOTURE",
      note: body.note,
      userId: this.getUserId(req),
    });
  }

  @Post("school-year/reopen")
  @ApiOperation({ summary: "Reouvrir la cloture annuelle d'une ecole" })
  @ApiResponse({ status: 200, description: "Cloture ecole reouverte." })
  @Roles("SUPER_ADMIN")
  async reopenSchoolYear(@Request() req: any, @Body() body: any) {
    const anneeId = Number(body.annee_id);
    const ecoleId = Number(body.ecole_id || 0);

    if (!anneeId || !ecoleId) {
      throw new BadRequestException("Annee et ecole requises.");
    }

    await this.assertYearExists(anneeId);
    return this.upsertClosure({
      anneeId,
      ecoleId,
      formationType: null,
      filiereId: null,
      niveauId: null,
      targetType: "ECOLE",
      semestre: null,
      statut: "EN_COURS",
      note: body.note,
      userId: this.getUserId(req),
    });
  }

  private getUserId(req: any) {
    return Number(req.user?.sub || req.user?.userId || req.user?.id_compte || 0) || null;
  }

  private getScopedEcoleId(req: any, requestedEcoleId?: any) {
    const isDirector = (req.user?.roles || []).includes("DIRECTEUR_PEDAGOGIQUE");
    if (isDirector) {
      const ecoleId = Number(req.user?.ecole_id || req.user?.ecole?.id_ecole || req.user?.ecole?.id || 0);
      if (!ecoleId) {
        throw new BadRequestException("Votre compte directeur n'est associe a aucune ecole.");
      }
      return ecoleId;
    }
    return requestedEcoleId ? Number(requestedEcoleId) : null;
  }

  private parseYearClosureBody(req: any, body: any) {
    const anneeId = Number(body.annee_id);
    const ecoleId = this.getScopedEcoleId(req, body.ecole_id);
    const formationType = String(body.formation_type || "").trim().toUpperCase();
    const filiereId = Number(body.filiere_id || 0);
    const niveauId = Number(body.niveau_id || 0);
    const requiredSemesters: string[] = Array.isArray(body.required_semesters)
      ? body.required_semesters.map((item: any) => String(item).trim().toUpperCase()).filter(Boolean)
      : ["S1", "S2"];

    if (!anneeId || !formationType || !filiereId || !niveauId) {
      throw new BadRequestException("Annee, type de formation, filiere et niveau requis.");
    }
    if (!requiredSemesters.length) {
      throw new BadRequestException("Au moins un semestre requis.");
    }

    return { anneeId, ecoleId, formationType, filiereId, niveauId, requiredSemesters };
  }

  private async assertRequiredSemestersClosed(
    anneeId: number,
    ecoleId: number | null,
    formationType: string,
    filiereId: number,
    niveauId: number,
    requiredSemesters: string[],
  ) {
    await this.ensureClosureTable();

    const closedRows = await this.prisma.$queryRaw<Array<{ semestre: string }>>`
      SELECT semestre
      FROM "AcademicClosure"
      WHERE annee_id = ${anneeId}
        AND COALESCE(ecole_id, 0) = COALESCE(${ecoleId}, 0)
        AND formation_type = ${formationType}
        AND filiere_id = ${filiereId}
        AND niveau_id = ${niveauId}
        AND target_type = 'SEMESTRE'
        AND statut = 'CLOTURE'
    `;
    const closedSet = new Set(closedRows.map((row) => row.semestre));
    const missing = requiredSemesters.filter((semestre) => !closedSet.has(semestre));
    if (missing.length) {
      throw new BadRequestException(`Impossible de cloturer l'annee. Semestres non clotures: ${missing.join(", ")}.`);
    }
  }

  private async assertYearExists(anneeId: number) {
    const annee = await this.prisma.anneeUniversitaire.findUnique({ where: { id_annee: anneeId } });
    if (!annee) {
      throw new BadRequestException(`Annee #${anneeId} introuvable.`);
    }
  }

  private async assertScopeExists(formationType: string, filiereId: number, niveauId: number, ecoleId: number | null) {
    const filiere = await this.prisma.filiere.findFirst({
      where: {
        id_filiere: filiereId,
        type: formationType as any,
        ...(ecoleId
          ? { departement: { ecole_id: ecoleId } }
          : {}),
      },
      select: { id_filiere: true },
    });
    if (!filiere) {
      throw new BadRequestException("La filiere ne correspond pas a l'ecole ou au type de formation.");
    }

    const niveau = await this.prisma.niveauEtude.findUnique({ where: { id_niveau: niveauId } });
    if (!niveau) {
      throw new BadRequestException("Niveau introuvable.");
    }
    if (!isNiveauCompatibleWithFiliereType(formationType, niveau)) {
      throw new BadRequestException("Le niveau ne correspond pas au type de formation de la filiere.");
    }
  }

  private async getRequiredSchoolScopes(ecoleId: number) {
    const [filieres, niveaux] = await Promise.all([
      this.prisma.filiere.findMany({
        where: {
          est_suspendue: false,
          departement: { ecole_id: ecoleId },
        },
        select: { id_filiere: true, nom: true, type: true },
        orderBy: { nom: "asc" },
      }),
      this.prisma.niveauEtude.findMany({
        select: { id_niveau: true, code: true, nom: true },
        orderBy: { code: "asc" },
      }),
    ]);

    return filieres.flatMap((filiere) =>
      niveaux
        .filter((niveau) => isNiveauCompatibleWithFiliereType(String(filiere.type), niveau))
        .map((niveau) => ({
          formationType: String(filiere.type),
          filiereId: filiere.id_filiere,
          filiereNom: filiere.nom,
          niveauId: niveau.id_niveau,
          niveauNom: niveau.nom,
        })),
    );
  }

  private async upsertClosure(input: {
    anneeId: number;
    ecoleId: number | null;
    formationType: string | null;
    filiereId: number | null;
    niveauId: number | null;
    targetType: ClosureTarget;
    semestre: string | null;
    statut: ClosureStatus;
    note?: string;
    userId: number | null;
  }, db: any = this.prisma) {
    await this.ensureClosureTable();
    const [existing] = await db.$queryRaw<Array<{ id_closure: number }>>`
      SELECT id_closure
      FROM "AcademicClosure"
      WHERE annee_id = ${input.anneeId}
        AND COALESCE(ecole_id, 0) = COALESCE(${input.ecoleId}, 0)
        AND COALESCE(formation_type, '') = COALESCE(${input.formationType}, '')
        AND COALESCE(filiere_id, 0) = COALESCE(${input.filiereId}, 0)
        AND COALESCE(niveau_id, 0) = COALESCE(${input.niveauId}, 0)
        AND target_type = ${input.targetType}
        AND COALESCE(semestre, '') = COALESCE(${input.semestre}, '')
      LIMIT 1
    `;

    if (existing) {
      const [updated] = await db.$queryRaw<any[]>`
        UPDATE "AcademicClosure"
        SET
          statut = ${input.statut},
          note = ${input.note || null},
          closed_by = ${input.userId},
          closed_at = ${input.statut === "CLOTURE" ? new Date() : null},
          updated_at = now()
        WHERE id_closure = ${existing.id_closure}
        RETURNING *
      `;
      return updated;
    }

    const [created] = await db.$queryRaw<any[]>`
      INSERT INTO "AcademicClosure"
        (annee_id, ecole_id, formation_type, filiere_id, niveau_id, target_type, semestre, statut, note, closed_by, closed_at, created_at, updated_at)
      VALUES
        (
          ${input.anneeId},
          ${input.ecoleId},
          ${input.formationType},
          ${input.filiereId},
          ${input.niveauId},
          ${input.targetType},
          ${input.semestre},
          ${input.statut},
          ${input.note || null},
          ${input.userId},
          ${input.statut === "CLOTURE" ? new Date() : null},
          now(),
          now()
        )
      RETURNING *
    `;
    return created;
  }

  private async ensureClosureTable() {
    await this.prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS "AcademicClosure" (
        id_closure SERIAL PRIMARY KEY,
        annee_id INTEGER NOT NULL REFERENCES "AnneeUniversitaire"(id_annee) ON DELETE CASCADE,
        ecole_id INTEGER NULL REFERENCES "Ecole"(id_ecole) ON DELETE SET NULL,
        formation_type TEXT NULL,
        filiere_id INTEGER NULL REFERENCES "Filiere"(id_filiere) ON DELETE SET NULL,
        niveau_id INTEGER NULL REFERENCES "NiveauEtude"(id_niveau) ON DELETE SET NULL,
        target_type TEXT NOT NULL,
        semestre TEXT NULL,
        statut TEXT NOT NULL DEFAULT 'EN_COURS',
        note TEXT NULL,
        closed_by INTEGER NULL,
        closed_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT now(),
        updated_at TIMESTAMP NOT NULL DEFAULT now()
      )
    `;
    await this.prisma.$executeRaw`
      ALTER TABLE "AcademicClosure"
      ADD COLUMN IF NOT EXISTS formation_type TEXT NULL,
      ADD COLUMN IF NOT EXISTS filiere_id INTEGER NULL REFERENCES "Filiere"(id_filiere) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS niveau_id INTEGER NULL REFERENCES "NiveauEtude"(id_niveau) ON DELETE SET NULL
    `;
    await this.prisma.$executeRaw`
      DROP INDEX IF EXISTS academic_closure_scope_idx
    `;
    await this.prisma.$executeRaw`
      CREATE UNIQUE INDEX IF NOT EXISTS academic_closure_scope_idx
      ON "AcademicClosure" (
        annee_id,
        COALESCE(ecole_id, 0),
        COALESCE(formation_type, ''),
        COALESCE(filiere_id, 0),
        COALESCE(niveau_id, 0),
        target_type,
        COALESCE(semestre, '')
      )
    `;
  }
}
