const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { Client } = require("pg");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");
const formationsRoot = path.join(__dirname, "..", "Suptech Santé Formations");

function readOwnerDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const env = fs.readFileSync(envPath, "utf8");
  const owner = env.split(/\r?\n/).find((item) => item.startsWith("# DATABASE_URL="));
  const fallback = env.split(/\r?\n/).find((item) => item.startsWith("DATABASE_URL="));
  const line = owner || fallback;
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^#?\s*DATABASE_URL=/, "").trim();
}

const prepaSemesters = [
  [
    "Algèbre de Base 1",
    "Analyse de base 1",
    "Électrostatique et Électrocinétique des courants continus",
    "Mécanique du point",
    "Chimie 1",
    "Langue 1",
  ],
  [
    "Algèbre linéaire et Calcul Matriciel",
    "Analyse 2 et Probabilité",
    "Électromagnétisme et Électrocinétique des courants alternatifs",
    "Thermodynamique générale",
    "Étude des systèmes / Informatique 1",
    "Langue 2",
  ],
  [
    "Réduction et algèbre bilinéaire",
    "Analyse 3",
    "Mécanique du solide et systèmes",
    "Traitement de signal",
    "Chimie 2",
    "Langue III",
    "Culture et compétences artistiques",
    "CAO-DAO",
    "Algorithmique et programmation",
    "EPS",
    "FABLAB",
  ],
  [
    "Topologie et calcul différentiel",
    "Probabilité et statistique",
    "Électromagnétisme",
    "Optique géométrique, optique physique et laser",
    "Automatisme et asservissement / Informatique 2",
    "Langue IV",
    "Automatique et informatique 2",
  ],
];

const docFormations = [
  {
    file: "SupTech_Sante_Cycle_Ingenieur_GDIAS.docx",
    code: "STS-ING-GDIAS",
    nom: "Génie digital et intelligence artificielle en santé",
    type: "CYCLE_INGENIEUR",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Cycle_Ingenieur_Genie_Biomedical.docx",
    code: "STS-ING-GBM",
    nom: "Génie Biomédical",
    type: "CYCLE_INGENIEUR",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Cycle_Ingenieur_Genie_Biotechnologie.docx",
    code: "STS-ING-GBT",
    nom: "Génie Biotechnologie",
    type: "CYCLE_INGENIEUR",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Cycle_Licence_LGIH-initial.docx",
    code: "STS-L-LGIH",
    nom: "Génie Industriel et Logistique Hospitalière",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LBM-initial.docx",
    code: "STS-L-LBM",
    nom: "Techniques de Laboratoires de Biologie Médicale",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LIAR-initial.docx",
    code: "STS-L-LIAR",
    nom: "Infirmier en Anesthésie et Réanimation",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LIDSED-initial.docx",
    code: "STS-L-LIDSED",
    nom: "Informatique décisionnelle et e-santé",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LIFDM-initial.docx",
    code: "STS-L-LIFDM",
    nom: "Ingénierie et fabrication des dispositifs médicaux",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LIIBO-initial.docx",
    code: "STS-L-LIIBO",
    nom: "Infirmier en Instrumentalisation de Bloc Opératoire",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LIP-initial.docx",
    code: "STS-L-LIP",
    nom: "Infirmier Polyvalent",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LMMDSS-initial.docx",
    code: "STS-L-LMMDSS",
    nom: "Management et Marketing Digital du Sport et de la Santé",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_LSG-initial.docx",
    code: "STS-L-LSG",
    nom: "Sciences de Gestion en Milieu Hospitalier et Industrie Médicale",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Licence_Maintenance_Medicale.docx",
    code: "STS-L-MM",
    nom: "Maintenance Médicale",
    type: "LICENCE",
    duree: 3,
  },
  {
    file: "SupTech_Sante_Master_MDMAR-initial.docx",
    code: "STS-M-MDMAR",
    nom: "Dispositifs Médicaux et Affaires Réglementaires",
    type: "MASTER",
    duree: 2,
  },
  {
    file: "SupTech_Sante_Master_MEMT-initial.docx",
    code: "STS-M-MEMT",
    nom: "Entrepreneuriat et Management Technologique",
    type: "MASTER",
    duree: 2,
  },
  {
    file: "SupTech_Sante_Master_MMBG-initial.docx",
    code: "STS-M-MMBG",
    nom: "Maintenance Médicale et Génie Biomédical",
    type: "MASTER",
    duree: 2,
  },
];

