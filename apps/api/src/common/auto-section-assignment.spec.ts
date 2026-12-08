import { jest } from "@jest/globals";
import { autoAssignSections } from "./auto-section-assignment";

const activeAssignments = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id_inscription: index + 1 }));

const createTx = (assignedCount: number) => ({
  section: {
    findMany: jest.fn().mockResolvedValue([
      {
        id_section: 10,
        numero: 1,
        capacite_max: 6,
        groupes: [{ id_groupe: 20, numero: 1 }],
      },
    ]),
  },
  $queryRaw: jest.fn().mockResolvedValue([]),
  $executeRawUnsafe: jest.fn().mockResolvedValue(null),
  inscriptionAnnuelle: {
    findMany: jest.fn()
      .mockResolvedValueOnce(activeAssignments(assignedCount))
      .mockResolvedValueOnce([{ id_inscription: 7, etudiant_id: 7 }]),
    updateMany: jest.fn().mockResolvedValue({ count: Math.max(assignedCount - 6, 0) }),
    update: jest.fn(),
  },
  groupe: {
    create: jest.fn(),
    upsert: jest.fn().mockResolvedValue({}),
    findMany: jest.fn().mockResolvedValue([
      { id_groupe: 21, numero: 1, type: "TD" },
      { id_groupe: 22, numero: 2, type: "TD" },
      { id_groupe: 23, numero: 1, type: "TP" },
      { id_groupe: 24, numero: 2, type: "TP" },
    ]),
  },
  inscriptionGroupe: {
    count: jest.fn().mockResolvedValue(2),
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    createMany: jest.fn().mockResolvedValue({ count: 0 }),
  },
});

describe("autoAssignSections", () => {
  const scope = { filiereId: 1, anneeId: 2, niveauId: 3 };

  it("keeps a new student unassigned when the section is full", async () => {
    const tx = createTx(6);

    await autoAssignSections(tx, scope);

    expect(tx.inscriptionAnnuelle.update).not.toHaveBeenCalled();
    expect(tx.inscriptionAnnuelle.updateMany).toHaveBeenCalledTimes(1);
  });

  it("unassigns the newest student when legacy data exceeds capacity", async () => {
    const tx = createTx(7);

    await autoAssignSections(tx, scope);

    expect(tx.inscriptionAnnuelle.updateMany).toHaveBeenCalledWith({
      where: { id_inscription: { in: [7] } },
      data: { groupe_id: null },
    });
    expect(tx.inscriptionAnnuelle.updateMany).toHaveBeenCalledTimes(2);
    expect(tx.inscriptionAnnuelle.update).not.toHaveBeenCalled();
  });
});
