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

const formations = [
  {
    code: "SSI-PREPA",
    nom: "Classes Préparatoires Intégrées",
    type: "PREPA",
    duree: 2,
    semesters: [
      ["Algèbre de Base 1", "Analyse de base 1", "Électrostatique et Électrocinétique des courants continus", "Mécanique du point", "Chimie 1", "Langue 1 (Soft Skills)", "Méthodologie de Travail Universitaire"],
      ["Algèbre 2", "Analyse 2", "Électromagnétisme et Électrocinétique des courants alternatifs", "Thermodynamique générale", "Étude des systèmes / Informatique 1", "Langue 2", "Culture digitale"],
      ["Traitement de signal", "Langues 3", "Analyse 3", "Réduction et algèbre bilinéaire", "Chimie 2", "Mécanique du solide et systèmes", "Culture et compétences artistiques"],
      ["Électromagnétisme", "Développement personnel", "Automatique et Informatique 2", "Langues 4", "Probabilité et statistique", "Topologie et Calcul différentiel", "Optique géométrique / physique et laser"],
    ],
  },
  {
    code: "SSI-GI-SI",
    nom: "Génie Informatique - Option Systèmes d'Information",
    type: "CYCLE_INGENIEUR",
    duree: 3,
    semesters: [
      ["Recherche Opérationnelle & Optimisation", "Algorithmique / Programmation / Structures de Données", "Réseaux", "Architecture Ordinateurs", "OS", "TEC 1", "Langues 1"],
      ["Bases de Données", "Développement Web", "Architecture SI & UML", "Programmation Orientée Objet", "Statistiques et Analyse", "TEC 2", "Langues 2"],
      ["JEE", "XML", "Administration OS", "Théorie des langages", "Gestion projets", "TEC 3", "Langues 3"],
      ["Computer Vision", "IA et Machine Learning", "Développement mobile & Design Patterns", "Business Intelligence", "Administration BD ORACLE", "TEC 4", "Langues 4"],
      ["Management SI", "Gouvernance et Sécurité SI", "IoT", "Datamining", "Technologie .NET", "TEC 5", "Langues 5"],
      ["Projet de Fin d'Études (PFE)"],
    ],
  },
  {
    code: "SSI-GI-CYBER",
    nom: "Génie Informatique - Cybersécurité & Cyberdéfense",
    type: "CYCLE_INGENIEUR",
    duree: 3,
    semesters: [
      ["Recherche Opérationnelle & Optimisation", "Algorithmique / Programmation / Structures de Données", "Réseaux", "Architecture Ordinateurs", "OS", "TEC 1", "Langues 1"],
      ["Bases de Données", "Développement Web", "Architecture SI & UML", "Programmation Orientée Objet", "Statistiques et Analyse", "TEC 2", "Langues 2"],
      ["Administration OS", "Administration BD", "Cryptographie", "Réseaux avancés et Sécurité", "Droit et réglementation", "TEC 3", "Langues 3"],
      ["Cloud & IoT", "IA et Machine Learning", "Programmation des systèmes", "Gestion de projet", "Analyse malwares et forensique", "TEC 4", "Langues 4"],
      ["Détection / Analyse / Anticipation des attaques", "Cyber défense et résilience", "Deep Learning & Text Mining", "Piratage éthique", "Systèmes embarqués et sécurité", "TEC 5", "Langues 5"],
      ["Projet de Fin d'Études (PFE)"],
    ],
  },
  {
    code: "SSI-L-TDIA",
    nom: "Transformation Digitale et Intelligence Artificielle",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Intro à la Transformation Digitale", "Algorithmique & Programmation 1", "Maths pour l'Informatique", "Architecture Ordinateurs", "TEC 1", "Anglais 1"],
      ["Python Avancé", "Bases de Données 1", "Statistiques et Probabilités pour l'IA", "Environnement Économique et Digital", "TEC 2", "Langues 2"],
      ["Fondamentaux IA", "Développement Web 1", "Administration Systèmes Cloud", "Marketing Digital et Expérience Client", "TEC 3", "Langues 3"],
      ["Machine Learning et Data Science", "Big Data et NoSQL", "Analyse de Données / Visualisation", "Droit du Numérique", "TEC 4", "Langues 4"],
      ["Deep Learning", "Traitement Automatique du Langage (NLP)", "Cybersécurité", "Gestion de Projet Agile", "TEC 5", "Langues 5"],
      ["Stage Professionnel / Projet de Fin d'Études"],
    ],
  },
  {
    code: "SSI-L-MIAGE",
    nom: "MIAGE - Méthodes Informatiques Appliquées à la Gestion",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Mathématiques", "Probabilité et statistiques", "Microéconomie", "Base de l'informatique", "Web et réseaux", "Anglais", "TEC"],
      ["Mathématiques pour l'informatique", "Macroéconomie", "Algorithmique et programmation", "Architecture ordinateurs", "SGBD", "TEC 2", "Anglais 2"],
      ["Math financière", "Comptabilité générale", "Programmation avancée", "Conception orientée objet", "Marketing", "TEC 3", "Anglais 3"],
      ["Stratégie management", "Programmation évènementielle", "Développement web dynamique", "Comptabilité analytique", "Administration BD", "TEC 4", "Anglais 4"],
      ["Développement JEE", "OS", "Informatique décisionnelle", "Management & leadership", "Applications mobile & E-commerce", "TEC 5", "Anglais 5"],
      ["IA et Machine Learning", "Test et qualité des SI (ERP)", "Technologie .NET", "TEC 6", "Anglais 6", "PFE"],
    ],
  },
  {
    code: "SSI-L-CYBER",
    nom: "Cybersécurité",
    type: "LICENCE",
    duree: 3,
    semesters: [
      ["Introduction Informatique / Architecture", "Algorithmique & Programmation 1", "Systèmes d'Exploitation 1", "Mathématiques pour l'Informatique", "TEC 1", "Anglais 1"],
      ["Réseaux Informatiques 1", "Programmation Python Avancé", "Systèmes d'Exploitation 2", "Bases de Données 1", "Introduction Sécurité Informatique", "TEC 2"],
      ["Réseaux Informatiques 2 (CCNA 1)", "Administration Windows Server 1", "Administration Linux 1", "Bases de Données 2", "Développement Web 1", "Anglais 3"],
      ["Réseaux 3 (CCNA 2 / Sans Fil)", "Administration Windows 2 (AD)", "Administration Linux 2", "Virtualisation 1", "Programmation Réseau et Scripts", "Gestion de Projet"],
      ["Sécurité Réseaux", "Cryptographie", "Cloud Computing", "Sécurité SI", "Administration BD Avancée", "Préparation aux Certifications 1"],
      ["Stage professionnel / PFE"],
    ],
  },
  {
    code: "SSI-M-IASD",
    nom: "Intelligence Artificielle & Sciences de Données",
    type: "MASTER",
    duree: 2,
    semesters: [
      ["Programmation avancée (Python)", "Développement Web & XML", "Optimisation et Théorie des Graphes", "Développement Mobile", "Modélisation avancée"],
      ["Intelligence Artificielle", "Traitement Automatique du Langage Naturel (TALN)", "Visual Analytics", "Réseaux et Internet des Objets (IoT)", "Modélisation et Simulation"],
      ["Systèmes Multi-Agents", "Cloud Computing & Big Data", "Web Mining & Image Mining", "Machine Learning & Deep Learning", "Big Data & Data Warehouse"],
      ["Projet de Fin d'Études (PFE) - Mémoire et Soutenance"],
    ],
  },
  {
    code: "SSI-M-CYBER",
    nom: "Cyber Sécurité",
    type: "MASTER",
    duree: 2,
    semesters: [
      ["Programmation Avancée (Python)", "Routage Avancé", "Cryptographie et Sécurité Physique", "Sécurité des Réseaux Informatiques", "Administration OS"],
      ["Éthique du Piratage (Ethical Hacking)", "Droit et Réglementation", "Intelligence Artificielle pour la Sécurité", "Analyse des Malwares et Forensique", "Gestion de Projets"],
      ["Sécurité des Données Personnelles", "Cloud & Big Data", "Détection / Analyse et Anticipation des Attaques", "Blockchain et Sécurité", "Sécurité pour Systèmes Embarqués"],
      ["Projet de Fin d'Études (PFE) - Mémoire et Soutenance"],
    ],
  },
];