const pythonExtractor = String.raw`
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

root_dir = Path(sys.argv[1])
ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
skip_exact = {
    ".",
    "Modules",
    "Semestre",
    "Modules étudiés",
    "Formation initiale - Cycle Licence",
    "Formation initiale – Cycle Master",
}

def clean(value):
    return " ".join((value or "").replace("\xa0", " ").split()).strip()

def should_skip(line):
    if not line or line in skip_exact:
        return True
    if line.startswith("SUPTECH SANTÉ"):
        return True
    if line.startswith("Extraction réalisée"):
        return True
    if line.startswith("Formation initiale"):
        return True
    if line.startswith("Fiche formation"):
        return True
    if line.startswith("Cycle ingénieur"):
        return True
    if line.startswith("Licence "):
        return True
    if line.startswith("Master "):
        return True
    return False

result = {}
for docx_path in root_dir.rglob("*.docx"):
    with zipfile.ZipFile(docx_path) as archive:
        xml = archive.read("word/document.xml")
    root = ET.fromstring(xml)
    lines = []
    for paragraph in root.iter(ns + "p"):
        text = clean("".join(text_node.text or "" for text_node in paragraph.iter(ns + "t")))
        if text:
            lines.append(text)

    semesters = {}
    current = None
    for raw_line in lines:
        semester_match = re.fullmatch(r"Semestre\s*([1-6])", raw_line, flags=re.IGNORECASE)
        if semester_match:
            current = int(semester_match.group(1))
            semesters.setdefault(current, [])
            continue
        if current is None:
            continue

        line = clean(re.sub(r"^[•●▪–—-]\s*", "", raw_line))
        if should_skip(line):
            continue
        if line not in semesters[current]:
            semesters[current].append(line)

    result[docx_path.name] = [semesters[index] for index in sorted(semesters)]

print(json.dumps(result, ensure_ascii=False))
`;

function extractSemestersFromDocs() {
  const extraction = spawnSync("python", ["-c", pythonExtractor, formationsRoot], {
    encoding: "utf8",
    env: { ...process.env, PYTHONIOENCODING: "utf-8" },
    maxBuffer: 1024 * 1024 * 10,
  });

  if (extraction.status !== 0) {
    throw new Error(`Extraction des documents Santé échouée: ${extraction.stderr || extraction.stdout}`);
  }

  return JSON.parse(extraction.stdout);
}

function buildFormations() {
  const extracted = extractSemestersFromDocs();
  const formations = [
    {
      code: "STS-PREPA",
      nom: "Classes Préparatoires Intégrées",
      type: "PREPA",
      duree: 2,
      semesters: prepaSemesters,
    },
  ];

  for (const formation of docFormations) {
    const semesters = extracted[formation.file];
    if (!semesters || semesters.length === 0) {
      throw new Error(`Aucun module extrait pour ${formation.file}`);
    }
    formations.push({ ...formation, semesters });
  }

  return formations;
}

async function one(client, query, params = []) {
  const result = await client.query(query, params);
  return result.rows[0];
}

async function ensureUniversite(client) {
  const existing = await one(client, 'SELECT id_univ FROM "Universite" WHERE acronyme = $1', ["UIB"]);
  if (existing) return existing.id_univ;
  return (await one(client, 'INSERT INTO "Universite" (nom_complet, acronyme, statut) VALUES ($1, $2, $3) RETURNING id_univ', ["Université Internationale de Berkane", "UIB", "SEMI_PUBLIC"])).id_univ;
}

