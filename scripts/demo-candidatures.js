/**
 * Candidatures de test : 3 par école (sans bourse, demande de bourse complète, étranger avec une
 * bourse déjà attribuée), avec de vrais fichiers, pour tester la liste des dossiers, le ZIP et
 * l'Excel des demandes de bourse avec chaque compte (président, directeurs, scolarités).
 *
 * L'API doit tourner (scripts\start-demo.ps1), puis :
 *   node scripts/demo-candidatures.js
 *
 * Passe par l'API (inscription, envoi des fichiers, dépôt) : les données sont validées comme sur le site.
 * Idempotent : un candidat qui a déjà déposé son dossier est ignoré.
 */
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const API = process.env.API_URL || "http://localhost:3005/api";
const MOT_DE_PASSE = "Password123!";
const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

// [prénom, nom, prénom arabe, nom arabe, sexe]
const NOMS = [
  [["Yassine", "Amrani", "ياسين", "العمراني", "M"], ["Salma", "Bennani", "سلمى", "بناني", "F"], ["Moussa", "Diallo", "", "", "M"]],
  [["Omar", "Tazi", "عمر", "التازي", "M"], ["Imane", "Chraibi", "إيمان", "الشرايبي", "F"], ["Awa", "Ndiaye", "", "", "F"]],
  [["Mehdi", "Alaoui", "مهدي", "العلوي", "M"], ["Hajar", "Idrissi", "هاجر", "الإدريسي", "F"], ["Cheikh", "Fall", "", "", "M"]],
  [["Anas", "Berrada", "أنس", "برادة", "M"], ["Nour", "El Fassi", "نور", "الفاسي", "F"], ["Fatou", "Sow", "", "", "F"]],
];

