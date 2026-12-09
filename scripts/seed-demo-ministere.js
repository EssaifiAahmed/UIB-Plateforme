/**
 * Données de démonstration de la « Déclaration Ministère », à lancer APRÈS le seed principal :
 *   node scripts/seed-demo-ministere.js
 *
 * - rattache les 4 filières du seed à leur code accrédité ;
 * - complète des dossiers : 1 conforme, 1 avec une anomalie à corriger en démo, 1 diplômé ;
 * - crée les délibérations S5/S6 validées de l'étudiant diplômé ;
 * - génère docs/demo/liste_des_etudiants_exemple.xlsx pour démontrer l'import.
 * Idempotent : peut être relancé sans dupliquer.
 */
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");
const ExcelJS = require("exceljs");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

const CODES_FILIERES = {
  "LIC-MM": "346322H", // Maintenance Médicale — SUPTECH SANTE
  "LIC-IP": "307932T", // Infirmier Polyvalent — SUPTECH SANTE
  "LIC-GI": "310525C", // Génie Industriel et Logistique Hospitalière
  "LIC-IDES": "305021T", // Informatique décisionnelle et e-santé
};

const DOSSIERS = {
  // Conforme, en 3e année et diplômé de la Licence Maintenance Médicale
  "etudiant1@uib.ma": {
    personne: { nom_ar: "رشدي", prenom_ar: "أمين" },
    etudiant: {
      code_massar: "R130000001", pays_origine: "Maroc", diplome_acces: "Baccalauréat", bac_serie: "3A33700200",
      lieu_obtention_diplome: "Préfecture: Mohammadia", premiere_annee_inscription: "2023/2024", est_resident: true,
    },
  },
  // Anomalie volontaire : lieu d'obtention manquant (à corriger en direct pendant la démo)
  "etudiant2@uib.ma": {
    personne: { nom_ar: "برادة", prenom_ar: "نادية" },
    etudiant: { code_massar: "R130000002", pays_origine: "Maroc", diplome_acces: "Baccalauréat", bac_serie: "3F33000001" },
  },
  // Autre école (Génie Industriel) : invisible pour la scolarité Santé, visible du super admin
  "etudiant3@uib.ma": {
    personne: { nom_ar: "سعيدي", prenom_ar: "كريم" },
    etudiant: {
      code_massar: "R130000003", pays_origine: "Maroc", diplome_acces: "Baccalauréat", bac_serie: "3F33000001",
      lieu_obtention_diplome: "Préfecture d’Arrond. Casa Anfa", premiere_annee_inscription: "2024/2025",
    },
  },
};

// scolarite@uib.ma (Santé) vient du seed principal ; même mot de passe pour ces comptes.
const SCOLARITES = [
  ["Ecole Suptech Informatique", "scolarite.info@uib.ma", "Benjelloun", "Imane", "EF100016"],
  ["Ecole Suptech Environnement", "scolarite.envi@uib.ma", "Lahlou", "Nora", "EF100017"],
];

