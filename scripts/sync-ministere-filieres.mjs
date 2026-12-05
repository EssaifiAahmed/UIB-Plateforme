#!/usr/bin/env node
/**
 * Synchronise de façon non-destructive la hiérarchie institutionnelle complète :
 *   Campus -> EcoleCampus -> Ecole / Faculté -> Departement -> Filiere -> AccreditationFiliere
 * à partir des 69 accréditations officielles de docs/nomenclatures/filières_accréditées.xlsx :
 *   - Campus Mohammedia :
 *       1) SupTech Santé (ECOLE)
 *       2) SupTech Environnement (ECOLE)
 *       3) SupTech Sciences Informatiques (ECOLE)
 *   - Campus Essaouira :
 *       1) SupTech Santé — Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira (ECOLE, 7 filières)
 *       2) Faculté des Métiers de la Santé – Essaouira (FACULTE, 3 filières)
 *
 * Préserve à 100% les id_filiere, codes internes, PlanEtude, InscriptionAnnuelle et VoeuCandidature existants.
 *
 * Commande : node scripts/sync-ministere-filieres.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const require = createRequire(path.join(ROOT_DIR, "apps", "api", "package.json"));
const { Client } = require("pg");
const dotenv = require("dotenv");

for (const envRel of ["apps/api/.env.development", "apps/api/.env"]) {
  const full = path.join(ROOT_DIR, envRel);
  if (fs.existsSync(full)) {
    dotenv.config({ path: full });
    break;
  }
}

if (!process.env.DATABASE_URL) {
  console.error("ERREUR : DATABASE_URL introuvable dans apps/api/.env.development ou .env");
  process.exit(1);
}

const nomenclaturesPath = path.join(
  ROOT_DIR,
  "apps",
  "api",
  "src",
  "common",
  "nomenclatures",
  "ministere-nomenclatures.ts",
);
const tsSource = fs.readFileSync(nomenclaturesPath, "utf8");
const matchAcc = /export const FILIERES_ACCREDITEES_MINISTERE[^=]*=\s*(\[[\s\S]*?\]);/.exec(tsSource);
if (!matchAcc) {
  throw new Error("Impossible de lire FILIERES_ACCREDITEES_MINISTERE. Exécutez d'abord generate-nomenclatures.mjs.");
}
const ACCREDITATIONS = JSON.parse(matchAcc[1]);

const FACULTE_ESSAOUIRA_NOM = "Faculté des Métiers de la Santé – Essaouira";
const FACULTE_ESSAOUIRA_DEPT_CODE = "FMS-SANTE";
const FACULTE_ESSAOUIRA_DEPT_NOM = "Métiers de la Santé";

/**
 * Filières à garantir en base (nouvelles filières Mohammedia + 3 licences propres à la Faculté d'Essaouira)
 */
