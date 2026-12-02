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

function normalizeModuleName(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/\b(langues?)\b/g, "langue")
    .replace(/\b(etrangeres?)\b/g, "etrangere")
    .replace(/\b(francais|anglais|fr|en)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function chooseCanonicalName(rows) {
  return [...rows]
    .sort((a, b) => {
      const scoreA = (a.nom.match(/[A-ZÉÈÀÙÂÊÎÔÛÇ]/g) || []).length + (a.nom.includes("�") ? -100 : 0);
      const scoreB = (b.nom.match(/[A-ZÉÈÀÙÂÊÎÔÛÇ]/g) || []).length + (b.nom.includes("�") ? -100 : 0);
      return scoreB - scoreA || a.id_module - b.id_module;
    })[0].nom;
}

function clusterModules(rows) {
  const modules = new Map();

  for (const row of rows) {
    if (!modules.has(row.id_module)) {
      modules.set(row.id_module, {
        id_module: row.id_module,
        code: row.code,
        nom: row.nom,
        plans: [],
      });
    }
    if (row.filiere_id && row.annee_id) {
      modules.get(row.id_module).plans.push({
        filiere_id: row.filiere_id,
        annee_id: row.annee_id,
        semestre: row.semestre,
      });
    }
  }

  const clusters = [];
  for (const module of [...modules.values()].sort((a, b) => a.id_module - b.id_module)) {
    const planKeys = module.plans.map((plan) => `${plan.filiere_id}:${plan.annee_id}`);
    let target = clusters.find((cluster) => planKeys.every((key) => !cluster.planKeys.has(key)));

    if (!target) {
      target = { modules: [], planKeys: new Set() };
      clusters.push(target);
    }

    target.modules.push(module);
    for (const key of planKeys) target.planKeys.add(key);
  }

  return clusters.filter((cluster) => cluster.modules.length > 1);
}

async function main() {
  const client = new Client({ connectionString: readDatabaseUrl() });
  await client.connect();

  const usage = await client.query(`
    SELECT
      m.id_module,
      m.code,
      m.nom,
      pe.filiere_id,
      pe.annee_id,
      pe.semestre::text AS semestre
    FROM "Module" m
    LEFT JOIN "PlanEtude" pe ON pe.module_id = m.id_module
    ORDER BY m.id_module
  `);

  const byName = new Map();
  for (const row of usage.rows) {
    const key = normalizeModuleName(row.nom);
    if (!key) continue;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(row);
  }

  const mergeClusters = [];
  for (const [key, rows] of byName.entries()) {
    const uniqueModules = new Set(rows.map((row) => row.id_module));
    if (uniqueModules.size < 2) continue;

    for (const cluster of clusterModules(rows)) {
      const canonical = cluster.modules[0];
      const duplicates = cluster.modules.slice(1);
      mergeClusters.push({
        key,
        canonical,
        duplicates,
        canonicalName: chooseCanonicalName(cluster.modules),
      });
    }
  }

  let modulesDeleted = 0;
  let plansMoved = 0;
  let elementsMoved = 0;
  const examples = [];

  await client.query("BEGIN");
  try {
    for (const merge of mergeClusters) {
      await client.query(
        'UPDATE "Module" SET nom = $1 WHERE id_module = $2',
        [merge.canonicalName, merge.canonical.id_module],
      );

      for (const duplicate of merge.duplicates) {
        const movedPlans = await client.query(
          'UPDATE "PlanEtude" SET module_id = $1 WHERE module_id = $2',
          [merge.canonical.id_module, duplicate.id_module],
        );
        const movedElements = await client.query(
          'UPDATE "Element" SET module_id = $1 WHERE module_id = $2',
          [merge.canonical.id_module, duplicate.id_module],
        );

        await client.query('DELETE FROM "Module" WHERE id_module = $1', [duplicate.id_module]);

        modulesDeleted += 1;
        plansMoved += movedPlans.rowCount;
        elementsMoved += movedElements.rowCount;

        if (examples.length < 12) {
          examples.push({
            module: merge.canonicalName,
            kept: merge.canonical.code,
            removed: duplicate.code,
          });
        }
      }
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }

  console.log(JSON.stringify({
    status: "ok",
    merge_clusters: mergeClusters.length,
    modules_deleted: modulesDeleted,
    plans_moved: plansMoved,
    elements_moved: elementsMoved,
    examples,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
