const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { Client } = require("pg");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");
const defaultPassword = process.env.DP_DEFAULT_PASSWORD || "password123";

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const env = fs.readFileSync(envPath, "utf8");
  const line = env.split(/\r?\n/).find((item) => item.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

const dpProfiles = {
  "SupTech Santé::Campus Mohammedia": {
    prenom: "Fatima",
    nom: "Cherkaoui",
    cin: "DPSTSMOH001",
    email: "dp.sante.mohammedia@uib.ma",
    telephone: "+212600100001",
    sexe: "F",
    date_naissance: "1975-07-10",
  },
  "SupTech Santé::Campus Essaouira": {
    prenom: "Driss",
    nom: "Ait Sante",
    cin: "DPSTSESA001",
    email: "dp.sante.essaouira@uib.ma",
    telephone: "+212600100002",
    sexe: "M",
    date_naissance: "1978-03-18",
  },
  "SupTech Environnement::Campus Mohammedia": {
    prenom: "Ahmed",
    nom: "Alami",
    cin: "DPSTEMOH001",
    email: "dp.environnement.mohammedia@uib.ma",
    telephone: "+212600100003",
    sexe: "M",
    date_naissance: "1980-05-12",
  },
  "SupTech Environnement::Campus Essaouira": {
    prenom: "Youssef",
    nom: "El Hassan",
    cin: "DPSTEESA001",
    email: "dp.environnement.essaouira@uib.ma",
    telephone: "+212600100004",
    sexe: "M",
    date_naissance: "1979-11-04",
  },
  "SupTech Sciences Informatiques::Campus Mohammedia": {
    prenom: "Yassine",
    nom: "Kamal",
    cin: "DPSSIMOH001",
    email: "dp.informatique.mohammedia@uib.ma",
    telephone: "+212600100005",
    sexe: "M",
    date_naissance: "1982-09-25",
  },
};

function slug(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/suptech|campus|sciences|technologies/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.+/g, ".");
}

function fallbackProfile(pair) {
  const ecoleSlug = slug(pair.ecole);
  const campusSlug = slug(pair.campus);
  return {
    prenom: "Directeur",
    nom: `${pair.ecole} ${pair.ville}`.slice(0, 80),
    cin: `DP${pair.id_ecole}${pair.id_campus}`.padEnd(10, "0"),
    email: `dp.${ecoleSlug}.${campusSlug}@uib.ma`,
    telephone: `+2126001${String(pair.id_ecole).padStart(2, "0")}${String(pair.id_campus).padStart(2, "0")}`,
    sexe: "M",
    date_naissance: "1980-01-01",
  };
}

async function one(client, query, params = []) {
  const result = await client.query(query, params);
  return result.rows[0];
}

async function ensurePersonne(client, profile) {
  const existingByEmail = await one(
    client,
    'SELECT id_personne FROM "Personne" WHERE email_academique = $1 OR email_personnel = $1',
    [profile.email],
  );

  if (existingByEmail) {
    await client.query(
      `UPDATE "Personne"
       SET nom = $1, prenom = $2, cin = COALESCE(cin, $3), email_academique = $4,
           telephone = $5, sexe = $6, nationalite = COALESCE(nationalite, 'Marocaine'),
           date_naissance = COALESCE(date_naissance, $7::date)
       WHERE id_personne = $8`,
      [
        profile.nom,
        profile.prenom,
        profile.cin,
        profile.email,
        profile.telephone,
        profile.sexe,
        profile.date_naissance,
        existingByEmail.id_personne,
      ],
    );
    return existingByEmail.id_personne;
  }

  const existingByCin = await one(
    client,
    'SELECT id_personne FROM "Personne" WHERE cin = $1',
    [profile.cin],
  );

  if (existingByCin) {
    await client.query(
      `UPDATE "Personne"
       SET nom = $1, prenom = $2, email_academique = $3, telephone = $4, sexe = $5,
           nationalite = COALESCE(nationalite, 'Marocaine'),
           date_naissance = COALESCE(date_naissance, $6::date)
       WHERE id_personne = $7`,
      [
        profile.nom,
        profile.prenom,
        profile.email,
        profile.telephone,
        profile.sexe,
        profile.date_naissance,
        existingByCin.id_personne,
      ],
    );
    return existingByCin.id_personne;
  }

  const created = await one(
    client,
    `INSERT INTO "Personne"
      (nom, prenom, cin, email_academique, telephone, sexe, nationalite, date_naissance)
     VALUES ($1, $2, $3, $4, $5, $6, 'Marocaine', $7::date)
     RETURNING id_personne`,
    [
      profile.nom,
      profile.prenom,
      profile.cin,
      profile.email,
      profile.telephone,
      profile.sexe,
      profile.date_naissance,
    ],
  );

  return created.id_personne;
}

async function ensureCompte(client, personneId, profile, passwordHash) {
  const existing = await one(
    client,
    'SELECT id_compte FROM "CompteUtilisateur" WHERE personne_id = $1',
    [personneId],
  );

  if (existing) {
    await client.query(
      `UPDATE "CompteUtilisateur"
       SET email_connexion = $1, mot_de_passe_hash = $2, email_verifie = true,
           role_principal = 'PERSONNEL', status = 'ACTIF'
       WHERE id_compte = $3`,
      [profile.email, passwordHash, existing.id_compte],
    );
    return existing.id_compte;
  }

  const created = await one(
    client,
    `INSERT INTO "CompteUtilisateur"
      (personne_id, email_connexion, mot_de_passe_hash, email_verifie, role_principal, status)
     VALUES ($1, $2, $3, true, 'PERSONNEL', 'ACTIF')
     RETURNING id_compte`,
    [personneId, profile.email, passwordHash],
  );

  return created.id_compte;
}

async function main() {
  const client = new Client({ connectionString: readDatabaseUrl() });
  await client.connect();

  const pairs = await client.query(`
    SELECT e.id_ecole, e.nom AS ecole, c.id_campus, c.nom AS campus, c.ville
    FROM "EcoleCampus" ec
    JOIN "Ecole" e ON e.id_ecole = ec.ecole_id
    JOIN "Campus" c ON c.id_campus = ec.campus_id
    ORDER BY e.nom, c.nom
  `);

  const passwordHash = await bcrypt.hash(defaultPassword, 10);
  const accounts = [];

  await client.query("BEGIN");
  try {
    for (const pair of pairs.rows) {
      const profile = dpProfiles[`${pair.ecole}::${pair.campus}`] || fallbackProfile(pair);

      const personneId = await ensurePersonne(client, profile);
      await ensureCompte(client, personneId, profile, passwordHash);

      const existingDp = await one(
        client,
        'SELECT id_dp, personne_id FROM "DirecteurPedagogique" WHERE ecole_id = $1 AND campus_id = $2',
        [pair.id_ecole, pair.id_campus],
      );

      if (existingDp) {
        await client.query(
          'UPDATE "DirecteurPedagogique" SET personne_id = $1 WHERE id_dp = $2',
          [personneId, existingDp.id_dp],
        );
      } else {
        await client.query(
          'INSERT INTO "DirecteurPedagogique" (personne_id, ecole_id, campus_id) VALUES ($1, $2, $3)',
          [personneId, pair.id_ecole, pair.id_campus],
        );
      }

      accounts.push({
        ecole: pair.ecole,
        campus: pair.campus,
        email: profile.email,
        nom: `${profile.prenom} ${profile.nom}`,
      });
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }

  console.log(JSON.stringify({ status: "ok", password: defaultPassword, accounts }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
