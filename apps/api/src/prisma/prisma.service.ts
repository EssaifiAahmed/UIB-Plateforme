import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { CANONICAL_LEVELS_BY_TYPE } from "../common/academic-cycle";
import { ensureLearningGroupInfrastructure } from "../common/section-learning-groups";

/**
 * PrismaService extends the standard PrismaClient to integrate with NestJS's DI system.
 * It implements OnModuleInit to ensure the database connection is established when the application starts.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;

  constructor(configService: ConfigService) {
    // 1. A 'super' call must be the first statement in the constructor
    // We instantiate the 'pg' Pool and Prisma adapter inline
    const databaseUrl = configService.get<string>("DATABASE_URL");
    if (!databaseUrl) {
      throw new Error("DATABASE_URL environment variable is not set. Application cannot start.");
    }

    const pool = new Pool({ 
      connectionString: databaseUrl,
      keepAlive: true,
    });

    super({
      adapter: new PrismaPg(pool),
    });

    // Store reference so we can close the pool on shutdown
    this.pool = pool;
  }

  /**
   * Called once all modules have been initialized, but before listening for connections.
   * We establish the database connection early here.
   */
  async onModuleInit() {
    this.logger.log("Connecting to PostgreSQL database via Prisma...");
    try {
      await this.$connect();
      this.logger.log("Successfully connected to the database.");
      await this.ensureStudentPostBacColumns();
      await this.synchronizeImportedDataSequences();
      try {
        await this.ensureCanonicalStudyLevels();
      } catch (err: any) {
        this.logger.warn(`Could not ensure canonical study levels: ${err.message}`);
      }
      try {
        await this.ensureAffectationScopeColumns();
      } catch (err: any) {
        this.logger.warn(`Could not ensure teacher assignment scope columns: ${err.message}`);
      }
      try {
        await this.ensureNotificationScopeColumns();
      } catch (err: any) {
        this.logger.warn(`Could not ensure notification scope columns: ${err.message}`);
      }
      try {
        await this.ensureLearningGroupSchema();
      } catch (err: any) {
        this.logger.warn(`Could not ensure TD/TP group schema: ${err.message}`);
      }
      try {
        await this.ensureMinistereFiliereSchema();
      } catch (err: any) {
        this.logger.warn(`Could not ensure Ministere filiere accreditation schema: ${err.message}`);
      }
      try {
        await this.ensureMinistereInscriptionSchema();
      } catch (err: any) {
        this.logger.warn(`Could not ensure Ministere inscription schema: ${err.message}`);
      }
    } catch (err: any) {
      this.logger.error(`Database connection failed: ${err.message}`);
    }
  }

  /**
   * Called when the application is shutting down.
   * We close the database connection and the underlying pg Pool gracefully.
   */
  async onModuleDestroy() {
    this.logger.log("Disconnecting from PostgreSQL database...");
    await this.$disconnect();
    await this.pool.end();
    this.logger.log("Successfully disconnected.");
  }

  private async ensureCanonicalStudyLevels() {
    const levels = Object.values(CANONICAL_LEVELS_BY_TYPE).flat();

    await Promise.all(
      levels.map((level) =>
        this.niveauEtude.upsert({
          where: { code: level.code },
          update: {
            nom: level.nom,
            nb_semestres: 2,
          },
          create: {
            code: level.code,
            nom: level.nom,
            nb_semestres: 2,
          },
        }),
      ),
    );
  }

  private async ensureAffectationScopeColumns() {
    await this.$executeRawUnsafe(`
      ALTER TABLE "AffectationEnseignant"
        ADD COLUMN IF NOT EXISTS "filiere_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "niveau_id" INTEGER
    `);

    await this.$executeRawUnsafe(`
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

    await this.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "AffectationEnseignant_annee_id_filiere_id_niveau_id_idx"
      ON "AffectationEnseignant"("annee_id", "filiere_id", "niveau_id")
    `);
  }

  private async ensureNotificationScopeColumns() {
    await this.$executeRawUnsafe(`
      ALTER TABLE "Notification"
        ADD COLUMN IF NOT EXISTS "ecole_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "campus_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "filiere_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "groupe_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "etudiant_id" INTEGER,
        ADD COLUMN IF NOT EXISTS "cible" TEXT
    `);

    await this.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "Notification_scope_idx"
      ON "Notification"("ecole_id", "campus_id", "filiere_id", "etudiant_id")
    `);
  }

  private async ensureLearningGroupSchema() {
    await ensureLearningGroupInfrastructure(this);
    await this.$executeRawUnsafe('ALTER TABLE "Absence" ADD COLUMN IF NOT EXISTS "groupe_id" INTEGER');
    await this.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "Absence_groupe_id_idx" ON "Absence"("groupe_id")');
  }

  private async ensureMinistereFiliereSchema() {
    await this.$executeRawUnsafe(`ALTER TYPE "TypeFiliere" ADD VALUE IF NOT EXISTS 'DOCTORAT'`);
    await this.$executeRawUnsafe(`
      ALTER TABLE "Filiere"
        ADD COLUMN IF NOT EXISTS "code_ministere" TEXT,
        ADD COLUMN IF NOT EXISTS "diplome_ministere" TEXT,
        ADD COLUMN IF NOT EXISTS "annee_accreditation" INTEGER
    `);
    await this.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AccreditationFiliere" (
        "id_accreditation" SERIAL PRIMARY KEY,
        "filiere_id" INTEGER NOT NULL REFERENCES "Filiere"("id_filiere") ON DELETE CASCADE ON UPDATE CASCADE,
        "campus_id" INTEGER REFERENCES "Campus"("id_campus") ON DELETE SET NULL ON UPDATE CASCADE,
        "code_ministere" TEXT NOT NULL UNIQUE,
        "etablissement_ministere" TEXT NOT NULL,
        "diplome_ministere" TEXT NOT NULL,
        "intitule_ministere" TEXT NOT NULL,
        "duree_annees" INTEGER NOT NULL DEFAULT 3,
        "annee_accreditation" INTEGER NOT NULL,
        "est_active" BOOLEAN NOT NULL DEFAULT true
      )
    `);
    await this.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "AccreditationFiliere_filiere_id_campus_id_idx"
      ON "AccreditationFiliere"("filiere_id", "campus_id")
    `);
  }

  private async ensureMinistereInscriptionSchema() {
    await this.$executeRawUnsafe(`
      ALTER TABLE "Personne"
        ADD COLUMN IF NOT EXISTS "nom_arabe" TEXT,
        ADD COLUMN IF NOT EXISTS "prenom_arabe" TEXT,
        ADD COLUMN IF NOT EXISTS "lieu_naissance" TEXT,
        ADD COLUMN IF NOT EXISTS "handicap" TEXT NOT NULL DEFAULT 'N',
        ADD COLUMN IF NOT EXISTS "fonctionnaire" TEXT NOT NULL DEFAULT 'N'
    `);
    await this.$executeRawUnsafe(`
      ALTER TABLE "DossierCandidature"
        ADD COLUMN IF NOT EXISTS "diplome_acces" TEXT,
        ADD COLUMN IF NOT EXISTS "bac_serie" TEXT,
        ADD COLUMN IF NOT EXISTS "bac_annee" TEXT,
        ADD COLUMN IF NOT EXISTS "mention_acces" TEXT,
        ADD COLUMN IF NOT EXISTS "lieu_obtention_diplome" TEXT,
        ADD COLUMN IF NOT EXISTS "annee_dernier_diplome" TEXT,
        ADD COLUMN IF NOT EXISTS "ecole_dernier_diplome" TEXT
    `);
    await this.$executeRawUnsafe(`
      ALTER TABLE "Etudiant"
        ADD COLUMN IF NOT EXISTS "bac_annee_ministere" TEXT,
        ADD COLUMN IF NOT EXISTS "lieu_obtention_diplome" TEXT,
        ADD COLUMN IF NOT EXISTS "annee_dernier_diplome" TEXT,
        ADD COLUMN IF NOT EXISTS "ecole_dernier_diplome" TEXT,
        ADD COLUMN IF NOT EXISTS "handicap" TEXT NOT NULL DEFAULT 'N',
        ADD COLUMN IF NOT EXISTS "fonctionnaire" TEXT NOT NULL DEFAULT 'N',
        ADD COLUMN IF NOT EXISTS "resident" TEXT NOT NULL DEFAULT 'N',
        ADD COLUMN IF NOT EXISTS "est_en_mobilite" TEXT NOT NULL DEFAULT 'N',
        ADD COLUMN IF NOT EXISTS "situation_etudiant" TEXT NOT NULL DEFAULT 'N',
        ADD COLUMN IF NOT EXISTS "premiere_annee_etablissement" TEXT
    `);
    await this.$executeRawUnsafe(`DROP INDEX IF EXISTS "Etudiant_code_massar_key"`);
    await this.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "Etudiant_code_massar_maroc_unique"
      ON "Etudiant"("code_massar")
      WHERE "code_massar" IS NOT NULL AND "code_massar" <> 'be'
    `);
    await this.$executeRawUnsafe(`
      ALTER TABLE "VoeuCandidature"
        ADD COLUMN IF NOT EXISTS "campus_id" INTEGER REFERENCES "Campus"("id_campus") ON DELETE SET NULL ON UPDATE CASCADE
    `);
    await this.$executeRawUnsafe(`DROP INDEX IF EXISTS "VoeuCandidature_dossier_id_filiere_id_key"`);
    await this.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "VoeuCandidature_dossier_id_campus_id_filiere_id_key"
      ON "VoeuCandidature"("dossier_id", "campus_id", "filiere_id")
    `);
  }

  private async ensureStudentPostBacColumns() {
    await this.$executeRawUnsafe(`
      ALTER TABLE "Etudiant"
        ADD COLUMN IF NOT EXISTS "bac2_diploma_type" TEXT,
        ADD COLUMN IF NOT EXISTS "bac2_field" TEXT,
        ADD COLUMN IF NOT EXISTS "bac3_diploma_type" TEXT,
        ADD COLUMN IF NOT EXISTS "bac3_field" TEXT,
        ADD COLUMN IF NOT EXISTS "notes_s1" DECIMAL(4, 2),
        ADD COLUMN IF NOT EXISTS "notes_s2" DECIMAL(4, 2),
        ADD COLUMN IF NOT EXISTS "notes_s3" DECIMAL(4, 2),
        ADD COLUMN IF NOT EXISTS "notes_s4" DECIMAL(4, 2),
        ADD COLUMN IF NOT EXISTS "notes_s5" DECIMAL(4, 2),
        ADD COLUMN IF NOT EXISTS "notes_s6" DECIMAL(4, 2)
    `);
    this.logger.log("Student post-baccalaureate columns are available.");
  }

  private async synchronizeImportedDataSequences() {
    const sequences = [
      { table: "AuditLog", column: "id_audit" },
      { table: "DemandeDocument", column: "id_demande" },
      { table: "DocumentOfficiel", column: "id_document" },
      { table: "DossierFinancier", column: "id_dossier" },
      { table: "Paiement", column: "id_paiement" },
    ];

    for (const { table, column } of sequences) {
      try {
        await this.$executeRawUnsafe(`
          SELECT setval(
            pg_get_serial_sequence('"${table}"', '${column}'),
            COALESCE((SELECT MAX("${column}") FROM "${table}"), 0) + 1,
            false
          )
        `);
      } catch (err: any) {
        this.logger.warn(`Could not synchronize ${table}.${column}: ${err.message}`);
      }
    }

    this.logger.log("Database sequences synchronized with imported data.");
  }
}
