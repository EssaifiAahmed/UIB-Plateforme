type AssignmentScope = {
  filiereId: number;
  anneeId: number;
  niveauId: number;
  inscriptionId?: number;
};

import {
  assignInscriptionToLearningGroups,
  ensureSectionLearningGroups,
} from "./section-learning-groups";

const inactiveStatuses = ["ABANDONNEE", "SUSPENDUE", "REFUSEE"] as any;

export async function autoAssignSections(tx: any, scope: AssignmentScope) {
  const sections = await tx.section.findMany({
    where: {
      filiere_id: scope.filiereId,
      annee_id: scope.anneeId,
      niveau_id: scope.niveauId,
      capacite_max: { not: null },
    },
    orderBy: { numero: "asc" },
    include: {
      groupes: {
        orderBy: { numero: "asc" },
      },
    },
  });

  if (!sections.length) {
    return { assigned: 0 };
  }

  // Serialize assignments for the same academic scope. Without this lock, two
  // concurrent student creations can both observe the last free place and
  // overfill a section.
  await tx.$queryRaw`
    SELECT id_section
    FROM "Section"
    WHERE filiere_id = ${scope.filiereId}
      AND annee_id = ${scope.anneeId}
      AND niveau_id = ${scope.niveauId}
    ORDER BY id_section
    FOR UPDATE
  `;

  const learningGroupsBySection = new Map<number, any>();
  for (const section of sections) {
    learningGroupsBySection.set(
      section.id_section,
      await ensureSectionLearningGroups(tx, section.id_section),
    );
  }
  const sectionGroupIds = Array.from(learningGroupsBySection.values()).flatMap(
    (groups: any) => [...groups.td, ...groups.tp].map((group: any) => group.id_groupe),
  );
  if (sectionGroupIds.length) {
    // A level/program edit used to leave the old group attached. Remove these
    // inconsistent links before counting capacity; the proper scope will pick
    // the student up again as an unassigned candidate.
    await tx.inscriptionAnnuelle.updateMany({
      where: {
        groupe_id: { in: sectionGroupIds },
        OR: [
          { filiere_id: { not: scope.filiereId } },
          { annee_id: { not: scope.anneeId } },
          { niveau_id: { not: scope.niveauId } },
        ],
      },
      data: { groupe_id: null },
    });
    await tx.inscriptionGroupe.deleteMany({
      where: {
        groupe_id: { in: sectionGroupIds },
        inscription: {
          OR: [
            { filiere_id: { not: scope.filiereId } },
            { annee_id: { not: scope.anneeId } },
            { niveau_id: { not: scope.niveauId } },
          ],
        },
      },
    });
  }

  const sectionStates = await Promise.all(
    sections.map(async (section: any) => {
      const capacity = Number(section.capacite_max || 0);
      const assignedInscriptions = await tx.inscriptionAnnuelle.findMany({
        where: {
          groupe: { section_id: section.id_section },
          filiere_id: scope.filiereId,
          annee_id: scope.anneeId,
          niveau_id: scope.niveauId,
          status: { notIn: inactiveStatuses },
        },
        orderBy: { id_inscription: "asc" },
        select: { id_inscription: true },
      });

      // Repair legacy/concurrent over-capacity data by keeping the oldest
      // assignments and returning the most recent excess students to the
      // unassigned pool.
      const overflow = assignedInscriptions.slice(Math.max(capacity, 0));
      if (overflow.length) {
        await tx.inscriptionAnnuelle.updateMany({
          where: { id_inscription: { in: overflow.map((row: any) => row.id_inscription) } },
          data: { groupe_id: null },
        });
      }

      const learningGroups = learningGroupsBySection.get(section.id_section);
      const enrolledIds = assignedInscriptions
        .slice(0, Math.max(capacity, 0))
        .map((row: any) => row.id_inscription);
      for (const inscriptionId of enrolledIds) {
        const membershipCount = await tx.inscriptionGroupe.count({ where: { inscription_id: inscriptionId } });
        if (membershipCount !== 2) {
          await assignInscriptionToLearningGroups(tx, inscriptionId, section.id_section);
        }
      }

      return {
        section,
        capacity,
        currentCount: assignedInscriptions.length - overflow.length,
        targetGroup: learningGroups?.td?.[0] || null,
      };
    }),
  );

  const rawCandidates = await tx.inscriptionAnnuelle.findMany({
    where: {
      filiere_id: scope.filiereId,
      annee_id: scope.anneeId,
      niveau_id: scope.niveauId,
      ...(scope.inscriptionId ? { id_inscription: scope.inscriptionId } : {}),
      status: { notIn: inactiveStatuses },
      groupe_id: null,
    },
    orderBy: [{ annee_id: "desc" }, { id_inscription: "desc" }],
    select: { id_inscription: true, etudiant_id: true },
  });
  const candidates = scope.inscriptionId
    ? rawCandidates
    : Array.from(
      rawCandidates
        .reduce((byStudent: Map<number, any>, inscription: any) => {
          if (!byStudent.has(inscription.etudiant_id)) byStudent.set(inscription.etudiant_id, inscription);
          return byStudent;
        }, new Map<number, any>())
        .values(),
    ).sort((a: any, b: any) => a.id_inscription - b.id_inscription);

  if (!candidates.length) {
    return { assigned: 0 };
  }

  let assigned = 0;
  for (const inscription of candidates) {
    const availableSections = sectionStates
      .filter((state) => state.capacity > 0 && state.currentCount < state.capacity)
      .sort((left, right) => {
        const leftRate = left.currentCount / left.capacity;
        const rightRate = right.currentCount / right.capacity;
        return leftRate - rightRate
          || left.currentCount - right.currentCount
          || left.section.numero - right.section.numero;
      });

    const target = availableSections[0];
    if (!target) break;

    await assignInscriptionToLearningGroups(tx, inscription.id_inscription, target.section.id_section);
    target.currentCount += 1;
    assigned += 1;
  }

  return { assigned };
}
