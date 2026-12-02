const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const env = fs.readFileSync(envPath, "utf8");
  const line = env.split(/\r?\n/).find((item) => item.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

const commonSubaquaticS1S4 = [
  [
    "Langues étrangères 1",
    "Chimie",
    "Biologie Cellulaire",
    "Mécanique",
    "Mathématique",
    "Introduction à la plongée",
    "Méthodologie de Travail Universitaire",
  ],
  [
    "Langues étrangères 2",
    "Culture digitale",
    "Prévention des accidents de la plongée",
    "Statistique et probabilité",
    "Électricité",
    "Thermodynamique générale",
    "Anatomie fonctionnelle",
  ],
  [
    "Langues étrangères 3",
    "Compétences culturelles et artistiques",
    "Instrumentations et capteurs",
    "Mécanique de fluides et hydraulique",
    "Informatique de base",
    "Physiologie humaine et physiopathologie",
    "Gestion de décompression et Prévention de l'environnement",
  ],
  [
    "Langues étrangères 4",
    "Développement personnel",
    "Chimie de l'eau et écologie",
    "Système d'information CMS",
    "Traitement de signal",
    "Analyse Numérique et Recherche Opérationnelle",
    "Maîtrise et Application de l'Équipement de Plongée Professionnelle",
  ],
];

const formations = [
  {
    code: "STE-PREPA",
    nom: "Classes Préparatoires Intégrées",
    type: "PREPA",
    duree: 2,
    semesters: [
      ["Algèbre de Base 1", "Analyse de base 1", "Électrostatique et Électrocinétique des courants continus", "Mécanique du point", "Chimie 1", "Langue 1"],
      ["Algèbre linéaire et Calcul Matriciel", "Analyse 2 et Probabilité", "Électromagnétisme et Électrocinétique des courants alternatifs", "Thermodynamique générale", "Étude des systèmes / Informatique 1", "Langue 2"],
      ["Réduction et algèbre bilinéaire", "Analyse 3", "Mécanique du solide et systèmes", "Traitement de signal", "Chimie 2", "Langue III", "Culture et compétences artistiques", "CAO-DAO", "Algorithmique et Programmation", "EPS"],
      ["Topologie et Calcul différentiel", "Probabilité et statistique", "Électromagnétisme", "Optique géométrique, optique physique et laser", "Automatisme et Asservissement / Informatique 2", "Langue IV", "Automatique et Informatique 2", "FABLAB"],
    ],
  },
  {
    code: "STE-L-GASTEA",
    nom: "Génie de l'Assainissement et des Systèmes de Traitement des Eaux",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Langue étrangère 1", "Power Skills", "Physique de base", "Mathématique", "Informatique de base", "Chimie de base", "Élément de Génie civil"],
      ["Langue étrangère 2", "Power Skills - Culture digitale", "Biologie et Microbiologie", "Statistiques et Informatique", "Mécanique de fluides et hydraulique", "Thermique", "Intelligence artificielle et base de données"],
      ["Power Skills - Compétences culturelles et artistiques", "Langue étrangère 3", "Analyses des eaux", "Pollutions des milieux récepteurs", "Assainissement", "Écologie et hydrogéologie", "Data science"],
      ["Power Skills - Développement personnel", "Langue étrangère 4", "Réseaux et traitement des Eaux", "Topographie et Urbanisme", "Chimie appliquée à l'environnement et chimie organique", "Électrotechnique / Capteurs et instrumentations", "Apprentissage automatique et Exploration de données"],
      ["Power Skills - Digital Skills II", "Langue étrangère 5", "Production et alimentation en eau potable", "Gestion des ressources hydriques", "Étude d'impact sur l'environnement / ACV", "Géomatique et SIG", "Ingénierie des systèmes décisionnelle"],
      ["Power Skills - Droit Civisme et Citoyenneté", "Langue étrangère 6", "Droit de l'environnement et gestion des projets", "Intelligence artificielle avancée", "Projet professionnel et rédaction du rapport de stage / Stage de fin de cycle"],
    ],
  },
  {
    code: "STE-L-QHSE",
    nom: "Qualité, Hygiène, Sécurité et Environnement",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Langue étrangère 1", "Power Skills - Méthodologie de travail", "Informatique", "Statistique de base", "Chimie générale", "Biologie et microbiologie générale", "Physique générale"],
      ["Langue étrangère 2", "Power Skills - Culture digitale", "Chimie organique et environnementale", "Fondamentaux du management QHSE", "Culture d'entreprise et gestion financière", "Système d'information et base de données", "Écologie Fondamentale et Étude Environnementale"],
      ["Langue étrangère 3", "Power Skills - Compétences culturelles et artistiques", "Génie industriel alimentaire et sécurité alimentaire", "Techniques d'Échantillonnage et analyse de données", "Développement durable et RSE", "Approche processus et maîtrise statistique des processus", "Sécurité industrielle et sécurité au travail"],
      ["Langue étrangère 4", "Power Skills - Développement personnel", "Performance et outils de résolution de problème", "Gestion des déchets et des eaux usées", "Législation et réglementation", "Toxicologie et instrumentation en hygiène", "Hygiène et gestion de crise sanitaire"],
      ["Langue étrangère 5", "Power Skills - Digital Skills II", "Management de la qualité", "Management de la sécurité et d'hygiène", "Management de l'environnement", "Gestion et analyse des risques", "Amélioration continue et lean management"],
      ["Langue étrangère 6", "Power Skills - Droit Civisme et Citoyenneté", "Gestion de projet et management d'équipe", "Techniques d'audit", "Droit, Civisme et Citoyenneté", "Projet professionnel et rédaction du rapport de stage / Stage de fin de cycle"],
    ],
  },
  {
    code: "STE-L-TER",
    nom: "Technologies des Énergies Renouvelables",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Langue étrangère 1", "Power Skills - Méthodologie de travail", "Physique Appliquée", "Mathématiques Appliquées", "Informatique de base", "Chimie appliquée", "Électrotechnique"],
      ["Langue étrangère 2", "Power Skills - Culture digitale", "Thermodynamique", "Langage de programmation Python", "Analyse de données", "Mécanique de fluides et hydraulique", "Base de données et Intelligence Artificielle"],
      ["Power Skills - Compétences culturelles et artistiques", "Langue étrangère 3", "Chimie minérale / Matériaux inorganiques", "Programmation sous Matlab et Simulink", "Géoscience", "Systèmes photovoltaïques et éoliens offshore", "Système d'information ERP", "Culture et compétences artistiques"],
      ["Power Skills - Développement personnel", "Langue étrangère 4", "Énergie Hydraulique et Marémotrice", "Biomasse et géothermie", "Gestion de l'énergie et efficacité énergétique", "Machine Learning et data mining en énergies renouvelables", "Stockage de l'énergie"],
      ["Power Skills - Digital Skills II", "Langue étrangère 5", "IoT et systèmes des énergies renouvelables", "Modélisation en énergies renouvelables", "Automatique et automatisme", "Optimisation des Réseaux Énergétiques", "Géopolitique de l'Énergie"],
      ["Power Skills - Droit Civisme et Citoyenneté", "Langue étrangère 6", "Développement durable et énergies renouvelables", "Intelligence artificielle avancée", "Projet professionnel et rédaction du rapport de stage / Stage de fin de cycle"],
    ],
  },
  {
    code: "STE-L-GILVH",
    nom: "Gestion Intégrée du Littoral et Valorisation Halieutique",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Langue étrangère 1", "Power Skills - Méthodologie de travail", "Biodiversité marine méditerranéenne et Changements environnementaux", "Chimie de base", "Biologie et Microbiologie", "Méthodes numériques et Mathématiques appliquées", "Informatique de base"],
      ["Langue étrangère 2", "Power Skills - Culture digitale", "Langage de programmation", "Génie logiciel", "Connaissance de l'halieutique et de l'aquaculture", "Acteurs de l'environnement et mise en situation", "Introduction à l'IA et base de données"],
      ["Langue étrangère 3", "Outils règlementaires", "Compétences culturelles et artistiques", "Probabilité et statistiques", "Politiques maritimes et gouvernance des ressources marines", "Méthodologies de terrain et de laboratoire"],
      ["Langue étrangère 4", "Power Skills - Développement personnel", "Économie des ressources marines", "Gestion durable des ressources marines", "Changement climatique, atténuation, adaptation", "Géomatique et SIG", "Machine Learning et Data housing"],
      ["Power Skills - Digital Skills II", "Langue étrangère 5", "Gestion des pêcheries et des quotas de pêche", "Gestion intégrée de la zone côtière", "Gestion des déchets marins et pollution côtière", "Méthodologies de terrain et de laboratoire 2", "Modélisation et statistiques avancées"],
      ["Power Skills - Droit Civisme et Citoyenneté", "Langue étrangère 6", "Aires Marines Protégées et Planification Maritime", "Intelligence artificielle avancée", "Projet professionnel et rédaction du rapport de stage / Stage de fin de cycle"],
    ],
  },
  {
    code: "STE-L-MSP-PI",
    nom: "Métiers Subaquatiques et Plongée Sous-Marine - Plongeur Inspecteur",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ...commonSubaquaticS1S4,
      ["Langues étrangères 5", "Digital Skills II", "Qualité, Hygiène, Sécurité, Environnement", "Gestion de la maintenance des équipements subaquatiques", "Géomatique et SIG", "Techniques avancées de plongée", "Maîtrise des connaissances théoriques - Accident de plongée"],
      ["Langues étrangères 6", "Droit Civisme et Citoyenneté", "IoT", "Secourisme avancé et manipulation d'outils", "Physique et accidents de plongée 2"],
    ],
  },
  {
    code: "STE-L-MSP-TPO",
    nom: "Métiers Subaquatiques et Plongée Sous-Marine - Travaux Publics, Ouvrages",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ...commonSubaquaticS1S4,
      ["Digital Skills II", "Langue étrangère 5", "Qualité, Hygiène, Sécurité, Environnement", "Gestion de la maintenance des équipements subaquatiques", "Géomatique et SIG", "Opérations spécialisées en plongée", "Maîtrise des tables MT92 et ordinateur"],
      ["Droit Civisme et Citoyenneté", "Langue étrangère 6", "IoT", "Maîtrise des tables de décompression et ordinateurs de plongée", "Techniques spécialisées en plongée", "Projet tutoré"],
    ],
  },
  {
    code: "STE-ING-GEE",
    nom: "Génie de l'Eau et de l'Environnement",
    type: "CYCLE_INGENIEUR",
    duree: 3,
    semesters: [
      ["Langues étrangères 1", "Culture Digitale", "Géosciences", "Mathématiques et Programmation C", "Mécanique", "Hydraulique", "Transfert de chaleur"],
      ["Langues étrangères 2", "Compétences Culturelles et Artistiques", "Topographie, SIG et télédétection", "Chimie de l'environnement", "Microbiologie de l'environnement et changements climatiques", "Recherche opérationnelle et statistique", "Résistance des matériaux et géophysique environnementale"],
      ["Langues étrangères 3", "Technique de l'intelligence artificielle", "Machine hydraulique et station de pompage", "Construction des bâtiments", "Procédés de traitement des eaux et gestion des déchets solides", "Mécanique des sols appliquée et décontamination des sols", "Alimentation en eau potable et conception des barrages"],
      ["Langues étrangères 4", "Gestion des projets et des entreprises", "Sécurité Digitale Intégrée", "Conception des réseaux d'assainissement et systèmes de dessalement", "EIE et qualité des eaux de surfaces", "Aménagement urbain et côtier", "Hydraulique fluviale et agricole"],
      ["Langues étrangères 5", "Développement Personnel", "Système d'information et Machine Learning", "Collecte et gestion des eaux pluviales et agronomie", "Énergies renouvelables et efficacité énergétique", "Droit de l'environnement et marchés publics", "Certification environnementale / comptabilité et économie"],
      ["Projet fin d'étude (PFE)"],
    ],
  },
  {
    code: "STE-ING-GDSE",
    nom: "Génie Digital des Systèmes Énergétiques",
    type: "CYCLE_INGENIEUR",
    duree: 3,
    semesters: [
      ["Mathématiques et Programmation C", "Systèmes et Gestion Énergétiques", "Géoscience", "Mécanique 1", "Transfert de chaleur", "Langues étrangères 1", "Culture digitale"],
      ["Recherche opérationnelle et Statistique", "Circuits et Conversion d'Énergie Électromagnétique", "Mécanique 2", "Systèmes de Distribution d'Énergie", "Économie et Systèmes de Contrôle en Énergie", "Langues étrangères 2", "Compétences culturelles et artistiques"],
      ["Technique de l'intelligence artificielle", "Mathématiques et Traitement du Signal", "Systèmes de Géothermie et Biomasse", "Langues étrangères 3", "Génie Civil et Géotechnique", "Systèmes de Conversion d'Énergie Renouvelable", "Analyse numérique"],
      ["Sécurité Digitale Intégrée", "Mécanique 3", "Systèmes de Production d'Énergie Conventionnelle", "Langues étrangères 4", "Modélisation des Systèmes Énergétiques", "Gestion des projets et des entreprises", "Smart Réseaux Électriques"],
      ["Systèmes de Stockage d'Énergie", "Performances Énergétiques", "Systèmes d'Information et Machine Learning", "Gestion et politiques de l'environnement énergétique", "Éthique énergétique et comptabilité et économie", "Langues étrangères 5", "Compétences personnelles et de vie"],
      ["Projet fin d'étude (PFE)"],
    ],
  },
  {
    code: "STE-M-GEAH",
    nom: "Génie de l'Eau, de l'Assainissement et des Aménagements Hydroagricoles",
    type: "MASTER",
    duree: 2,
    semesters: [
      ["Physico-chimie de l'eau et du sol", "Gestion de l'eau", "Techniques de l'eau potable - Dessalement", "Système d'Hydraulique Urbaine", "Anglais professionnel & Communication", "Système d'Information et Bases de Donnée", "Gestion des risques et Développement Durable"],
      ["Hydrogéologie", "Système de Management Intégré", "Agro climatologie et Changement climatique", "Gestion de projet et Culture Entrepreneuriale", "SIG", "Traitement des eaux", "Mécanique de fluides et hydraulique"],
      ["Chimie appliquée à l'environnement et chimie organique", "Télédétection et photogrammétrie", "Bases fondamentales de l'irrigation", "Étude d'impact environnemental", "Les énergies renouvelables", "Génie des procédés pour l'environnement", "Gestion & Valorisation des déchets"],
      ["Projet de fin d'étude"],
    ],
  },
  {
    code: "STE-M-IMSI",
    nom: "Ingénierie et management des systèmes Industriels",
    type: "MASTER",
    duree: 2,
    semesters: [
      ["Communication en entreprise", "Intelligence artificielle", "Innovation Industrielle", "Management de projet industriel", "Lean manufacturing et Outils de la qualité", "Maîtrise opérationnelle de la qualité", "Management d'entreprise"],
      ["Langues Étrangères", "Méthodologie de recherche scientifique", "Supply chain et Logistique", "Management de la maintenance", "Gestion de production industrielle", "Management de la qualité et certification", "Projet pratique"],
      ["Management des systèmes SST et certification ISO 45001", "Gestion des déchets", "Management de l'énergie", "Développement durable", "Langues et techniques de communication", "Maintenance basée sur la fiabilité", "Management SST"],
      ["Management des systèmes intégrés QSE et audit", "Projet de fin d'étude"],
    ],
  },
];

function readOwnerDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const env = fs.readFileSync(envPath, "utf8");
  const owner = env.split(/\r?\n/).find((item) => item.startsWith("# DATABASE_URL="));
  const fallback = env.split(/\r?\n/).find((item) => item.startsWith("DATABASE_URL="));
  return (owner || fallback).replace(/^#?\s*DATABASE_URL=/, "").trim();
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
  const existing = await one(client, 'SELECT id_ecole FROM "Ecole" WHERE nom = $1', ["SupTech Environnement"]);
  if (existing) return existing.id_ecole;
  return (await one(client, 'INSERT INTO "Ecole" (universite_id, nom, type, est_suspendue) VALUES ($1, $2, $3, false) RETURNING id_ecole', [universiteId, "SupTech Environnement", "ECOLE"])).id_ecole;
}

async function ensureDepartement(client, ecoleId) {
  const existing = await one(client, 'SELECT id_departement FROM "Departement" WHERE code = $1', ["STE-ENV"]);
  if (existing) {
    await client.query('UPDATE "Departement" SET ecole_id = $1, nom = $2 WHERE id_departement = $3', [ecoleId, "Environnement et Énergies", existing.id_departement]);
    return existing.id_departement;
  }
  return (await one(client, 'INSERT INTO "Departement" (ecole_id, nom, code) VALUES ($1, $2, $3) RETURNING id_departement', [ecoleId, "Environnement et Énergies", "STE-ENV"])).id_departement;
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

async function ensureModule(client, code, nom) {
  const existing = await one(client, 'SELECT id_module FROM "Module" WHERE code = $1', [code]);
  if (existing) {
    await client.query('UPDATE "Module" SET nom = $1 WHERE id_module = $2', [nom, existing.id_module]);
    return existing.id_module;
  }
  return (await one(client, 'INSERT INTO "Module" (code, nom) VALUES ($1, $2) RETURNING id_module', [code, nom])).id_module;
}

async function ensureElement(client, moduleId, code, nom) {
  const existing = await one(client, 'SELECT id_element FROM "Element" WHERE module_id = $1 AND code = $2 LIMIT 1', [moduleId, code]);
  if (existing) {
    await client.query('UPDATE "Element" SET nom = $1 WHERE id_element = $2', [nom, existing.id_element]);
    return existing.id_element;
  }
  return (await one(client, 'INSERT INTO "Element" (module_id, code, nom, heures_cm, heures_td, heures_tp, max_cc, max_tp) VALUES ($1, $2, $3, 0, 0, 0, 3, 5) RETURNING id_element', [moduleId, code, nom])).id_element;
}

async function main() {
  const client = new Client({ connectionString: readOwnerDatabaseUrl() });
  client.on("error", (error) => console.error("PostgreSQL connection error:", error.message));
  await client.connect();

  try {
    const universiteId = await ensureUniversite(client);
    const campusMohammediaId = await ensureCampus(client, universiteId, "Campus Mohammedia", "Mohammedia", true);
    const ecoleId = await ensureEcole(client, universiteId);

    await client.query('INSERT INTO "EcoleCampus" (ecole_id, campus_id) VALUES ($1, $2) ON CONFLICT (ecole_id, campus_id) DO NOTHING', [ecoleId, campusMohammediaId]);

    const departementId = await ensureDepartement(client, ecoleId);
    await client.query('INSERT INTO "DepartementCampus" (departement_id, campus_id) VALUES ($1, $2) ON CONFLICT (departement_id, campus_id) DO NOTHING', [departementId, campusMohammediaId]);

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
      ecole: "SupTech Environnement",
      campus: ["Campus Mohammedia", "Campus Essaouira"],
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
