/**
 * Met la base en accord avec les 69 filières accréditées du Ministère
 * (apps/api/src/modules/ministere/data/referentiels.json, généré depuis docs/referentiels/) :
 *   node scripts/sync-filieres-accreditees.js            (applique)
 *   node scripts/sync-filieres-accreditees.js --dry-run  (affiche seulement ce qui serait fait)
 *
 * Pour chaque code accrédité :
 *  - campus : Essaouira si l'établissement accrédité est à Essaouira, sinon Mohammedia (siège) ;
 *  - école : déduite de l'établissement (Santé, Environnement, Informatique, Faculté des Métiers de la Santé),
 *    créée si elle n'existe pas ;
 *  - filière : celle qui porte déjà ce code, sinon celle de l'école de même type et de même intitulé
 *    (une même filière reçoit ainsi le code de chaque campus), sinon une nouvelle filière ;
 *  - accréditation (filière, campus, code, année) enregistrée dans AccreditationFiliere.
 * N'efface rien : filières, plans d'études, inscriptions et vœux existants sont conservés.
 * Idempotent : peut être relancé après chaque mise à jour du référentiel.
 */
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const DRY_RUN = process.argv.includes("--dry-run");
const ROOT = path.join(__dirname, "..");
const { filieresAccreditees } = require(path.join(ROOT, "apps/api/src/modules/ministere/data/referentiels.json"));
const intituleOfficiel = new Map(filieresAccreditees.map((a) => [a.code, a.filiere]));

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const line = fs
    .readFileSync(path.join(ROOT, "apps/api/.env.development"), "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

const fold = (s) =>
  String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").toLowerCase().replace(/\s+/g, " ").trim();

/** Intitulé sans le type de diplôme : « Licence en Maintenance Médicale » → « maintenance medicale ». */
const intitule = (nom) =>
  fold(nom)
    .replace(/^(licence|master|doctorat|cycle( d'| des)? ?ingenieurs?|classes? preparatoires?( integrees)?)( (en|de|d'|des|du))? ?/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function typeFiliere(diplome) {
  const d = fold(diplome);
  if (d.includes("doctorat")) return "DOCTORAT";
  if (d.includes("preparatoires")) return "PREPA";
  if (d.includes("ingenieur") || d.includes("ingenierie")) return "CYCLE_INGENIEUR";
  if (d.includes("apres un diplome") || d.includes("master")) return "MASTER";
  return "LICENCE";
}
const DUREE_ERP = { PREPA: 2, CYCLE_INGENIEUR: 3 }; // niveaux de l'ERP (P1-P2, CI1-CI3)

/** École de l'ERP correspondant à un établissement accrédité. */
const ECOLES = [
  { cle: "metiers", motsEtab: ["metiers de la sante"], motsEcole: ["metiers de la sante"], nom: "Faculté des Métiers de la Santé – Essaouira", type: "FACULTE", dept: ["FMS-SANTE", "Métiers de la Santé"] },
  { cle: "info", motsEtab: ["informatiques", "digitales"], motsEcole: ["informatique"], nom: "SupTech Sciences Informatiques", type: "ECOLE", dept: ["SSI-INFO", "Sciences Informatiques"] },
  { cle: "env", motsEtab: ["eau", "energie"], motsEcole: ["environnement"], nom: "SupTech Environnement", type: "ECOLE", dept: ["STE-ENV", "Environnement et Énergies"] },
  { cle: "sante", motsEtab: ["biomedical", "sante"], motsEcole: ["sante"], nom: "SupTech Santé", type: "ECOLE", dept: ["STS-SANTE", "Sciences de la Santé"] },
];
const ecoleDe = (etablissement) => ECOLES.find((e) => e.motsEtab.some((m) => fold(etablissement).includes(m)));

async function main() {
  const db = new Client({ connectionString: readDatabaseUrl() });
  await db.connect();
  const q = async (sql, params) => (await db.query(sql, params)).rows;
  const journal = { creees: [], rattachees: [], deja: 0, ecoles: [], liens: 0 };

  try {
    await db.query("BEGIN");
    const [univ] = await q(`SELECT id_univ FROM "Universite" ORDER BY id_univ LIMIT 1`);
    const campus = await q(`SELECT id_campus, ville FROM "Campus"`);
    const campusDe = (etab) => {
      const ville = fold(etab).includes("essaouira") ? "essaouira" : "mohammedia";
      return campus.find((c) => fold(c.ville).includes(ville));
    };
    const ecoles = await q(`SELECT id_ecole, nom FROM "Ecole"`);
    const filieres = await q(`SELECT f.id_filiere, f.nom, f.code, f.type::text AS type, f.code_ministere, d.ecole_id
                              FROM "Filiere" f JOIN "Departement" d ON d.id_departement = f.departement_id`);
    const accreditations = new Map((await q(`SELECT code_ministere, filiere_id FROM "AccreditationFiliere"`)).map((a) => [a.code_ministere, a.filiere_id]));
    // Une filière « répond » à son nom ERP et aux intitulés officiels des codes qu'elle porte déjà.
    const intitules = (f) => [f.nom, ...[...accreditations].filter(([, id]) => id === f.id_filiere).map(([c]) => intituleOfficiel.get(c))].map(intitule);
    const correspond = (f, a, idEcole, type) =>
      f.ecole_id === idEcole && f.type === type && (type === "PREPA" || intitules(f).includes(intitule(a.filiere))); // une seule prépa par école

    const ecoleIds = new Map();
    async function ecoleId(def) {
      if (ecoleIds.has(def.cle)) return ecoleIds.get(def.cle);
      let ecole = ecoles.find((e) => def.motsEcole.some((m) => fold(e.nom).includes(m)) && (def.cle !== "sante" || !fold(e.nom).includes("metiers")));
      if (!ecole) {
        journal.ecoles.push(def.nom);
        ecole = DRY_RUN
          ? { id_ecole: -ecoleIds.size - 1, nom: def.nom }
          : (await q(`INSERT INTO "Ecole" (universite_id, nom, type) VALUES ($1, $2, $3::"TypeEcole") RETURNING id_ecole, nom`, [univ.id_univ, def.nom, def.type]))[0];
        ecoles.push(ecole);
      }
      ecoleIds.set(def.cle, ecole.id_ecole);
      return ecole.id_ecole;
    }

    /** Département où créer une filière : celui de l'école qui en a le plus (créé si l'école n'en a pas). */
    async function departementId(idEcole, def) {
      const [d] = await q(
        `SELECT d.id_departement FROM "Departement" d LEFT JOIN "Filiere" f ON f.departement_id = d.id_departement
         WHERE d.ecole_id = $1 GROUP BY d.id_departement ORDER BY COUNT(f.id_filiere) DESC, d.id_departement LIMIT 1`,
        [idEcole],
      );
      if (d) return d.id_departement;
      if (DRY_RUN) return -1;
      const [cree] = await q(`INSERT INTO "Departement" (ecole_id, nom, code) VALUES ($1, $2, $3) RETURNING id_departement`, [idEcole, def.dept[1], def.dept[0]]);
      return cree.id_departement;
    }

    async function lierCampus(idEcole, idFiliere, idCampus) {
      if (DRY_RUN || !idCampus || idEcole < 0) return;
      const r1 = await db.query(`INSERT INTO "EcoleCampus" (ecole_id, campus_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [idEcole, idCampus]);
      const r2 = await db.query(
        `INSERT INTO "DepartementCampus" (departement_id, campus_id)
         SELECT departement_id, $2 FROM "Filiere" WHERE id_filiere = $1 ON CONFLICT DO NOTHING`,
        [idFiliere, idCampus],
      );
      journal.liens += r1.rowCount + r2.rowCount;
    }

    for (const a of filieresAccreditees) {
      if (accreditations.has(a.code)) {
        journal.deja++;
        continue;
      }
      const def = ecoleDe(a.etablissement);
      const idEcole = await ecoleId(def);
      const camp = campusDe(a.etablissement);
      const type = typeFiliere(a.diplome);

      let filiere =
        filieres.find((f) => f.code_ministere === a.code) ||
        filieres.find((f) => correspond(f, a, idEcole, type));
      if (filiere) journal.rattachees.push(`${a.code} → ${filiere.nom} (${camp?.ville ?? "?"})`);
      else {
        const nouvelle = { id_filiere: `nouvelle-${a.code}`, nom: a.filiere, code: `ACC-${a.code}`, type, ecole_id: idEcole, code_ministere: null };
        if (!DRY_RUN) {
          const [cree] = await q(
            `INSERT INTO "Filiere" (departement_id, nom, code, type, duree_annees)
             VALUES ($1, $2, $3, $4::"TypeFiliere", $5) RETURNING id_filiere`,
            [await departementId(idEcole, def), a.filiere, nouvelle.code, type, DUREE_ERP[type] ?? a.dureeAnnees],
          );
          nouvelle.id_filiere = cree.id_filiere;
        }
        filiere = nouvelle;
        filieres.push(filiere);
        journal.creees.push(`${a.code} → ${type} « ${a.filiere} » (${def.nom}, ${camp?.ville ?? "?"})`);
      }

      if (!DRY_RUN) {
        await db.query(
          `INSERT INTO "AccreditationFiliere" (filiere_id, campus_id, code_ministere, annee_accreditation) VALUES ($1, $2, $3, $4)`,
          [filiere.id_filiere, camp?.id_campus ?? null, a.code, a.anneeAccreditation],
        );
        await lierCampus(idEcole, filiere.id_filiere, camp?.id_campus);
      }
      accreditations.set(a.code, filiere.id_filiere);
    }

    // Code principal de chaque filière = son accréditation la plus récente.
    if (!DRY_RUN)
      await db.query(`
        UPDATE "Filiere" f SET code_ministere = a.code_ministere, annee_accreditation = a.annee_accreditation
        FROM (SELECT DISTINCT ON (filiere_id) filiere_id, code_ministere, annee_accreditation
              FROM "AccreditationFiliere" ORDER BY filiere_id, annee_accreditation DESC, id_accreditation DESC) a
        WHERE a.filiere_id = f.id_filiere`);

    await db.query(DRY_RUN ? "ROLLBACK" : "COMMIT");
  } catch (e) {
    await db.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await db.end();
  }

  const titre = DRY_RUN ? "SIMULATION (rien n'est écrit)" : "Synchronisation terminée";
  console.log(`\n${titre} — ${filieresAccreditees.length} codes accrédités`);
  console.log(`  déjà rattachés      : ${journal.deja}`);
  console.log(`  rattachés à l'existant : ${journal.rattachees.length}`);
  journal.rattachees.forEach((l) => console.log(`     ${l}`));
  console.log(`  filières créées     : ${journal.creees.length}`);
  journal.creees.forEach((l) => console.log(`     ${l}`));
  if (journal.ecoles.length) console.log(`  écoles créées       : ${journal.ecoles.join(", ")}`);
  if (!DRY_RUN) console.log(`  liens école/département ↔ campus ajoutés : ${journal.liens}`);
  console.log("\nLes nouvelles filières sont à compléter par le directeur pédagogique (département, capacité, modules).");
}

main().catch((e) => {
  console.error("Échec :", e.message);
  process.exit(1);
});