const semestreCode = (index) => `S${index + 1}`;

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase();
}

async function one(client, query, params = []) {
  const result = await client.query(query, params);
  return result.rows[0];
}

async function ensureUniversite(client) {
  const existing = await one(client, 'SELECT id_univ FROM "Universite" WHERE acronyme = $1', ["UIB"]);
  if (existing) return existing.id_univ;
  const created = await one(
    client,
    'INSERT INTO "Universite" (nom_complet, acronyme, statut) VALUES ($1, $2, $3) RETURNING id_univ',
    ["Université Internationale de Berkane", "UIB", "SEMI_PUBLIC"],
  );
  return created.id_univ;
}

async function ensureCampus(client, universiteId) {
  const existing = await one(client, 'SELECT id_campus FROM "Campus" WHERE nom = $1 AND ville = $2', ["Campus Mohammedia", "Mohammedia"]);
  if (existing) return existing.id_campus;
  const created = await one(
    client,
    'INSERT INTO "Campus" (universite_id, nom, ville, adresse, est_principal) VALUES ($1, $2, $3, $4, $5) RETURNING id_campus',
    [universiteId, "Campus Mohammedia", "Mohammedia", "Mohammedia, Maroc", true],
  );
  return created.id_campus;
}

async function ensureEcole(client, universiteId) {
  const existing = await one(client, 'SELECT id_ecole FROM "Ecole" WHERE nom = $1', ["SupTech Sciences Informatiques"]);
  if (existing) return existing.id_ecole;
  const created = await one(
    client,
    'INSERT INTO "Ecole" (universite_id, nom, type, est_suspendue) VALUES ($1, $2, $3, $4) RETURNING id_ecole',
    [universiteId, "SupTech Sciences Informatiques", "ECOLE", false],
  );
  return created.id_ecole;
}

