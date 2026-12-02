const fs = require("fs");
const path = require("path");
const bcrypt = require("../apps/api/node_modules/bcryptjs");
const { Client } = require("../apps/api/node_modules/pg");

const envPath = path.join(__dirname, "..", "apps", "api", ".env.development");
const defaultPassword = "password123";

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
    `SELECT id_personne FROM "Personne" WHERE email_academique = $1 OR email_personnel = $1`,
    [profile.email]
  );

  if (existing) {
    await client.query(
      `UPDATE "Personne"
       SET nom = $1, prenom = $2, cin = COALESCE(cin, $3), email_academique = $4,
           telephone = $5, sexe = $6, nationalite = 'Marocaine', date_naissance = $7::date
       WHERE id_personne = $8`,
      [
        profile.nom,
        profile.prenom,
        profile.cin,
        profile.email,
        profile.telephone,
        profile.sexe,
        profile.date_naissance,
        existing.id_personne
      ]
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
      profile.date_naissance
    ]
  );
  return created.id_personne;
}

async function ensureCompte(client, personneId, email, rolePrincipal, passwordHash) {
  const existing = await one(
    client,
    `SELECT id_compte FROM "CompteUtilisateur" WHERE personne_id = $1 OR email_connexion = $2`,
    [personneId, email]
  );

  if (existing) {
    await client.query(
      `UPDATE "CompteUtilisateur"
       SET email_connexion = $1, mot_de_passe_hash = $2, email_verifie = true,
           role_principal = $3, status = 'ACTIF'
       WHERE id_compte = $4`,
      [email, passwordHash, rolePrincipal, existing.id_compte]
    );
    return existing.id_compte;
  }

  const created = await one(
    client,
    `INSERT INTO "CompteUtilisateur"
      (personne_id, email_connexion, mot_de_passe_hash, email_verifie, role_principal, status)
     VALUES ($1, $2, $3, true, $4, 'ACTIF')
     RETURNING id_compte`,
    [personneId, email, passwordHash, rolePrincipal]
  );
  return created.id_compte;
}

async function ensureServiceScolarite(client, ecoleId, serviceNom) {
  const existing = await one(
    client,
    `SELECT id_service FROM "ServiceScolarite" WHERE ecole_id = $1 LIMIT 1`,
    [ecoleId]
  );

  if (existing) {
    await client.query(
      `UPDATE "ServiceScolarite" SET nom = $1 WHERE id_service = $2`,
      [serviceNom, existing.id_service]
    );
    return existing.id_service;
  }

  const created = await one(
    client,
    `INSERT INTO "ServiceScolarite" (ecole_id, nom)
     VALUES ($1, $2)
     RETURNING id_service`,
    [ecoleId, serviceNom]
  );
  return created.id_service;
}

async function main() {
  const connectionString = readDatabaseUrl();
  console.log("Connecting to Database...");
  const client = new Client({ connectionString });
  await client.connect();

  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  const agentsToSetup = [
    {
      ecoleId: 4, // SupTech Santé
      serviceNom: "Service Scolarité SupTech Santé",
      profile: {
        nom: "Scolarité",
        prenom: "Santé",
        cin: "SCOLASANTE01",
        email: "scolarite.demo@uib.ma",
        telephone: "+212611111111",
        sexe: "F",
        date_naissance: "1990-01-01"
      }
    },
    {
      ecoleId: 2, // SupTech Sciences Informatiques
      serviceNom: "Service Scolarité SupTech Informatique",
      profile: {
        nom: "Scolarité",
        prenom: "Informatique",
        cin: "SCOLAINFO01",
        email: "scolarite.info@uib.ma",
        telephone: "+212622222222",
        sexe: "M",
        date_naissance: "1991-02-02"
      }
    },
    {
      ecoleId: 3, // SupTech Environnement
      serviceNom: "Service Scolarité SupTech Environnement",
      profile: {
        nom: "Scolarité",
        prenom: "Environnement",
        cin: "SCOLAENV01",
        email: "scolarite.env@uib.ma",
        telephone: "+212633333333",
        sexe: "M",
        date_naissance: "1992-03-03"
      }
    }
  ];

  await client.query("BEGIN");
  try {
    for (const agent of agentsToSetup) {
      console.log(`Setting up Agent for school ID ${agent.ecoleId} (${agent.profile.email})...`);

      // 1. Ensure ServiceScolarite exists for the school
      const serviceId = await ensureServiceScolarite(client, agent.ecoleId, agent.serviceNom);

      // 2. Ensure Personne exists
      const personneId = await ensurePersonne(client, agent.profile);

      // 3. Ensure CompteUtilisateur exists with PERSONNEL role
      await ensureCompte(client, personneId, agent.profile.email, "PERSONNEL", passwordHash);

      // 4. Ensure AgentScolarite profile exists and points to the ServiceScolarite
      const existingAgent = await one(
        client,
        `SELECT id_agent FROM "AgentScolarite" WHERE personne_id = $1`,
        [personneId]
      );

      if (existingAgent) {
        await client.query(
          `UPDATE "AgentScolarite" SET service_id = $1 WHERE id_agent = $2`,
          [serviceId, existingAgent.id_agent]
        );
        console.log(`Updated AgentScolarite id: ${existingAgent.id_agent} to service_id: ${serviceId}`);
      } else {
        const newAgent = await one(
          client,
          `INSERT INTO "AgentScolarite" (personne_id, service_id)
           VALUES ($1, $2)
           RETURNING id_agent`,
          [personneId, serviceId]
        );
        console.log(`Created new AgentScolarite id: ${newAgent.id_agent} for service_id: ${serviceId}`);
      }
    }

    await client.query("COMMIT");
    console.log("Scolarité Agents configuration completed successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error during agents configuration:", error);
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