async function appel(methode, url, body, token) {
  const r = await fetch(API + url, {
    method: methode,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${url} : ${r.status} ${JSON.stringify(j.message || j)}`);
  return j;
}

async function envoyer(token, contenu, nom, type) {
  const form = new FormData();
  form.append("file", new Blob([contenu], { type }), nom);
  const r = await fetch(`${API}/files/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
  const j = await r.json();
  if (!r.ok) throw new Error(`envoi de ${nom} : ${r.status} ${JSON.stringify(j.message || j)}`);
  return j.url;
}

async function connecter(db, email, prenom, nom, telephone) {
  const existe = await db.query(`SELECT 1 FROM "CompteUtilisateur" WHERE email_connexion = $1`, [email]);
  if (!existe.rowCount) {
    await appel("POST", "/auth/request-otp", { nom, prenom, email, telephone, password: MOT_DE_PASSE });
    const { rows: [c] } = await db.query(`SELECT otp_code FROM "CompteUtilisateur" WHERE email_connexion = $1`, [email]);
    const v = await appel("POST", "/auth/verify-otp", { email, otp: c.otp_code });
    return v.access_token || v.accessToken;
  }
  return (await appel("POST", "/auth/login", { email, password: MOT_DE_PASSE })).access_token;
}

async function main() {
  try {
    await fetch(`${API}/ministere/referentiels`);
  } catch {
    throw new Error(`L'API ne répond pas sur ${API} : lancez d'abord scripts\\start-demo.ps1.`);
  }
  const db = new Client({ connectionString: readDatabaseUrl() });
  await db.connect();
  try {
    // Une licence par école, sur un campus où elle est ouverte (et accréditée si elle l'est quelque part).
    const { rows: voeux } = await db.query(`
      SELECT DISTINCT ON (d.ecole_id) d.ecole_id, e.nom AS ecole, f.id_filiere, ec.campus_id
        FROM "Filiere" f
        JOIN "Departement" d ON d.id_departement = f.departement_id
        JOIN "Ecole" e ON e.id_ecole = d.ecole_id
        JOIN "EcoleCampus" ec ON ec.ecole_id = d.ecole_id
       WHERE f.type = 'LICENCE'
         AND (NOT EXISTS (SELECT 1 FROM "AccreditationFiliere" a WHERE a.filiere_id = f.id_filiere)
              OR EXISTS (SELECT 1 FROM "AccreditationFiliere" a WHERE a.filiere_id = f.id_filiere
                          AND (a.campus_id = ec.campus_id OR a.campus_id IS NULL)))
       ORDER BY d.ecole_id, EXISTS (SELECT 1 FROM "AccreditationFiliere" a WHERE a.filiere_id = f.id_filiere) DESC, f.id_filiere`);

    for (const [i, v] of voeux.slice(0, NOMS.length).entries()) {
      for (const [k, [prenom, nom, prenomAr, nomAr, sexe]] of NOMS[i].entries()) {
        const n = i * 10 + k + 1; // identifiants fixes : relancer ne crée pas de doublon
        const email = `demo.e${v.ecole_id}.c${k + 1}@example.com`;
        const deja = await db.query(
          `SELECT 1 FROM "CompteUtilisateur" c JOIN "Candidat" ca ON ca.personne_id = c.personne_id
             JOIN "DossierCandidature" d ON d.candidat_id = ca.id_candidat WHERE c.email_connexion = $1`,
          [email],
        );
        if (deja.rowCount) { console.log(`  déjà déposé : ${prenom} ${nom} (${v.ecole})`); continue; }

        const telephone = `+2126${String(61000000 + n).padStart(8, "0")}`;
        const token = await connecter(db, email, prenom, nom, telephone);
        const pdf = (nomFichier) => envoyer(token, PDF, nomFichier, "application/pdf");
        const etranger = k === 2;
        const identite = await pdf("piece_identite.pdf");
        const diplome = await pdf("diplome_bac.pdf");
        const releve = await pdf("releve_bac.pdf");

        const body = {
          ...(etranger
            ? { documentType: "PASSPORT", passeport: `P${String(7000000 + n)}`, pays_origine: "Sénégal", nationalite: "Sénégal", nom_ar: "", prenom_ar: "" }
            : { documentType: "CNI", cin: `DM${String(100000 + n)}`, pays_origine: "Maroc", nationalite: "Maroc", nom_ar: nomAr, prenom_ar: prenomAr }),
          cne: `D${String(130000000 + n)}`,
          telephone,
          date_naissance: "2006-03-15",
          adresse: "12 rue des Orangers, Rabat",
          sexe,
          lieu_naissance: etranger ? "Dakar" : "Rabat",
          situation_familiale: "Célibataire",
          pere_vivant: true,
          nom_pere: `${prenom === "Salma" ? "Ahmed" : "Mohamed"} ${nom}`,
          cin_pere: `PA${String(200000 + n)}`,
          mere_vivante: true,
          nom_mere: `Fatima ${nom}`,
          cin_mere: `MA${String(200000 + n)}`,
          photo_url: await envoyer(token, PNG, "photo.png", "image/png"),
          cin_url: identite,
          diplomaType: "bac",
          bacType: "Bac Sciences Physiques",
          bac_serie: "3A33142011",
          bac_annee: 2025,
          noteRegionale: 14.5,
          noteNationale: 15.25,
          noteBacTotal: 15.06,
          diplome_acces: "Baccalauréat",
          mention_diplome_acces: "b",
          lieu_obtention_diplome: "Préfecture: Rabat",
          bac_url: diplome,
          diplome_bac_url: diplome,
          releve_notes_url: releve,
          releve_notes_bac_url: releve,
          handicap: "N",
          est_fonctionnaire: false,
          programChoices: [{ programType: "LICENCE", campusId: v.campus_id, schoolId: v.ecole_id, formationId: v.id_filiere }],
          bourse_statut: ["NON", "DEMANDE", "DEJA_ATTRIBUEE"][k],
          demande_bourse: k > 0,
        };
        if (k === 1) {
          // Demande de bourse : RSU, parents (profession, revenu) et les 4 pièces obligatoires.
          Object.assign(body, {
            bourse_rsu: `RSU-${String(500000 + n)}`,
            parents_separes: false,
            profession_pere: "Commerçant", revenu_brut_pere: 48000,
            profession_mere: "Sans emploi", revenu_brut_mere: 0,
            fich_rsu: await pdf("rsu.pdf"),
            bourse_attestation_revenu_url: await pdf("attestation_revenu.pdf"),
            bourse_attestation_travail_url: await pdf("attestation_travail.pdf"),
            bourse_releve_bancaire_url: await pdf("releve_bancaire.pdf"),
          });
        }
        if (k === 2) {
          // Bourse déjà attribuée : organisme, province et copie du dossier de bourse.
          Object.assign(body, {
            bourse_etablissement: "AMCI (Agence Marocaine de Coopération Internationale)", bourse_province: "Préfecture: Rabat",
            justificatif_bourse_url: await pdf("dossier_bourse.pdf"),
          });
        }
        await appel("POST", "/admissions/submit", body, token);
        const bourse = k === 0 ? "sans bourse" : k === 1 ? "demande de bourse complète" : "étranger, bourse déjà attribuée";
        console.log(`  ${prenom} ${nom} (${v.ecole}) : ${bourse}`);
      }
    }
    console.log(`Candidatures de test : OK (mot de passe des candidats : ${MOT_DE_PASSE})`);
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
