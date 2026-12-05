export const FILIERE_DURATION_BY_TYPE: Record<string, number> = {
  PREPA: 2,
  LICENCE: 3,
  MASTER: 2,
  CYCLE_INGENIEUR: 3,
  DOCTORAT: 3,
};

export const FILIERE_LEVEL_PREFIX_BY_TYPE: Record<string, string[]> = {
  PREPA: ["P", "CP"],
  LICENCE: ["L"],
  MASTER: ["M"],
  CYCLE_INGENIEUR: ["CI"],
  DOCTORAT: ["D"],
};

export const CANONICAL_LEVELS_BY_TYPE: Record<string, Array<{ code: string; nom: string }>> = {
  PREPA: [
    { code: "P1", nom: "1ere annee classe preparatoire" },
    { code: "P2", nom: "2eme annee classe preparatoire" },
  ],
  LICENCE: [
    { code: "L1", nom: "1ere annee licence" },
    { code: "L2", nom: "2eme annee licence" },
    { code: "L3", nom: "3eme annee licence" },
  ],
  CYCLE_INGENIEUR: [
    { code: "CI1", nom: "1ere annee cycle ingenieur" },
    { code: "CI2", nom: "2eme annee cycle ingenieur" },
    { code: "CI3", nom: "3eme annee cycle ingenieur" },
  ],
  MASTER: [
    { code: "M1", nom: "1ere annee master" },
    { code: "M2", nom: "2eme annee master" },
  ],
  DOCTORAT: [
    { code: "D1", nom: "1ere annee doctorat" },
    { code: "D2", nom: "2eme annee doctorat" },
    { code: "D3", nom: "3eme annee doctorat" },
  ],
};

export const SEMESTER_ORDER: Record<string, number> = {
  S1: 1,
  S2: 2,
  S3: 3,
  S4: 4,
  S5: 5,
  S6: 6,
};

export const getDurationForFiliereType = (type: string) => FILIERE_DURATION_BY_TYPE[type] || 3;

export const getLevelNumberFromSemester = (semestre: string) => Math.ceil((SEMESTER_ORDER[semestre] || 1) / 2);

export const normalizeAcademicLabel = (value?: string | null) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();

export const extractLevelNumberFromNiveau = (niveau?: { code?: string | null; nom?: string | null } | null) => {
  const label = normalizeAcademicLabel(`${niveau?.code || ""} ${niveau?.nom || ""}`);
  const digit = Number(label.match(/\d+/)?.[0]);
  if (Number.isFinite(digit) && digit > 0) return digit;
  if (label.includes("PREMIER") || label.includes("1ERE") || label.includes("1ER")) return 1;
  if (label.includes("DEUXIEME") || label.includes("2EME")) return 2;
  if (label.includes("TROISIEME") || label.includes("3EME")) return 3;
  return null;
};

export const getFiliereTypeFromNiveau = (niveau?: { code?: string | null; nom?: string | null } | null) => {
  const code = normalizeAcademicLabel(niveau?.code).replace(/[^A-Z0-9]/g, "");
  const label = normalizeAcademicLabel(`${niveau?.code || ""} ${niveau?.nom || ""}`);

  if (/^CI\d+$/.test(code) || label.includes("CYCLE INGENIEUR") || label.includes("INGENIEUR")) {
    return "CYCLE_INGENIEUR";
  }
  if (/^(P|CP)\d+$/.test(code) || label.includes("PREPA") || label.includes("PREPARATOIRE")) {
    return "PREPA";
  }
  if (/^L\d+$/.test(code) || label.includes("LICENCE")) {
    return "LICENCE";
  }
  if (/^M\d+$/.test(code) || label.includes("MASTER")) {
    return "MASTER";
  }
  if (/^D\d+$/.test(code) || label.includes("DOCTORAT")) {
    return "DOCTORAT";
  }

  return null;
};

export const isNiveauCompatibleWithFiliereType = (
  type: string,
  niveau?: { code?: string | null; nom?: string | null } | null,
) => {
  const niveauType = getFiliereTypeFromNiveau(niveau);
  const levelNumber = extractLevelNumberFromNiveau(niveau);

  if (niveauType && niveauType !== type) return false;
  if (!levelNumber) return !niveauType || niveauType === type;

  return levelNumber <= getDurationForFiliereType(type);
};

export const assertSemesterBelongsToFiliereType = (type: string, semestre: string) => {
  const levelNumber = getLevelNumberFromSemester(semestre);
  return levelNumber <= getDurationForFiliereType(type);
};