async function ensureCampus(client, universiteId, nom, ville, principal = false) {
  const existing = await one(client, 'SELECT id_campus FROM "Campus" WHERE nom = $1 AND ville = $2', [nom, ville]);
  if (existing) return existing.id_campus;
  return (await one(client, 'INSERT INTO "Campus" (universite_id, nom, ville, adresse, est_principal) VALUES ($1, $2, $3, $4, $5) RETURNING id_campus', [universiteId, nom, ville, `${ville}, Maroc`, principal])).id_campus;
}

async function ensureEcole(client, universiteId) {
  const existing = await one(client, 'SELECT id_ecole FROM "Ecole" WHERE nom = $1', ["SupTech Santé"]);
  if (existing) return existing.id_ecole;
  return (await one(client, 'INSERT INTO "Ecole" (universite_id, nom, type, est_suspendue) VALUES ($1, $2, $3, false) RETURNING id_ecole', [universiteId, "SupTech Santé", "ECOLE"])).id_ecole;
}

async function ensureDepartement(client, ecoleId) {
  const existing = await one(client, 'SELECT id_departement FROM "Departement" WHERE code = $1', ["STS-SANTE"]);
  if (existing) {
    await client.query('UPDATE "Departement" SET ecole_id = $1, nom = $2 WHERE id_departement = $3', [ecoleId, "Sciences de la Santé", existing.id_departement]);
    return existing.id_departement;
  }
  return (await one(client, 'INSERT INTO "Departement" (ecole_id, nom, code) VALUES ($1, $2, $3) RETURNING id_departement', [ecoleId, "Sciences de la Santé", "STS-SANTE"])).id_departement;
}

async function ensureAnnee(client) {
  const active = await one(client, 'SELECT id_annee FROM "AnneeUniversitaire" WHERE est_active = true ORDER BY id_annee DESC LIMIT 1');
  if (active) return active.id_annee;
  return (await one(client, 'INSERT INTO "AnneeUniversitaire" (libelle, date_debut, date_fin, est_active) VALUES ($1, $2, $3, true) RETURNING id_annee', ["2025-2026", "2025-09-01", "2026-08-31"])).id_annee;
}

async function ensureFiliere(client, departementId, formation) {
  const existing = await one(client, 'SELECT id_filiere FROM "Filiere" WHERE code = $1', [formation.code]);
  if (existing) {
    await client.query('UPDATE "Filiere" SET departement_id = $1, nom = $2, type = $3, duree_annees = $4, est_suspendue = false WHERE id_filiere = $5', [departementId, formation.nom, formation.type, formation.duree, existing.id_filiere]);
    return existing.id_filiere;
  }
  return (await one(client, 'INSERT INTO "Filiere" (departement_id, nom, code, type, duree_annees, est_suspendue) VALUES ($1, $2, $3, $4, $5, false) RETURNING id_filiere', [departementId, formation.nom, formation.code, formation.type, formation.duree])).id_filiere;
}