const NEW_FILIERES_TO_ENSURE = [
  // SupTech Santé Mohammedia (STS-SANTE)
  {
    deptCode: "STS-SANTE",
    code: "STS-L-STPB",
    nom: "Sciences et Technologies Pharmaceutiques et Biomédicales",
    type: "LICENCE",
    duree_annees: 3,
    est_suspendue: false,
  },
  {
    deptCode: "STS-SANTE",
    code: "STS-L-MBIS",
    nom: "Management et Business International du Sport",
    type: "LICENCE",
    duree_annees: 3,
    est_suspendue: false,
  },
  {
    deptCode: "STS-SANTE",
    code: "STS-ING-GIICP",
    nom: "Génie Industriel des Industries Cosmétiques et Pharmaceutiques",
    type: "CYCLE_INGENIEUR",
    duree_annees: 3,
    est_suspendue: false,
  },
  {
    deptCode: "STS-SANTE",
    code: "STS-M-SICAF",
    nom: "Systèmes d’information en Contrôle, Audit et Finance",
    type: "MASTER",
    duree_annees: 2,
    est_suspendue: false,
  },
  {
    deptCode: "STS-SANTE",
    code: "STS-DOC-SS",
    nom: "Sciences de la Santé",
    type: "DOCTORAT",
    duree_annees: 3,
    est_suspendue: false,
  },
  {
    deptCode: "STS-SANTE",
    code: "STS-DOC-MAS",
    nom: "Management Appliqué à la Santé",
    type: "DOCTORAT",
    duree_annees: 3,
    est_suspendue: false,
  },

  // Faculté des Métiers de la Santé – Essaouira (FMS-SANTE)
  {
    deptCode: FACULTE_ESSAOUIRA_DEPT_CODE,
    code: "FMS-L-LIAR",
    nom: "Infirmerie en Anesthésie et Réanimation",
    type: "LICENCE",
    duree_annees: 3,
    est_suspendue: false,
    copyPlanFromCode: "STS-L-LIAR",
  },
  {
    deptCode: FACULTE_ESSAOUIRA_DEPT_CODE,
    code: "FMS-L-LIP",
    nom: "Infirmier Polyvalent",
    type: "LICENCE",
    duree_annees: 3,
    est_suspendue: false,
    copyPlanFromCode: "STS-L-LIP",
  },
  {
    deptCode: FACULTE_ESSAOUIRA_DEPT_CODE,
    code: "FMS-L-LBM",
    nom: "Techniques de Laboratoire de Biologie Médicale",
    type: "LICENCE",
    duree_annees: 3,
    est_suspendue: false,
    copyPlanFromCode: "STS-L-LBM",
  },

  // SupTech Environnement Mohammedia (STE-ENV)
  {
    deptCode: "STE-ENV",
    code: "STE-L-MSP",
    nom: "Métiers Subaquatiques et Plongée Sous-Marine (Tronc commun)",
    type: "LICENCE",
    duree_annees: 3,
    est_suspendue: true,
  },
  {
    deptCode: "STE-ENV",
    code: "STE-M-GEAAH",
    nom: "Génie de l'Eau, de l'Assainissement et des Aménagements Hydroagricoles",
    type: "MASTER",
    duree_annees: 2,
    est_suspendue: false,
  },
  {
    deptCode: "STE-ENV",
    code: "STE-M-MPMMI",
    nom: "Management de la Production, de la maintenance et des méthodes industrielles",
    type: "MASTER",
    duree_annees: 2,
    est_suspendue: false,
  },
  {
    deptCode: "STE-ENV",
    code: "STE-M-MQSE",
    nom: "Management de la qualité, sécurité et environnement",
    type: "MASTER",
    duree_annees: 2,
    est_suspendue: false,
  },
  {
    deptCode: "STE-ENV",
    code: "STE-DOC-SI",
    nom: "Sciences de l’Ingénieur",
    type: "DOCTORAT",
    duree_annees: 3,
    est_suspendue: false,
  },
];

/**
 * Correspondance exacte des 69 accréditations du Ministère :
 * - Campus Mohammedia : SSI-INFO (8), STE-ENV (19), STS-SANTE Mohammedia (31)
 * - Campus Essaouira  : STS-SANTE Essaouira (8 codes -> 7 filières), FMS-SANTE Essaouira (3 codes -> 3 filières)
 */