async function main() {
  const db = new Client({ connectionString: readDatabaseUrl() });
  await db.connect();
  try {
    await db.query("BEGIN");

    for (const [code, codeMinistere] of Object.entries(CODES_FILIERES)) {
      await db.query(`UPDATE "Filiere" SET code_ministere = NULL WHERE code_ministere = $1 AND code <> $2`, [codeMinistere, code]);
      await db.query(`UPDATE "Filiere" SET code_ministere = $1 WHERE code = $2`, [codeMinistere, code]);
    }

    for (const [email, { personne, etudiant }] of Object.entries(DOSSIERS)) {
      const { rows } = await db.query(
        `SELECT p.id_personne, e.id_etudiant FROM "CompteUtilisateur" c
           JOIN "Personne" p ON p.id_personne = c.personne_id
           JOIN "Etudiant" e ON e.personne_id = p.id_personne
          WHERE c.email_connexion = $1`,
        [email],
      );
      if (!rows[0]) throw new Error(`${email} introuvable : lancez d'abord le seed principal.`);
      const set = (obj, offset) => Object.keys(obj).map((k, i) => `"${k}" = $${i + offset}`).join(", ");
      await db.query(`UPDATE "Personne" SET ${set(personne, 2)} WHERE id_personne = $1`, [rows[0].id_personne, ...Object.values(personne)]);
      await db.query(`UPDATE "Etudiant" SET ${set(etudiant, 2)} WHERE id_etudiant = $1`, [rows[0].id_etudiant, ...Object.values(etudiant)]);
    }

    // Une scolarité par école : chaque agent ne voit que les dossiers (ZIP, Excel des boursiers) de son école.
    for (const [ecole, email, nom, prenom, cin] of SCOLARITES) {
      await db.query(
        `INSERT INTO "ServiceScolarite"(ecole_id, nom)
         SELECT id_ecole, 'Service Scolarité - ' || substr(nom, 7) FROM "Ecole"
          WHERE nom = $1 AND NOT EXISTS (SELECT 1 FROM "ServiceScolarite" s WHERE s.ecole_id = "Ecole".id_ecole)`,
        [ecole],
      );
      if ((await db.query(`SELECT 1 FROM "CompteUtilisateur" WHERE email_connexion = $1`, [email])).rowCount) continue;
      const { rows: [p] } = await db.query(
        `INSERT INTO "Personne"(nom, prenom, cin, email_academique, sexe, nationalite) VALUES ($1, $2, $3, $4, 'F', 'Marocaine') RETURNING id_personne`,
        [nom, prenom, cin, email],
      );
      await db.query(
        `INSERT INTO "CompteUtilisateur"(personne_id, email_connexion, mot_de_passe_hash, role_principal)
         SELECT $1, $2, mot_de_passe_hash, role_principal FROM "CompteUtilisateur" WHERE email_connexion = 'scolarite@uib.ma'`,
        [p.id_personne, email],
      );
      await db.query(
        `INSERT INTO "AgentScolarite"(personne_id, service_id)
         SELECT $1, s.id_service FROM "ServiceScolarite" s JOIN "Ecole" e ON e.id_ecole = s.ecole_id WHERE e.nom = $2 LIMIT 1`,
        [p.id_personne, ecole],
      );
    }

    // Sur une base neuve, L3 n'existe qu'après le 1er démarrage de l'API (niveaux canoniques) : on l'assure ici.
    await db.query(`INSERT INTO "NiveauEtude"(code, nom, nb_semestres) VALUES ('L3', '3eme annee licence', 2)
                     ON CONFLICT (code) DO NOTHING`);
    // Amine passe en L3 et ses délibérations S5/S6 sont validées (année active) : il est diplômé.
    await db.query(`
      UPDATE "InscriptionAnnuelle" i SET niveau_id = (SELECT id_niveau FROM "NiveauEtude" WHERE code = 'L3')
        FROM "CompteUtilisateur" c JOIN "Etudiant" e ON e.personne_id = c.personne_id
       WHERE c.email_connexion = 'etudiant1@uib.ma' AND i.etudiant_id = e.id_etudiant
         AND i.annee_id = (SELECT id_annee FROM "AnneeUniversitaire" WHERE est_active ORDER BY date_debut DESC LIMIT 1)`);
    const resultats = await db.query(`
      WITH ctx AS (
        SELECT e.id_etudiant, e.campus_id, a.id_annee, f.id_filiere, n.id_niveau
          FROM "CompteUtilisateur" c
          JOIN "Etudiant" e ON e.personne_id = c.personne_id
          CROSS JOIN (SELECT id_annee FROM "AnneeUniversitaire" WHERE est_active ORDER BY date_debut DESC LIMIT 1) a
          JOIN "Filiere" f ON f.code = 'LIC-MM'
          JOIN "NiveauEtude" n ON n.code = 'L3'
         WHERE c.email_connexion = 'etudiant1@uib.ma'
      ), d AS (
        INSERT INTO "Deliberation"(campus_id, annee_id, filiere_id, niveau_id, semestre, est_validee)
        SELECT campus_id, id_annee, id_filiere, id_niveau, s::"Semestre", true FROM ctx, unnest(array['S5','S6']) s
        ON CONFLICT (annee_id, filiere_id, niveau_id, semestre) DO UPDATE SET est_validee = true
        RETURNING id_deliberation
      )
      INSERT INTO "Resultat"(etudiant_id, deliberation_id, decision, mention, moyenne_annuelle)
      SELECT ctx.id_etudiant, d.id_deliberation, 'VALIDE', 'BIEN', 14.5 FROM ctx, d
      ON CONFLICT (etudiant_id, deliberation_id) DO UPDATE SET decision = 'VALIDE'`);
    if (resultats.rowCount !== 2) throw new Error("Délibérations du diplômé non créées (année active, filière LIC-MM ou niveau L3 manquant).");

    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    await db.end();
  }

  await fichierImportExemple();
  console.log("✅ Démo Déclaration Ministère prête (filières rattachées, dossiers, diplômé, fichier d'import).");
}

/** Gabarit « Liste des étudiants » : 2 nouveaux étudiants valides + 1 ligne volontairement erronée. */
async function fichierImportExemple() {
  const dir = path.join(__dirname, "..", "docs", "demo");
  const fichier = path.join(dir, "liste_des_etudiants_exemple.xlsx");
  if (fs.existsSync(fichier)) return; // versionné : ne pas le réécrire à chaque installation
  const { gabarits } = require("../apps/api/src/modules/ministere/data/referentiels.json");
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Etudiant");
  ws.addRow(gabarits.etudiants);
  ws.getRow(1).font = { bold: true };
  ws.addRows([
    ["R140000101", "BK445566", "", "EL AMRANI", "Salma", "F", "14/09/2006", "Maroc", "307932T", "1", "N", "Baccalauréat",
      "3F33000001", "2024/2025", "", "tb", "Préfecture: Rabat", "2025/2026", "N", "O", "N", "100", "N", "CIN, Bac, photos", ""],
    ["be", "", "SN0099887", "DIOP", "Moussa", "M", "02/02/2005", "Sénégal", "346322H", "1", "N", "Baccalauréat",
      "E1", "2023/2024", "", "b", "Province étrangère", "2025/2026", "N", "N", "N", "0", "N", "Passeport, Bac", ""],
    ["12345", "", "", "TEST", "Erreur", "X", "31/02/2001", "Atlantide", "307932T", "8", "Z", "Diplôme inconnu",
      "ZZ", "2025/2026", "", "?", "Nulle part", "2025/2026", "N", "N", "N", "0", "N", "", ""],
  ]);
  ws.columns.forEach((c) => (c.width = 20));
  fs.mkdirSync(dir, { recursive: true });
  await wb.xlsx.writeFile(fichier);
}

main().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