async function main() {
  const formations = buildFormations();
  const client = new Client({ connectionString: readOwnerDatabaseUrl() });
  client.on("error", (error) => console.error("PostgreSQL connection error:", error.message));
  await client.connect();

  try {
    const universiteId = await ensureUniversite(client);
    const campusMohammediaId = await ensureCampus(client, universiteId, "Campus Mohammedia", "Mohammedia", true);
    const campusEssaouiraId = await ensureCampus(client, universiteId, "Campus Essaouira", "Essaouira", false);
    const campusSidiBennourId = await ensureCampus(client, universiteId, "Campus Sidi Bennour", "Sidi Bennour", false);
    const ecoleId = await ensureEcole(client, universiteId);

    for (const campusId of [campusMohammediaId, campusEssaouiraId, campusSidiBennourId]) {
      await client.query('INSERT INTO "EcoleCampus" (ecole_id, campus_id) VALUES ($1, $2) ON CONFLICT (ecole_id, campus_id) DO NOTHING', [ecoleId, campusId]);
    }

    const departementId = await ensureDepartement(client, ecoleId);
    for (const campusId of [campusMohammediaId, campusEssaouiraId]) {
      await client.query('INSERT INTO "DepartementCampus" (departement_id, campus_id) VALUES ($1, $2) ON CONFLICT (departement_id, campus_id) DO NOTHING', [departementId, campusId]);
    }

    const anneeId = await ensureAnnee(client);
    const moduleRows = [];

    await client.query("BEGIN");

    for (const formation of formations) {
      await ensureFiliere(client, departementId, formation);

      for (let semesterIndex = 0; semesterIndex < formation.semesters.length; semesterIndex += 1) {
        const semestre = `S${semesterIndex + 1}`;
        for (let moduleIndex = 0; moduleIndex < formation.semesters[semesterIndex].length; moduleIndex += 1) {
          const moduleName = formation.semesters[semesterIndex][moduleIndex];
          const moduleCode = `${formation.code}-${semestre}-M${String(moduleIndex + 1).padStart(2, "0")}`;
          const elementCode = `${moduleCode}-E1`;
          moduleRows.push({
            filiere_code: formation.code,
            module_code: moduleCode,
            element_code: elementCode,
            module_name: moduleName,
            semestre,
          });
        }
      }
    }

    const moduleJson = JSON.stringify(moduleRows);

    await client.query(`
      WITH incoming AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb)
        AS x(module_code text, module_name text)
      )
      INSERT INTO "Module" (code, nom)
      SELECT DISTINCT module_code, module_name
      FROM incoming
      ON CONFLICT (code) DO UPDATE SET nom = EXCLUDED.nom
    `, [moduleJson]);

    await client.query(`
      WITH incoming AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb)
        AS x(module_code text, element_code text, module_name text)
      )
      UPDATE "Element" e
      SET nom = incoming.module_name
      FROM incoming
      JOIN "Module" m ON m.code = incoming.module_code
      WHERE e.module_id = m.id_module
        AND e.code = incoming.element_code
    `, [moduleJson]);

    await client.query(`
      WITH incoming AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb)
        AS x(module_code text, element_code text, module_name text)
      )
      INSERT INTO "Element" (module_id, code, nom, heures_cm, heures_td, heures_tp, max_cc, max_tp)
      SELECT m.id_module, incoming.element_code, incoming.module_name, 0, 0, 0, 3, 5
      FROM incoming
      JOIN "Module" m ON m.code = incoming.module_code
      WHERE NOT EXISTS (
        SELECT 1
        FROM "Element" e
        WHERE e.module_id = m.id_module
          AND e.code = incoming.element_code
      )
    `, [moduleJson]);

    await client.query(`
      WITH incoming AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb)
        AS x(filiere_code text, module_code text, semestre text)
      )
      INSERT INTO "PlanEtude" (filiere_id, module_id, semestre, annee_id)
      SELECT f.id_filiere, m.id_module, incoming.semestre::"Semestre", $2
      FROM incoming
      JOIN "Filiere" f ON f.code = incoming.filiere_code
      JOIN "Module" m ON m.code = incoming.module_code
      ON CONFLICT (filiere_id, module_id, annee_id)
      DO UPDATE SET semestre = EXCLUDED.semestre
    `, [moduleJson, anneeId]);

    await client.query(`
      WITH incoming AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb)
        AS x(filiere_code text, module_code text, element_code text)
      )
      INSERT INTO "ElementFiliere" (element_id, filiere_id, poids)
      SELECT e.id_element, f.id_filiere, 100
      FROM incoming
      JOIN "Filiere" f ON f.code = incoming.filiere_code
      JOIN "Module" m ON m.code = incoming.module_code
      JOIN "Element" e ON e.module_id = m.id_module AND e.code = incoming.element_code
      ON CONFLICT (element_id, filiere_id)
      DO UPDATE SET poids = 100
    `, [moduleJson]);

    await client.query("COMMIT");

    console.log(JSON.stringify({
      status: "ok",
      ecole: "SupTech Santé",
      campus: ["Campus Mohammedia", "Campus Essaouira", "Campus Sidi Bennour"],
      filieres: formations.length,
      modules: moduleRows.length,
      elements: moduleRows.length,
    }, null, 2));
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch {}
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
