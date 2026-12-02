const fs = require("fs");
const path = require("path");
const bcrypt = require("../apps/api/node_modules/bcryptjs");
const { Client } = require("../apps/api/node_modules/pg");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");
const defaultPassword = process.env.DEFAULT_ACCOUNT_PASSWORD || "password123";

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const env = fs.readFileSync(envPath, "utf8");
  const line = env.split(/\r?\n/).find((item) => item.startsWith("DATABASE_URL="));
  if (!line) throw new Error("DATABASE_URL introuvable dans apps/api/.env.development");
  return line.replace(/^DATABASE_URL=/, "").trim();
}

async function one(client, query, params = []) {
  const result = await client.query(query, params);
  return result.rows[0];
}

async function ensurePersonne(client, profile) {
  const existing = await one(
    client,
    `SELECT id_personne
     FROM "Personne"
     WHERE email_academique = $1 OR email_personnel = $1 OR cin = $2`,
    [profile.email, profile.cin],
  );

  if (existing) {
    await client.query(
      `UPDATE "Personne"
       SET nom = $1,
           prenom = $2,
           cin = COALESCE(cin, $3),
           email_academique = $4,
           telephone = $5,
           sexe = $6,
           nationalite = COALESCE(nationalite, 'Marocaine'),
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
        existing.id_personne,
      ],
    );
    return existing.id_personne;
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

async function ensureCompte(client, personneId, email, rolePrincipal, passwordHash) {
  const existing = await one(
    client,
    `SELECT id_compte
     FROM "CompteUtilisateur"
     WHERE personne_id = $1 OR email_connexion = $2`,
    [personneId, email],
  );

  if (existing) {
    await client.query(
      `UPDATE "CompteUtilisateur"
       SET personne_id = $1,
           email_connexion = $2,
           mot_de_passe_hash = $3,
           email_verifie = true,
           role_principal = $4,
           status = 'ACTIF',
           otp_code = NULL,
           otp_expiration = NULL
       WHERE id_compte = $5`,
      [personneId, email, passwordHash, rolePrincipal, existing.id_compte],
    );
    return existing.id_compte;
  }

  const created = await one(
    client,
    `INSERT INTO "CompteUtilisateur"
      (personne_id, email_connexion, mot_de_passe_hash, email_verifie, role_principal, status)
     VALUES ($1, $2, $3, true, $4, 'ACTIF')
     RETURNING id_compte`,
    [personneId, email, passwordHash, rolePrincipal],
  );

  return created.id_compte;
}

async function ensureServiceScolarite(client, ecoleId) {
  const existing = await one(
    client,
    `SELECT id_service FROM "ServiceScolarite" WHERE ecole_id = $1 ORDER BY id_service LIMIT 1`,
    [ecoleId],
  );
  if (existing) return existing.id_service;

  const created = await one(
    client,
    `INSERT INTO "ServiceScolarite" (ecole_id, nom)
     VALUES ($1, 'Service Scolarite')
     RETURNING id_service`,
    [ecoleId],
  );
  return created.id_service;
}

async function ensureRole(client, table, idColumn, personneId, extraColumns = {}, whereColumn = "personne_id") {
  const existing = await one(
    client,
    `SELECT ${idColumn} FROM "${table}" WHERE ${whereColumn} = $1`,
    [personneId],
  );

  const columns = Object.keys(extraColumns);
  const values = Object.values(extraColumns);

  if (existing) {
    if (columns.length > 0) {
      const assignments = columns.map((column, index) => `${column} = $${index + 1}`).join(", ");
      await client.query(
        `UPDATE "${table}" SET ${assignments} WHERE ${whereColumn} = $${columns.length + 1}`,
        [...values, personneId],
      );
    }
    return existing[idColumn.toLowerCase()] || existing[idColumn];
  }

  const insertColumns = ["personne_id", ...columns];
  const placeholders = insertColumns.map((_, index) => `$${index + 1}`).join(", ");
  const created = await one(
    client,
    `INSERT INTO "${table}" (${insertColumns.join(", ")})
     VALUES (${placeholders})
     RETURNING ${idColumn}`,
    [personneId, ...values],
  );
  return created[idColumn.toLowerCase()] || created[idColumn];
}

async function main() {
  const client = new Client({ connectionString: readDatabaseUrl() });
  await client.connect();

  const campus = await one(client, `SELECT id_campus, nom FROM "Campus" ORDER BY id_campus LIMIT 1`);
  const ecole = await one(client, `SELECT id_ecole, nom FROM "Ecole" ORDER BY id_ecole LIMIT 1`);
  const filiere = await one(client, `SELECT id_filiere FROM "Filiere" ORDER BY id_filiere LIMIT 1`);
  const annee = await one(client, `SELECT id_annee FROM "AnneeUniversitaire" WHERE est_active = true ORDER BY id_annee LIMIT 1`);
  let niveau = await one(client, `SELECT id_niveau FROM "NiveauEtude" ORDER BY id_niveau LIMIT 1`);

  if (!campus || !ecole) {
    throw new Error("Impossible de creer les comptes: campus ou ecole introuvable.");
  }

  const passwordHash = await bcrypt.hash(defaultPassword, 10);
  const serviceId = await ensureServiceScolarite(client, ecole.id_ecole);

  await client.query("BEGIN");
  const accounts = [];

  try {
    const profiles = [
      {
        role: "SUPER_ADMIN",
        rolePrincipal: "PERSONNEL",
        prenom: "Admin",
        nom: "Demo",
        cin: "ADMDEMO001",
        email: "admin.demo@uib.ma",
        telephone: "+212610000000",
        sexe: "M",
        date_naissance: "1985-01-01",
      },
      {
        role: "ETUDIANT",
        rolePrincipal: "ETUDIANT",
        prenom: "Etudiant",
        nom: "Demo",
        cin: "ETUDEMO001",
        email: "etudiant.demo@uib.ma",
        telephone: "+212610000001",
        sexe: "M",
        date_naissance: "2003-01-15",
      },
      {
        role: "PROFESSEUR",
        rolePrincipal: "PROFESSEUR",
        prenom: "Professeur",
        nom: "Demo",
        cin: "PROFDEMO01",
        email: "professeur.demo@uib.ma",
        telephone: "+212610000002",
        sexe: "M",
        date_naissance: "1982-03-20",
      },
      {
        role: "AGENT_FINANCE",
        rolePrincipal: "PERSONNEL",
        prenom: "Agent",
        nom: "Finance",
        cin: "FINDEMO001",
        email: "finance.demo@uib.ma",
        telephone: "+212610000003",
        sexe: "F",
        date_naissance: "1990-05-12",
      },
      {
        role: "AGENT_SCOLARITE",
        rolePrincipal: "PERSONNEL",
        prenom: "Agent",
        nom: "Scolarite",
        cin: "SCOLDEMO01",
        email: "scolarite.demo@uib.ma",
        telephone: "+212610000004",
        sexe: "F",
        date_naissance: "1991-08-18",
      },
      {
        role: "AGENT_RH",
        rolePrincipal: "PERSONNEL",
        prenom: "Agent",
        nom: "RH",
        cin: "RHDEMO0001",
        email: "rh.demo@uib.ma",
        telephone: "+212610000005",
        sexe: "F",
        date_naissance: "1989-04-09",
      },
    ];

    for (const profile of profiles) {
      const personneId = await ensurePersonne(client, profile);

      const director = await one(
        client,
        `SELECT id_dp FROM "DirecteurPedagogique" WHERE personne_id = $1`,
        [personneId],
      );
      if (director) {
        accounts.push({ role: profile.role, email: profile.email, status: "skipped_director" });
        continue;
      }

      await ensureCompte(client, personneId, profile.email, profile.rolePrincipal, passwordHash);

      if (profile.role === "SUPER_ADMIN") {
        await ensureRole(client, "SuperAdmin", "id_superadmin", personneId);
      }

      if (profile.role === "ETUDIANT") {
        await ensureRole(client, "Etudiant", "id_etudiant", personneId, {
          campus_id: campus.id_campus,
          code_apogee: "APG-DEMO-0001",
          code_massar: "MASSARDEMO01",
          dernier_diplome: "bac",
        });

        if (annee && filiere) {
          if (!niveau) {
            niveau = await one(
              client,
              `INSERT INTO "NiveauEtude" (code, nom, nb_semestres)
               VALUES ('N1', 'Premiere annee', 2)
               RETURNING id_niveau`,
            );
          }
          const etudiant = await one(client, `SELECT id_etudiant FROM "Etudiant" WHERE personne_id = $1`, [personneId]);
          await client.query(
            `INSERT INTO "InscriptionAnnuelle" (etudiant_id, annee_id, filiere_id, niveau_id, status)
             VALUES ($1, $2, $3, $4, 'ACTIVE')
             ON CONFLICT (etudiant_id, annee_id)
             DO UPDATE SET filiere_id = EXCLUDED.filiere_id, niveau_id = EXCLUDED.niveau_id, status = 'ACTIVE'`,
            [etudiant.id_etudiant, annee.id_annee, filiere.id_filiere, niveau.id_niveau],
          );
        }
      }

      if (profile.role === "PROFESSEUR") {
        await ensureRole(client, "Professeur", "id_prof", personneId, {
          statut: "PERMANENT",
          type_contrat: "CDI",
          date_recrutement: "2024-09-01",
          charge_horaire_min: 192,
          ecole_id: ecole.id_ecole,
          campus_id: campus.id_campus,
        });
      }

      if (profile.role === "AGENT_FINANCE") {
        await ensureRole(client, "AgentFinance", "id_agent_fin", personneId, {
          campus_id: campus.id_campus,
        });
      }

      if (profile.role === "AGENT_SCOLARITE") {
        await ensureRole(client, "AgentScolarite", "id_agent", personneId, {
          service_id: serviceId,
        });
      }

      if (profile.role === "AGENT_RH") {
        await ensureRole(client, "AgentRH", "id_rh", personneId, {
          campus_id: campus.id_campus,
        });
      }

      accounts.push({
        role: profile.role,
        email: profile.email,
        password: defaultPassword,
        status: "ready",
      });
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }

  console.log(JSON.stringify({ status: "ok", accounts }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