async function ensureAnnee(client) {
  const active = await one(client, 'SELECT id_annee FROM "AnneeUniversitaire" WHERE est_active = true ORDER BY id_annee DESC LIMIT 1');
  if (active) return active.id_annee;
  const existing = await one(client, 'SELECT id_annee FROM "AnneeUniversitaire" WHERE libelle = $1', ["2025-2026"]);
  if (existing) {
    await client.query('UPDATE "AnneeUniversitaire" SET est_active = true WHERE id_annee = $1', [existing.id_annee]);
    return existing.id_annee;
  }
  const created = await one(
    client,
    'INSERT INTO "AnneeUniversitaire" (libelle, date_debut, date_fin, est_active) VALUES ($1, $2, $3, true) RETURNING id_annee',
    ["2025-2026", "2025-09-01", "2026-08-31"],
  );
  return created.id_annee;
}

async function ensureDepartement(client, ecoleId) {
  const existing = await one(client, 'SELECT id_departement FROM "Departement" WHERE code = $1', ["SSI-INFO"]);
  if (existing) {
    await client.query('UPDATE "Departement" SET ecole_id = $1, nom = $2 WHERE id_departement = $3', [ecoleId, "Informatique", existing.id_departement]);
    return existing.id_departement;
  }
  const created = await one(
    client,
    'INSERT INTO "Departement" (ecole_id, nom, code) VALUES ($1, $2, $3) RETURNING id_departement',
    [ecoleId, "Informatique", "SSI-INFO"],
  );
  return created.id_departement;
}

async function ensureFiliere(client, departementId, formation) {
  const existing = await one(client, 'SELECT id_filiere FROM "Filiere" WHERE code = $1', [formation.code]);
  if (existing) {
    await client.query(
      'UPDATE "Filiere" SET departement_id = $1, nom = $2, type = $3, duree_annees = $4, est_suspendue = false WHERE id_filiere = $5',
      [departementId, formation.nom, formation.type, formation.duree, existing.id_filiere],
    );
    return existing.id_filiere;
  }
  const created = await one(
    client,
    'INSERT INTO "Filiere" (departement_id, nom, code, type, duree_annees, est_suspendue) VALUES ($1, $2, $3, $4, $5, false) RETURNING id_filiere',
    [departementId, formation.nom, formation.code, formation.type, formation.duree],
  );
  return created.id_filiere;
}

