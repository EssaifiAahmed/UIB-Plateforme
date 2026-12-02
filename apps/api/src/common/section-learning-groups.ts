const GROUP_TYPES = ["TD", "TP"] as const;
const GROUP_NUMBERS = [1, 2] as const;

/**
 * Each section has two TD groups and two TP groups. The legacy groupe_id on an
 * inscription remains its TD group, while InscriptionGroupe records both TD
 * and TP memberships.
 */
export async function ensureLearningGroupInfrastructure(tx: any) {
  await tx.$executeRawUnsafe('DROP INDEX IF EXISTS "Groupe_section_id_numero_key"');
  await tx.$executeRawUnsafe(
    'CREATE UNIQUE INDEX IF NOT EXISTS "Groupe_section_id_numero_type_key" ON "Groupe"("section_id", "numero", "type")',
  );
  await tx.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "InscriptionGroupe" (
      "inscription_id" INTEGER NOT NULL,
      "groupe_id" INTEGER NOT NULL,
      "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "InscriptionGroupe_pkey" PRIMARY KEY ("inscription_id", "groupe_id"),
      CONSTRAINT "InscriptionGroupe_inscription_id_fkey"
        FOREIGN KEY ("inscription_id") REFERENCES "InscriptionAnnuelle"("id_inscription") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "InscriptionGroupe_groupe_id_fkey"
        FOREIGN KEY ("groupe_id") REFERENCES "Groupe"("id_groupe") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await tx.$executeRawUnsafe(
    'CREATE INDEX IF NOT EXISTS "InscriptionGroupe_groupe_id_idx" ON "InscriptionGroupe"("groupe_id")',
  );
}

export async function ensureSectionLearningGroups(tx: any, sectionId: number) {
  await ensureLearningGroupInfrastructure(tx);

  for (const type of GROUP_TYPES) {
    for (const numero of GROUP_NUMBERS) {
      await tx.groupe.upsert({
        where: {
          section_id_numero_type: { section_id: sectionId, numero, type },
        },
        create: { section_id: sectionId, numero, type },
        update: {},
      });
    }
  }

  const groups = await tx.groupe.findMany({
    where: { section_id: sectionId, type: { in: [...GROUP_TYPES] as any } },
    orderBy: [{ type: "asc" }, { numero: "asc" }],
  });

  return {
    td: groups.filter((group: any) => group.type === "TD"),
    tp: groups.filter((group: any) => group.type === "TP"),
  };
}

export async function assignInscriptionToLearningGroups(
  tx: any,
  inscriptionId: number,
  sectionId: number,
) {
  const groups = await ensureSectionLearningGroups(tx, sectionId);
  const selected: any[] = [];

  for (const typeGroups of [groups.td, groups.tp]) {
    const sorted = await Promise.all(
      typeGroups.map(async (group: any) => ({
        group,
        count: await tx.inscriptionGroupe.count({ where: { groupe_id: group.id_groupe } }),
      })),
    );
    selected.push(sorted.sort((left: any, right: any) => left.count - right.count || left.group.numero - right.group.numero)[0].group);
  }

  await tx.inscriptionGroupe.deleteMany({ where: { inscription_id: inscriptionId } });
  await tx.inscriptionGroupe.createMany({
    data: selected.map((group) => ({ inscription_id: inscriptionId, groupe_id: group.id_groupe })),
    skipDuplicates: true,
  });
  await tx.inscriptionAnnuelle.update({
    where: { id_inscription: inscriptionId },
    data: { groupe_id: selected.find((group) => group.type === "TD")?.id_groupe ?? null },
  });

  return selected;
}

export async function backfillSectionLearningGroupMemberships(tx: any, sectionId: number) {
  await ensureSectionLearningGroups(tx, sectionId);
  const inscriptions = await tx.inscriptionAnnuelle.findMany({
    where: {
      groupe: { section_id: sectionId },
      status: { notIn: ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any },
    },
    select: { id_inscription: true },
  });

  for (const inscription of inscriptions) {
    const membershipCount = await tx.inscriptionGroupe.count({
      where: { inscription_id: inscription.id_inscription },
    });
    if (membershipCount !== 2) {
      await assignInscriptionToLearningGroups(tx, inscription.id_inscription, sectionId);
    }
  }
}

export function formatLearningGroup(group: any) {
  if (!group) return "";
  return `${group.type || "Groupe"} ${group.numero}`;
}