const MINISTRY_CODE_MAP = {
  // === SSI-INFO Mohammedia (8) ===
  "395084X": { internalCode: "SSI-PREPA", campusVille: "Mohammedia", isPrimary: true },
  "326870X": { internalCode: "SSI-GI-SI", campusVille: "Mohammedia", isPrimary: true },
  "329239L": { internalCode: "SSI-GI-CYBER", campusVille: "Mohammedia", isPrimary: true },
  "338161L": { internalCode: "SSI-L-TDIA", campusVille: "Mohammedia", isPrimary: true },
  "305783O": { internalCode: "SSI-L-MIAGE", campusVille: "Mohammedia", isPrimary: true },
  "303358P": { internalCode: "SSI-L-CYBER", campusVille: "Mohammedia", isPrimary: true },
  "347616P": { internalCode: "SSI-M-IASD", campusVille: "Mohammedia", isPrimary: true },
  "324669P": { internalCode: "SSI-M-CYBER", campusVille: "Mohammedia", isPrimary: true },

  // === STE-ENV Mohammedia (19) ===
  "310002W": { internalCode: "STE-PREPA", campusVille: "Mohammedia", isPrimary: true },
  "315375Y": { internalCode: "STE-PREPA", campusVille: "Mohammedia", isPrimary: false },
  "398915Q": { internalCode: "STE-L-GASTEA", campusVille: "Mohammedia", isPrimary: true },
  "314339T": { internalCode: "STE-L-QHSE", campusVille: "Mohammedia", isPrimary: true },
  "355356O": { internalCode: "STE-L-TER", campusVille: "Mohammedia", isPrimary: true },
  "346468C": { internalCode: "STE-L-GILVH", campusVille: "Mohammedia", isPrimary: true },
  "356348Y": { internalCode: "STE-L-MSP", campusVille: "Mohammedia", isPrimary: true },
  "356348Y_4769457": { internalCode: "STE-L-MSP-PI", campusVille: "Mohammedia", isPrimary: true },
  "356348Y_4769458": { internalCode: "STE-L-MSP-TPO", campusVille: "Mohammedia", isPrimary: true },
  "395586A": { internalCode: "STE-L-GPRR", campusVille: "Mohammedia", isPrimary: true },
  "337167C": { internalCode: "STE-L-SASG", campusVille: "Mohammedia", isPrimary: true },
  "389942Q": { internalCode: "STE-ING-GEE", campusVille: "Mohammedia", isPrimary: true },
  "368558Q": { internalCode: "STE-ING-GDSE", campusVille: "Mohammedia", isPrimary: true },
  "337824X": { internalCode: "STE-M-SILLPL", campusVille: "Mohammedia", isPrimary: true },
  "374527D": { internalCode: "STE-M-IMSI", campusVille: "Mohammedia", isPrimary: true },
  "374527D_8516570": { internalCode: "STE-M-MPMMI", campusVille: "Mohammedia", isPrimary: true },
  "374527D_8516571": { internalCode: "STE-M-MQSE", campusVille: "Mohammedia", isPrimary: true },
  "366603Y": { internalCode: "STE-M-GEAAH", campusVille: "Mohammedia", isPrimary: true },
  "362270M": { internalCode: "STE-DOC-SI", campusVille: "Mohammedia", isPrimary: true },

  // === STS-SANTE Mohammedia (31) ===
  "362989E": { internalCode: "STS-PREPA", campusVille: "Mohammedia", isPrimary: true },
  "351586I": { internalCode: "STS-ING-GDIAS", campusVille: "Mohammedia", isPrimary: true },
  "316653O": { internalCode: "STS-ING-GDIAS", campusVille: "Mohammedia", isPrimary: false },
  "382222N": { internalCode: "STS-ING-GBM", campusVille: "Mohammedia", isPrimary: true },
  "350572M": { internalCode: "STS-ING-GBM", campusVille: "Mohammedia", isPrimary: false },
  "392673I": { internalCode: "STS-ING-GBT", campusVille: "Mohammedia", isPrimary: true },
  "381924G": { internalCode: "STS-ING-GIICP", campusVille: "Mohammedia", isPrimary: true },
  "310525C": { internalCode: "STS-L-LGIH", campusVille: "Mohammedia", isPrimary: true },
  "314726B": { internalCode: "STS-L-LBM", campusVille: "Mohammedia", isPrimary: true },
  "352326B": { internalCode: "STS-L-LIAR", campusVille: "Mohammedia", isPrimary: true },
  "372979C": { internalCode: "STS-L-LIAR", campusVille: "Mohammedia", isPrimary: false },
  "305021T": { internalCode: "STS-L-LIDSED", campusVille: "Mohammedia", isPrimary: true },
  "311582W": { internalCode: "STS-L-LIFDM", campusVille: "Mohammedia", isPrimary: true },
  "371362C": { internalCode: "STS-L-LIIBO", campusVille: "Mohammedia", isPrimary: true },
  "353964J": { internalCode: "STS-L-LIIBO", campusVille: "Mohammedia", isPrimary: false },
  "307932T": { internalCode: "STS-L-LIP", campusVille: "Mohammedia", isPrimary: true },
  "344684H": { internalCode: "STS-L-LIP", campusVille: "Mohammedia", isPrimary: false },
  "335698H": { internalCode: "STS-L-LMMDSS", campusVille: "Mohammedia", isPrimary: true },
  "370485N": { internalCode: "STS-L-LSG", campusVille: "Mohammedia", isPrimary: true },
  "346322H": { internalCode: "STS-L-MM", campusVille: "Mohammedia", isPrimary: true },
  "325571Z": { internalCode: "STS-L-STPB", campusVille: "Mohammedia", isPrimary: true },
  "368198B": { internalCode: "STS-L-MBIS", campusVille: "Mohammedia", isPrimary: true },
  "333941A": { internalCode: "STS-M-MDMAR", campusVille: "Mohammedia", isPrimary: true },
  "346873O": { internalCode: "STS-M-MDMAR", campusVille: "Mohammedia", isPrimary: false },
  "378489N": { internalCode: "STS-M-MEMT", campusVille: "Mohammedia", isPrimary: true },
  "305327D": { internalCode: "STS-M-MEMT", campusVille: "Mohammedia", isPrimary: false },
  "362755V": { internalCode: "STS-M-MMBG", campusVille: "Mohammedia", isPrimary: true },
  "304757C": { internalCode: "STS-M-MMBG", campusVille: "Mohammedia", isPrimary: false },
  "388653S": { internalCode: "STS-M-SICAF", campusVille: "Mohammedia", isPrimary: true },
  "324451X": { internalCode: "STS-DOC-SS", campusVille: "Mohammedia", isPrimary: true },
  "370427H": { internalCode: "STS-DOC-MAS", campusVille: "Mohammedia", isPrimary: true },

  // === Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira -> STS-SANTE Essaouira (8 codes / 7 filières) ===
  "366902G": { internalCode: "STS-PREPA", campusVille: "Essaouira", isPrimary: false },
  "390990N": { internalCode: "STS-PREPA", campusVille: "Essaouira", isPrimary: false },
  "317327I": { internalCode: "STS-ING-GDIAS", campusVille: "Essaouira", isPrimary: false },
  "350168U": { internalCode: "STS-ING-GBM", campusVille: "Essaouira", isPrimary: false },
  "381014H": { internalCode: "STS-L-LGIH", campusVille: "Essaouira", isPrimary: false },
  "371655Z": { internalCode: "STS-L-LIDSED", campusVille: "Essaouira", isPrimary: false },
  "307570D": { internalCode: "STS-L-LSG", campusVille: "Essaouira", isPrimary: false },
  "363879Y": { internalCode: "STS-L-MM", campusVille: "Essaouira", isPrimary: false },

  // === Faculté des Métiers de la Santé – Essaouira -> FMS-SANTE Essaouira (3 codes / 3 filières) ===
  "368322U": { internalCode: "FMS-L-LIAR", campusVille: "Essaouira", isPrimary: true },
  "370010A": { internalCode: "FMS-L-LIP", campusVille: "Essaouira", isPrimary: true },
  "384474L": { internalCode: "FMS-L-LBM", campusVille: "Essaouira", isPrimary: true },
};

