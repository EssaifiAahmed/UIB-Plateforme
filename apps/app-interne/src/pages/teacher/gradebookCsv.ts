export const gradeColumns = [
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `controleContinu_${i + 1}`,
    label: `CC${i + 1}`,
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `travauxPratiques_${i + 1}`,
    label: `TP${i + 1}`,
  })),
  ...Array.from({ length: 3 }, (_, i) => ({
    key: `activiteParascolaire_${i + 1}`,
    label: `AP${i + 1}`,
  })),
  { key: "examenFinal_1", label: "Examen" },
  { key: "retakeExam_1", label: "Rattrapage" },
];

const headers = [
  "code_apogee",
  "Nom complet",
  ...gradeColumns.map((column) => column.label),
];

export type GradebookCsvContext = {
  key: string;
  filiere: string;
  semestre: string;
  module: string;
  element: string;
};

export function gradebookFilename(context: GradebookCsvContext) {
  return (
    `${context.filiere} - ${context.semestre} - ${context.module} - ${context.element }`
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/[. ]+$/, "") + ".csv"
  );
}

// Keep text beginning with spreadsheet formula characters as literal text.
const literalText = (value: string) =>
  /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;

function studentRoster(students: CsvStudent[]) {
  const roster = new Map<string, CsvStudent>();
  for (const student of students) {
    const code = student.codeApogee.trim();
    if (!code) throw new Error(`Code Apogée manquant pour ${student.name}.`);
    if (roster.has(code))
      throw new Error(
        `Code Apogée ${code} présent plusieurs fois dans la sélection.`,
      );
    roster.set(code, student);
  }
  return roster;
}

export type CsvStudent = {
  id: number;
  codeApogee: string;
  name: string;
  values: Record<string, number | "" | null>;
  dispensed: boolean;
  normalLocked: boolean;
  retakeLocked: boolean;
  canRetake: boolean;
};

export function exportGradebookCsv(
  _context: GradebookCsvContext,
  students: CsvStudent[],
) {
  studentRoster(students);
  const rows = [
    headers,
    ...students.map((student) => [
      literalText(student.codeApogee.trim()),
      literalText(student.name),
      ...gradeColumns.map(({ key }) => String(student.values[key] ?? "")),
    ]),
  ];
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";"),
      )
      .join("\r\n")
  );
}

function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0];
  const delimiter = firstLine.includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let closed = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else cell += char;
    } else if (char === delimiter || char === "\n" || char === "\r") {
      row.push(cell);
      cell = "";
      closed = false;
      if (char !== delimiter) {
        if (char === "\r" && source[i + 1] === "\n") i++;
        if (row.some((value) => value.trim())) rows.push(row);
        row = [];
      }
    } else if (char === '"' && !cell && !closed) quoted = true;
    else {
      if (closed || char === '"')
        throw new Error("Format CSV invalide : guillemets incorrects.");
      cell += char;
    }
  }
  if (quoted) throw new Error("Format CSV invalide : guillemets non fermés.");
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

export function importGradebookCsv(
  text: string,
  _context: GradebookCsvContext,
  students: CsvStudent[],
) {
  const [header, ...rows] = parseCsv(text);
  if (
    !header ||
    header.length !== headers.length ||
    header.some((value, i) => value.trim() !== headers[i])
  ) {
    throw new Error(
      "Colonnes invalides. Utilisez le modèle exporté sans modifier ses en-têtes.",
    );
  }
  const roster = studentRoster(students);
  const exportedCodes = new Map(
    [...roster].map(([code, student]) => [literalText(code), student]),
  );
  const seen = new Set<number>();
  const records: { studentId: number; values: Record<string, number> }[] = [];
  let count = 0;
  for (const [index, row] of rows.entries()) {
    const fail = (message: string): never => {
      throw new Error(`Ligne ${index + 2} : ${message}`);
    };
    if (row.length !== headers.length) fail("nombre de colonnes incorrect.");
    const student = exportedCodes.get(row[0].trim());
    if (!student)
      throw new Error(
        `Ligne ${index + 2} : code_apogee absent de la sélection actuelle.`,
      );
    const id = student.id;
    if (seen.has(id)) fail("étudiant présent plusieurs fois.");
    seen.add(id);
    const values: Record<string, number> = {};
    gradeColumns.forEach(({ key, label }, columnIndex) => {
      const raw = row[columnIndex + 2].trim();
      if (!raw) return; // Blank cells preserve existing grades.
      if (!/^\d+(?:[.,]\d+)?$/.test(raw))
        fail(`${label} doit être un nombre entre 0 et 20.`);
      const value = Number(raw.replace(",", "."));
      if (!Number.isFinite(value) || value < 0 || value > 20)
        fail(`${label} doit être entre 0 et 20.`);
      if (student.dispensed) fail("cet étudiant est dispensé.");
      const retake = key === "retakeExam_1";
      if (retake ? student.retakeLocked : student.normalLocked) {
        if (student.values[key] !== value) fail(`${label} est verrouillée.`);
        return;
      }
      if (retake && !student.canRetake)
        fail(
          "rattrapage indisponible avant enregistrement de la session normale et décision de rattrapage.",
        );
      values[key] = value;
      count++;
    });
    if (Object.keys(values).length) records.push({ studentId: id, values });
  }
  if (!count)
    throw new Error(
      "Aucune note modifiable à importer. Remplissez les cellules du modèle.",
    );
  return { records, count };
}
