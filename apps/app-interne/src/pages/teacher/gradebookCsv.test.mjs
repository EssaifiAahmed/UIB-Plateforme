import assert from "node:assert/strict";
import test from "node:test";
import {
  exportGradebookCsv,
  gradebookFilename,
  importGradebookCsv,
} from "./gradebookCsv.ts";

const scope = {
  key: "2026-1-2-S1-7",
  filiere: "Génie informatique",
  semestre: "S1",
  module: "Mathématiques",
  element: "Algèbre",
};
const roster = [
  {
    id: 12,
    codeApogee: "APO001234",
    name: 'Élise; "Dupont"\nAmine',
    values: {},
    dispensed: false,
    normalLocked: false,
    retakeLocked: false,
    canRetake: false,
  },
];
const filled = (values, students = roster) =>
  exportGradebookCsv(
    scope,
    students.map((student) => ({ ...student, values })),
  );

test("UTF-8 template round trip preserves names, IDs, zero and all assessment columns", () => {
  const csv = filled({
    controleContinu_1: 0,
    travauxPratiques_4: 13.5,
    activiteParascolaire_3: 20,
    examenFinal_1: 16,
  });
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('Élise; ""Dupont""\nAmine'));
  assert.deepEqual(importGradebookCsv(csv, scope, roster), {
    count: 4,
    records: [
      {
        studentId: 12,
        values: {
          controleContinu_1: 0,
          travauxPratiques_4: 13.5,
          activiteParascolaire_3: 20,
          examenFinal_1: 16,
        },
      },
    ],
  });
});

test("accepts decimal commas and blank cells never clear saved grades", () => {
  const csv = filled({ examenFinal_1: 12.5 }).replace("12.5", "12,5");
  const result = importGradebookCsv(csv, scope, [
    { ...roster[0], values: { controleContinu_1: 15 } },
  ]);
  assert.deepEqual(result.records[0].values, { examenFinal_1: 12.5 });
});

test("accepts comma-delimited files saved by Excel and reordered student rows", () => {
  const students = [
    roster[0],
    { ...roster[0], id: 34, codeApogee: "000034", name: "Samira Amrani" },
  ];
  // Delimiters inside quoted names must remain intact.
  const csv = exportGradebookCsv(
    scope,
    [...students]
      .reverse()
      .map((student) => ({ ...student, values: { examenFinal_1: 10 } })),
  ).replaceAll('";"', '","');
  assert.deepEqual(
    importGradebookCsv(csv, scope, students).records.map(
      (record) => record.studentId,
    ),
    [34, 12],
  );
});

test("rejects invalid numbers, unknown students, duplicate rows and malformed CSV", () => {
  const csv = filled({ examenFinal_1: 12 });
  for (const bad of ["21", "-1", "NaN", "=12+1", "12abc"]) {
    assert.throws(() =>
      importGradebookCsv(csv.replace(/"12";""$/, `"${bad}";""`), scope, roster),
    );
  }
  assert.throws(() => importGradebookCsv(csv, scope, []), /absent/);
  assert.throws(
    () =>
      importGradebookCsv(
        exportGradebookCsv(scope, [roster[0], roster[0]]),
        scope,
        roster,
      ),
    /plusieurs fois/,
  );
  assert.throws(
    () => importGradebookCsv(csv + '"', scope, roster),
    /guillemets/,
  );
  assert.throws(
    () => importGradebookCsv(csv.replace("CC1", "CC"), scope, roster),
    /Colonnes/,
  );
  assert.throws(
    () => importGradebookCsv(filled({}), scope, roster),
    /Aucune note/,
  );
});

test("enforces exemptions, grade locks and retake eligibility", () => {
  const csv = filled({ examenFinal_1: 12 });
  assert.throws(
    () => importGradebookCsv(csv, scope, [{ ...roster[0], dispensed: true }]),
    /dispensé/,
  );
  assert.throws(
    () =>
      importGradebookCsv(csv, scope, [{ ...roster[0], normalLocked: true }]),
    /verrouillée/,
  );
  const retakeCsv = filled({ examenFinal_1: 8, retakeExam_1: 14 });
  assert.throws(
    () => importGradebookCsv(retakeCsv, scope, roster),
    /rattrapage indisponible/,
  );
  const students = [
    {
      ...roster[0],
      normalLocked: true,
      canRetake: true,
      values: { examenFinal_1: 8 },
    },
  ];
  assert.deepEqual(
    importGradebookCsv(retakeCsv, scope, students).records[0].values,
    { retakeExam_1: 14 },
  );
  assert.throws(
    () =>
      importGradebookCsv(retakeCsv, scope, [
        { ...students[0], retakeLocked: true },
      ]),
    /verrouillée/,
  );
});

test("protects names that spreadsheet programs could interpret as formulas", () => {
  assert.ok(
    exportGradebookCsv(scope, [
      { ...roster[0], name: '=HYPERLINK("example")' },
    ]).includes("\"'=HYPERLINK("),
  );
});

test("exports only student and grade columns, keeps the filename and matches Apogée codes", () => {
  const csv = filled({ examenFinal_1: 14 });
  assert.ok(
    csv.startsWith('\uFEFF"code_apogee";"Nom complet";"CC1";'),
  );
  assert.ok(csv.includes('"APO001234"'));
  for (const label of ["Filière", "Semestre", "Module", "Élément"]) {
    assert.ok(!csv.split('\r\n')[0].includes(`"${label}"`));
  }
  assert.ok(!csv.includes(scope.key));
  assert.equal(gradebookFilename(scope), "Génie informatique - S1.csv");
  assert.equal(
    gradebookFilename({ ...scope, filiere: "Génie / Info" }),
    "Génie - Info - S1.csv",
  );
  assert.equal(
    importGradebookCsv(csv, scope, [{ ...roster[0], id: 99 }]).records[0]
      .studentId,
    99,
  );
  assert.throws(
    () => importGradebookCsv(csv.replace("APO001234", "12"), scope, roster),
    /code_apogee absent/,
  );
});

test("missing or duplicate database Apogée codes cannot silently misassign grades", () => {
  assert.throws(
    () => exportGradebookCsv(scope, [{ ...roster[0], codeApogee: "" }]),
    /manquant/,
  );
  assert.throws(
    () => exportGradebookCsv(scope, [roster[0], { ...roster[0], id: 34 }]),
    /plusieurs fois/,
  );
  const ambiguousCodes = [
    { ...roster[0], codeApogee: "=001234" },
    { ...roster[0], id: 34, codeApogee: "'=001234" },
  ];
  assert.throws(() => exportGradebookCsv(scope, ambiguousCodes), /plusieurs fois/);
  assert.throws(() => importGradebookCsv(filled({}), scope, ambiguousCodes), /plusieurs fois/);
});