async function syncSequence(client, table, column) {
  await client.query(`
    SELECT setval(
      pg_get_serial_sequence('"${table}"', '${column}'),
      COALESCE((SELECT MAX("${column}") FROM "${table}"), 0) + 1,
      false
    );
  `);
}

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    await client.query(`ALTER TYPE "TypeFiliere" ADD VALUE IF NOT EXISTS 'DOCTORAT';`);

    await client.query("BEGIN");

    await client.query(`
      ALTER TABLE "Filiere"
        ADD COLUMN IF NOT EXISTS "code_ministere" TEXT,
        ADD COLUMN IF NOT EXISTS "diplome_ministere" TEXT,
        ADD COLUMN IF NOT EXISTS "annee_accreditation" INTEGER;

      CREATE INDEX IF NOT EXISTS "Filiere_code_ministere_idx" ON "Filiere"("code_ministere");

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
      );

      CREATE INDEX IF NOT EXISTS "AccreditationFiliere_filiere_id_campus_id_idx"
        ON "AccreditationFiliere"("filiere_id", "campus_id");
    `);

    await syncSequence(client, "Ecole", "id_ecole");
    await syncSequence(client, "Departement", "id_departement");
    await syncSequence(client, "Filiere", "id_filiere");

    // 1. Récupérer ou créer l'université et les 2 campus
    let { rows: univRows } = await client.query(`SELECT id_univ FROM "Universite" ORDER BY id_univ LIMIT 1`);
    let universiteId = univRows[0]?.id_univ;
    if (!universiteId) {
      const insertedUniv = await client.query(
        `INSERT INTO "Universite" ("nom_complet", "acronyme", "statut")
         VALUES ('Université Internationale de Bleu', 'UIB', 'SEMI_PUBLIC'::"StatutUniv")
         RETURNING id_univ`,
      );
      universiteId = insertedUniv.rows[0].id_univ;
    }

    await syncSequence(client, "Campus", "id_campus");
    let { rows: campusRows } = await client.query(`SELECT id_campus, nom, ville FROM "Campus"`);
    const findCampusId = (villeTarget) => {
      const target = villeTarget.toLowerCase();
      const found = campusRows.find(
        (c) =>
          (c.ville || "").toLowerCase().includes(target) ||
          (c.nom || "").toLowerCase().includes(target),
      );
      return found ? found.id_campus : null;
    };
    const ensureCampusId = async (nom, ville, code) => {
      const existingId = findCampusId(ville);
      if (existingId) return existingId;
      const inserted = await client.query(
        `INSERT INTO "Campus" ("universite_id", "nom", "ville", "code")
         VALUES ($1, $2, $3, $4)
         RETURNING id_campus, nom, ville`,
        [universiteId, nom, ville, code],
      );
      campusRows.push(inserted.rows[0]);
      return inserted.rows[0].id_campus;
    };
    const mohammediaCampusId = await ensureCampusId("Campus Mohammedia", "Mohammedia", "MOHAMMEDIA");
    const essaouiraCampusId = await ensureCampusId("Campus Essaouira", "Essaouira", "ESSAOUIRA");

    // 2. Créer ou récupérer la "Faculté des Métiers de la Santé – Essaouira" (type FACULTE)
    let faculteEssaouiraId;
    const existingFac = await client.query(
      `SELECT id_ecole FROM "Ecole" WHERE LOWER(nom) LIKE '%métiers de la santé%' OR LOWER(nom) LIKE '%metiers de la sante%' LIMIT 1`,
    );
    if (existingFac.rowCount > 0) {
      faculteEssaouiraId = existingFac.rows[0].id_ecole;
      await client.query(
        `UPDATE "Ecole" SET nom = $1, type = 'FACULTE'::"TypeEcole", est_suspendue = false WHERE id_ecole = $2`,
        [FACULTE_ESSAOUIRA_NOM, faculteEssaouiraId],
      );
    } else {
      const insertedFac = await client.query(
        `INSERT INTO "Ecole" ("universite_id", "nom", "type", "est_suspendue")
         VALUES ($1, $2, 'FACULTE'::"TypeEcole", false)
         RETURNING id_ecole`,
        [universiteId, FACULTE_ESSAOUIRA_NOM],
      );
      faculteEssaouiraId = insertedFac.rows[0].id_ecole;
    }

    // Créer ou récupérer son département FMS-SANTE
    const existingFmsDept = await client.query(
      `SELECT id_departement FROM "Departement" WHERE code = $1 LIMIT 1`,
      [FACULTE_ESSAOUIRA_DEPT_CODE],
    );
    let fmsDeptId;
    if (existingFmsDept.rowCount > 0) {
      fmsDeptId = existingFmsDept.rows[0].id_departement;
      await client.query(
        `UPDATE "Departement" SET ecole_id = $1, nom = $2 WHERE id_departement = $3`,
        [faculteEssaouiraId, FACULTE_ESSAOUIRA_DEPT_NOM, fmsDeptId],
      );
    } else {
      const insertedDept = await client.query(
        `INSERT INTO "Departement" ("ecole_id", "nom", "code")
         VALUES ($1, $2, $3)
         RETURNING id_departement`,
        [faculteEssaouiraId, FACULTE_ESSAOUIRA_DEPT_NOM, FACULTE_ESSAOUIRA_DEPT_CODE],
      );
      fmsDeptId = insertedDept.rows[0].id_departement;
    }

    // 3. Garantir l'existence des 3 écoles/départements principaux (si base démo sans seeds Word)
    const ensureSchoolAndDept = async ({ ecoleNom, deptCode, deptNom }) => {
      const existingDept = await client.query(
        `SELECT d.id_departement, d.code, d.ecole_id, e.nom AS ecole_nom
         FROM "Departement" d
         JOIN "Ecole" e ON e.id_ecole = d.ecole_id
         WHERE d.code = $1
         LIMIT 1`,
        [deptCode],
      );
      if (existingDept.rowCount > 0) return existingDept.rows[0];

      const existingEcole = await client.query(
        `SELECT id_ecole, nom FROM "Ecole" WHERE LOWER(nom) = LOWER($1) LIMIT 1`,
        [ecoleNom],
      );
      let ecoleId = existingEcole.rows[0]?.id_ecole;
      if (!ecoleId) {
        const insertedEcole = await client.query(
          `INSERT INTO "Ecole" ("universite_id", "nom", "type", "est_suspendue")
           VALUES ($1, $2, 'ECOLE'::"TypeEcole", false)
           RETURNING id_ecole`,
          [universiteId, ecoleNom],
        );
        ecoleId = insertedEcole.rows[0].id_ecole;
      }

      const insertedDept = await client.query(
        `INSERT INTO "Departement" ("ecole_id", "nom", "code")
         VALUES ($1, $2, $3)
         RETURNING id_departement, code, ecole_id`,
        [ecoleId, deptNom, deptCode],
      );
      return { ...insertedDept.rows[0], ecole_nom: ecoleNom };
    };

    const stsDept = await ensureSchoolAndDept({
      ecoleNom: "SupTech Santé",
      deptCode: "STS-SANTE",
      deptNom: "Génie Biomédical et Santé",
    });
    const steDept = await ensureSchoolAndDept({
      ecoleNom: "SupTech Environnement",
      deptCode: "STE-ENV",
      deptNom: "Environnement et Énergies",
    });
    const ssiDept = await ensureSchoolAndDept({
      ecoleNom: "SupTech Sciences Informatiques",
      deptCode: "SSI-INFO",
      deptNom: "Sciences Informatiques",
    });
    const fmsDept = {
      id_departement: fmsDeptId,
      code: FACULTE_ESSAOUIRA_DEPT_CODE,
      ecole_id: faculteEssaouiraId,
      ecole_nom: FACULTE_ESSAOUIRA_NOM,
    };
    const deptByCode = new Map([
      [stsDept.code, stsDept],
      [steDept.code, steDept],
      [ssiDept.code, ssiDept],
      [fmsDept.code, fmsDept],
    ]);

    // Retirer tout rattachement erroné sur Essaouira (ex: SupTech Environnement ou Info) et sur Mohammedia (Faculté d'Essaouira)
    if (steDept) {
      await client.query(
        `DELETE FROM "EcoleCampus" WHERE ecole_id = $1 AND campus_id = $2`,
        [steDept.ecole_id, essaouiraCampusId],
      );
      await client.query(
        `DELETE FROM "DepartementCampus" WHERE departement_id = $1 AND campus_id = $2`,
        [steDept.id_departement, essaouiraCampusId],
      );
    }
    if (ssiDept) {
      await client.query(
        `DELETE FROM "EcoleCampus" WHERE ecole_id = $1 AND campus_id = $2`,
        [ssiDept.ecole_id, essaouiraCampusId],
      );
      await client.query(
        `DELETE FROM "DepartementCampus" WHERE departement_id = $1 AND campus_id = $2`,
        [ssiDept.id_departement, essaouiraCampusId],
      );
    }
    await client.query(
      `DELETE FROM "EcoleCampus" WHERE ecole_id = $1 AND campus_id = $2`,
      [faculteEssaouiraId, mohammediaCampusId],
    );
    await client.query(
      `DELETE FROM "DepartementCampus" WHERE departement_id = $1 AND campus_id = $2`,
      [fmsDeptId, mohammediaCampusId],
    );

    // Garantir les liens exacts EcoleCampus et DepartementCampus
    const expectedEcoleCampusPairs = [
      [stsDept.ecole_id, mohammediaCampusId],
      [steDept.ecole_id, mohammediaCampusId],
      [ssiDept.ecole_id, mohammediaCampusId],
      [stsDept.ecole_id, essaouiraCampusId],
      [fmsDept.ecole_id, essaouiraCampusId],
    ];
    for (const [ecoleId, campusId] of expectedEcoleCampusPairs) {
      await client.query(
        `INSERT INTO "EcoleCampus" ("ecole_id", "campus_id") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [ecoleId, campusId],
      );
    }

    const expectedDeptCampusPairs = [
      [stsDept.id_departement, mohammediaCampusId],
      [steDept.id_departement, mohammediaCampusId],
      [ssiDept.id_departement, mohammediaCampusId],
      [stsDept.id_departement, essaouiraCampusId],
      [fmsDept.id_departement, essaouiraCampusId],
    ];
    for (const [departementId, campusId] of expectedDeptCampusPairs) {
      await client.query(
        `INSERT INTO "DepartementCampus" ("departement_id", "campus_id") VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [departementId, campusId],
      );
    }

    // 4. Créer les nouvelles filières (Mohammedia + 3 licences de la Faculté d'Essaouira)
    let createdFilieresCount = 0;
    for (const nf of NEW_FILIERES_TO_ENSURE) {
      const dept = deptByCode.get(nf.deptCode);
      if (!dept) {
        throw new Error(`Département "${nf.deptCode}" introuvable en base !`);
      }

      const existing = await client.query(`SELECT id_filiere FROM "Filiere" WHERE code = $1`, [nf.code]);
      let newFiliereId;
      if (existing.rowCount === 0) {
        const inserted = await client.query(
          `INSERT INTO "Filiere" ("departement_id", "nom", "code", "type", "duree_annees", "est_suspendue")
           VALUES ($1, $2, $3, $4::"TypeFiliere", $5, $6)
           RETURNING id_filiere`,
          [dept.id_departement, nf.nom, nf.code, nf.type, nf.duree_annees, nf.est_suspendue],
        );
        newFiliereId = inserted.rows[0].id_filiere;
        createdFilieresCount++;
      } else {
        newFiliereId = existing.rows[0].id_filiere;
      }

      // Si une maquette source existe (pour les 3 licences de la Faculté d'Essaouira), cloner le PlanEtude s'il est vide
      if (nf.copyPlanFromCode) {
        const { rows: planCountRows } = await client.query(
          `SELECT COUNT(*)::int AS cnt FROM "PlanEtude" WHERE filiere_id = $1`,
          [newFiliereId],
        );
        if (planCountRows[0].cnt === 0) {
          await client.query(
            `INSERT INTO "PlanEtude" ("filiere_id", "module_id", "annee_id", "semestre")
             SELECT $1, pe."module_id", pe."annee_id", pe."semestre"
             FROM "PlanEtude" pe
             JOIN "Filiere" src ON src.id_filiere = pe.filiere_id
             WHERE src.code = $2
             ON CONFLICT DO NOTHING`,
            [newFiliereId, nf.copyPlanFromCode],
          );
          await client.query(
            `INSERT INTO "ElementFiliere" ("element_id", "filiere_id", "poids")
             SELECT ef."element_id", $1, ef."poids"
             FROM "ElementFiliere" ef
             JOIN "Filiere" src ON src.id_filiere = ef.filiere_id
             WHERE src.code = $2
             ON CONFLICT DO NOTHING`,
            [newFiliereId, nf.copyPlanFromCode],
          );
        }
      }
    }

    // 5. Recharger toutes les filières et synchroniser les 69 accréditations
    const { rows: allFilieres } = await client.query(`SELECT id_filiere, code, nom FROM "Filiere"`);
    const filiereByCode = new Map(allFilieres.map((f) => [f.code, f]));

    const inferFiliereType = (diplome, internalCode) => {
      const codeUpper = String(internalCode || "").toUpperCase();
      if (codeUpper.includes("PREPA")) return "PREPA";
      const d = String(diplome || "").toLowerCase();
      if (d.includes("doctorat")) return "DOCTORAT";
      if (d.includes("master")) return "MASTER";
      if (d.includes("ingénieur") || d.includes("ingenieur")) return "CYCLE_INGENIEUR";
      return "LICENCE";
    };

    const resolveDeptForInternalCode = (internalCode) => {
      const codeUpper = String(internalCode || "").toUpperCase();
      if (codeUpper.startsWith("STE-")) return steDept;
      if (codeUpper.startsWith("SSI-")) return ssiDept;
      if (codeUpper.startsWith("FMS-")) return fmsDept;
      return stsDept;
    };

    let upsertedAccreditations = 0;
    for (const acc of ACCREDITATIONS) {
      const mapping = MINISTRY_CODE_MAP[acc.codeFiliere];
      if (!mapping) {
        throw new Error(`Aucun mapping défini pour le code filière Ministère "${acc.codeFiliere}"`);
      }

      let targetFiliere = filiereByCode.get(mapping.internalCode);
      if (!targetFiliere) {
        const dept = resolveDeptForInternalCode(mapping.internalCode);
        const filiereType = inferFiliereType(acc.diplome, mapping.internalCode);
        const duree = Number(acc.dureeAnnees) || (filiereType === "MASTER" || filiereType === "PREPA" ? 2 : 3);
        const insertedFiliere = await client.query(
          `INSERT INTO "Filiere" ("departement_id", "nom", "code", "type", "duree_annees", "est_suspendue")
           VALUES ($1, $2, $3, $4::"TypeFiliere", $5, false)
           RETURNING id_filiere, code, nom`,
          [dept.id_departement, acc.filiere, mapping.internalCode, filiereType, duree],
        );
        targetFiliere = insertedFiliere.rows[0];
        filiereByCode.set(targetFiliere.code, targetFiliere);
        createdFilieresCount++;
      }

      const campusId = findCampusId(mapping.campusVille);

      await client.query(
        `INSERT INTO "AccreditationFiliere" (
          "filiere_id",
          "campus_id",
          "code_ministere",
          "etablissement_ministere",
          "diplome_ministere",
          "intitule_ministere",
          "duree_annees",
          "annee_accreditation",
          "est_active"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
        ON CONFLICT ("code_ministere") DO UPDATE SET
          "filiere_id" = EXCLUDED."filiere_id",
          "campus_id" = EXCLUDED."campus_id",
          "etablissement_ministere" = EXCLUDED."etablissement_ministere",
          "diplome_ministere" = EXCLUDED."diplome_ministere",
          "intitule_ministere" = EXCLUDED."intitule_ministere",
          "duree_annees" = EXCLUDED."duree_annees",
          "annee_accreditation" = EXCLUDED."annee_accreditation",
          "est_active" = true`,
        [
          targetFiliere.id_filiere,
          campusId,
          acc.codeFiliere,
          acc.etablissement,
          acc.diplome,
          acc.filiere,
          acc.dureeAnnees,
          acc.anneeAccreditation,
        ],
      );
      upsertedAccreditations++;

      if (mapping.isPrimary) {
        await client.query(
          `UPDATE "Filiere"
           SET "code_ministere" = $1,
               "diplome_ministere" = $2,
               "annee_accreditation" = $3
           WHERE "id_filiere" = $4`,
          [acc.codeFiliere, acc.diplome, acc.anneeAccreditation, targetFiliere.id_filiere],
        );
      }
    }

    await client.query("COMMIT");

    console.log("==============================================================");
    console.log("✔ Hiérarchie Campus -> École/Faculté -> Filière synchronisée !");
    console.log("  • Campus Mohammedia : SupTech Santé, SupTech Environnement, SupTech Sciences Informatiques");
    console.log("  • Campus Essaouira  : SupTech Santé (7 filières) + Faculté des Métiers de la Santé – Essaouira (3 filières)");
    console.log(`  • Nouvelles filières ajoutées : ${createdFilieresCount}`);
    console.log(`  • Accréditations Ministère    : ${upsertedAccreditations} / ${ACCREDITATIONS.length}`);
    console.log("==============================================================");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Échec de la synchronisation :", err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