async function ensureModule(client, code, nom) {
  const existing = await one(client, 'SELECT id_module FROM "Module" WHERE code = $1', [code]);
  if (existing) {
    await client.query('UPDATE "Module" SET nom = $1 WHERE id_module = $2', [nom, existing.id_module]);
    return existing.id_module;
  }
  const created = await one(client, 'INSERT INTO "Module" (code, nom) VALUES ($1, $2) RETURNING id_module', [code, nom]);
  return created.id_module;
}

async function ensureElement(client, moduleId, code, nom) {
  const existing = await one(client, 'SELECT id_element FROM "Element" WHERE module_id = $1 AND code = $2 LIMIT 1', [moduleId, code]);
  if (existing) {
    await client.query('UPDATE "Element" SET nom = $1 WHERE id_element = $2', [nom, existing.id_element]);
    return existing.id_element;
  }
  const created = await one(
    client,
    'INSERT INTO "Element" (module_id, code, nom, heures_cm, heures_td, heures_tp, max_cc, max_tp) VALUES ($1, $2, $3, 0, 0, 0, 3, 5) RETURNING id_element',
    [moduleId, code, nom],
  );
  return created.id_element;
}

async function main() {
  const client = new Client({ connectionString: readDatabaseUrl() });
  client.on("error", (error) => {
    console.error("PostgreSQL connection error:", error.message);
  });

  await client.connect();
  try {
    const universiteId = await ensureUniversite(client);
    const campusId = await ensureCampus(client, universiteId);
    const ecoleId = await ensureEcole(client, universiteId);
    await client.query(
      'INSERT INTO "EcoleCampus" (ecole_id, campus_id) VALUES ($1, $2) ON CONFLICT (ecole_id, campus_id) DO NOTHING',
      [ecoleId, campusId],
    );

    const departementId = await ensureDepartement(client, ecoleId);
    await client.query(
      'INSERT INTO "DepartementCampus" (departement_id, campus_id) VALUES ($1, $2) ON CONFLICT (departement_id, campus_id) DO NOTHING',
      [departementId, campusId],
    );

    const anneeId = await ensureAnnee(client);

    let filiereCount = 0;
    let moduleCount = 0;
    let elementCount = 0;

    for (const formation of formations) {
      await client.query("BEGIN");
      const filiereId = await ensureFiliere(client, departementId, formation);
      filiereCount += 1;

      for (let semesterIndex = 0; semesterIndex < formation.semesters.length; semesterIndex += 1) {
        const semestre = semestreCode(semesterIndex);
        const modules = formation.semesters[semesterIndex];

        for (let moduleIndex = 0; moduleIndex < modules.length; moduleIndex += 1) {
          const moduleName = modules[moduleIndex];
          const moduleCode = `${formation.code}-${semestre}-M${String(moduleIndex + 1).padStart(2, "0")}`;
          const elementCode = `${moduleCode}-E1`;
          const moduleId = await ensureModule(client, moduleCode, moduleName);
          const elementId = await ensureElement(client, moduleId, elementCode, moduleName);

          await client.query(
            'INSERT INTO "PlanEtude" (filiere_id, module_id, semestre, annee_id) VALUES ($1, $2, $3, $4) ON CONFLICT (filiere_id, module_id, annee_id) DO UPDATE SET semestre = EXCLUDED.semestre',
            [filiereId, moduleId, semestre, anneeId],
          );

          await client.query(
            'INSERT INTO "ElementFiliere" (element_id, filiere_id, poids) VALUES ($1, $2, 100) ON CONFLICT (element_id, filiere_id) DO UPDATE SET poids = 100',
            [elementId, filiereId],
          );

          moduleCount += 1;
          elementCount += 1;
        }
      }
      await client.query("COMMIT");
    }

    console.log(JSON.stringify({
      status: "ok",
      ecole: "SupTech Sciences Informatiques",
      filieres: filiereCount,
      modules: moduleCount,
      elements: elementCount,
      annee_id: anneeId,
    }, null, 2));
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {}
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
