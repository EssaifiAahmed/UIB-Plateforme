/**
 * Un directeur pédagogique et une scolarité par école, à lancer APRÈS sync-filieres-accreditees.js
 * (qui crée la Faculté des Métiers de la Santé) :
 *   node scripts/seed-comptes-ecoles.js
 *
 * Chaque compte ne voit que les dossiers (ZIP, Excel des demandes de bourse) de son école.
 * Mot de passe et rôle copiés des comptes du seed principal (dp.sante@uib.ma, scolarite@uib.ma).
 * Idempotent : un compte existant n'est pas modifié.
 */
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

const FMS = "Faculté des Métiers de la Santé – Essaouira";

// Les directeurs de Santé, Environnement et Informatique viennent du seed principal.
const DIRECTEURS = [
  [FMS, "Campus Essaouira - Annexe", "dp.fms@uib.ma", "Ouazzani", "Karim", "CD100018", "M"],
];

// scolarite@uib.ma (Santé) vient du seed principal.
const SCOLARITES = [
  ["Ecole Suptech Informatique", "scolarite.info@uib.ma", "Benjelloun", "Imane", "EF100016", "F"],
  ["Ecole Suptech Environnement", "scolarite.envi@uib.ma", "Lahlou", "Nora", "EF100017", "F"],
  [FMS, "scolarite.fms@uib.ma", "Tazi", "Hind", "EF100018", "F"],
];

async function creerCompte(db, modele, [email, nom, prenom, cin, sexe]) {
  if ((await db.query(`SELECT 1 FROM "CompteUtilisateur" WHERE email_connexion = $1`, [email])).rowCount) return null;
  const { rows: [p] } = await db.query(
    `INSERT INTO "Personne"(nom, prenom, cin, email_academique, sexe, nationalite) VALUES ($1, $2, $3, $4, $5, 'Marocaine') RETURNING id_personne`,
    [nom, prenom, cin, email, sexe],
  );
  await db.query(
    `INSERT INTO "CompteUtilisateur"(personne_id, email_connexion, mot_de_passe_hash, role_principal)
     SELECT $1, $2, mot_de_passe_hash, role_principal FROM "CompteUtilisateur" WHERE email_connexion = $3`,
    [p.id_personne, email, modele],
  );
  return p.id_personne;
}

async function main() {
  const db = new Client({ connectionString: readDatabaseUrl() });
  await db.connect();
  try {
    await db.query("BEGIN");
    for (const [ecole, campus, email, ...personne] of DIRECTEURS) {
      const id = await creerCompte(db, "dp.sante@uib.ma", [email, ...personne]);
      if (!id) continue;
      const r = await db.query(
        `INSERT INTO "DirecteurPedagogique"(personne_id, ecole_id, campus_id)
         SELECT $1, e.id_ecole, c.id_campus FROM "Ecole" e, "Campus" c WHERE e.nom = $2 AND c.nom = $3`,
        [id, ecole, campus],
      );
      if (!r.rowCount) throw new Error(`${email} : école « ${ecole} » ou campus « ${campus} » introuvable.`);
      console.log(`  directeur pédagogique ${email} (${ecole})`);
    }
    for (const [ecole, email, ...personne] of SCOLARITES) {
      await db.query(
        `INSERT INTO "ServiceScolarite"(ecole_id, nom)
         SELECT id_ecole, 'Service Scolarité - ' || nom FROM "Ecole"
          WHERE nom = $1 AND NOT EXISTS (SELECT 1 FROM "ServiceScolarite" s WHERE s.ecole_id = "Ecole".id_ecole)`,
        [ecole],
      );
      const id = await creerCompte(db, "scolarite@uib.ma", [email, ...personne]);
      if (!id) continue;
      const r = await db.query(
        `INSERT INTO "AgentScolarite"(personne_id, service_id)
         SELECT $1, s.id_service FROM "ServiceScolarite" s JOIN "Ecole" e ON e.id_ecole = s.ecole_id WHERE e.nom = $2 LIMIT 1`,
        [id, ecole],
      );
      if (!r.rowCount) throw new Error(`${email} : école « ${ecole} » introuvable.`);
      console.log(`  scolarité ${email} (${ecole})`);
    }
    await db.query("COMMIT");
    console.log("Comptes par école : OK");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
