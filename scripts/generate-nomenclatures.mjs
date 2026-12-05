#!/usr/bin/env node
/**
 * Génère automatiquement les référentiels TypeScript de nomenclatures du Ministère
 * à partir des fichiers Excel déposés dans docs/nomenclatures/*.xlsx (zéro dépendance externe).
 *
 * Commande : node scripts/generate-nomenclatures.mjs
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const NOMENCLATURES_DIR = path.join(ROOT_DIR, "docs", "nomenclatures");

/**
 * Lecteur minimaliste d'archives ZIP (.xlsx) utilisant uniquement node:zlib
 */
function readZipEntries(buffer) {
  const entries = new Map();
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Archive .xlsx invalide (EOCD introuvable).");
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries; i++) {
    if (buffer.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const compressionMethod = buffer.readUInt16LE(cdOffset + 10);
    const compressedSize = buffer.readUInt32LE(cdOffset + 20);
    const fileNameLength = buffer.readUInt16LE(cdOffset + 28);
    const extraLength = buffer.readUInt16LE(cdOffset + 30);
    const commentLength = buffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buffer.readUInt32LE(cdOffset + 42);
    const fileName = buffer.subarray(cdOffset + 46, cdOffset + 46 + fileNameLength).toString("utf8");

    const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = buffer.subarray(dataStart, dataStart + compressedSize);

    const content =
      compressionMethod === 0
        ? rawSlice
        : compressionMethod === 8
          ? zlib.inflateRawSync(rawSlice)
          : Buffer.alloc(0);

    entries.set(fileName, content);
    cdOffset += 46 + fileNameLength + extraLength + commentLength;
  }

  return entries;
}

function decodeXmlEntities(str) {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\u00a0/g, " ")
    .trim();
}

function extractTextNodes(xmlFragment) {
  const texts = [];
  const regex = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
  let match;
  while ((match = regex.exec(xmlFragment)) !== null) {
    texts.push(decodeXmlEntities(match[1]));
  }
  return texts.join("").trim();
}

function colLettersToIndex(colLetters) {
  let idx = 0;
  for (let i = 0; i < colLetters.length; i++) {
    idx = idx * 26 + (colLetters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function readXlsxRows(filePath) {
  const buffer = fs.readFileSync(filePath);
  const entries = readZipEntries(buffer);

  const sharedStrings = [];
  if (entries.has("xl/sharedStrings.xml")) {
    const ssXml = entries.get("xl/sharedStrings.xml").toString("utf8");
    const siRegex = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;
    let m;
    while ((m = siRegex.exec(ssXml)) !== null) {
      sharedStrings.push(extractTextNodes(m[1]));
    }
  }

  const sheetXml = entries.get("xl/worksheets/sheet1.xml").toString("utf8");
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowContent = rowMatch[1];
    const rowValues = [];
    const cellRegex = /<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch;

    while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
      const attrs = cellMatch[1] || "";
      const inner = cellMatch[2] || "";
      const refMatch = /\br="([A-Z]+)\d+"/.exec(attrs);
      const colIdx = refMatch ? colLettersToIndex(refMatch[1]) : rowValues.length;
      const typeMatch = /\bt="([^"]+)"/.exec(attrs);
      const cellType = typeMatch ? typeMatch[1] : "";

      let val = "";
      if (cellType === "s") {
        const vMatch = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner);
        if (vMatch) {
          val = sharedStrings[parseInt(vMatch[1], 10)] ?? "";
        }
      } else if (cellType === "inlineStr") {
        val = extractTextNodes(inner);
      } else {
        const vMatch = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner);
        if (vMatch) {
          val = decodeXmlEntities(vMatch[1]);
        }
      }

      while (rowValues.length <= colIdx) rowValues.push("");
      rowValues[colIdx] = val.replace(/\s+/g, " ").trim();
    }

    if (rowValues.some((v) => v !== "")) {
      rows.push(rowValues);
    }
  }

  return rows;
}

function findNomenclatureFile(prefix) {
  const files = fs.readdirSync(NOMENCLATURES_DIR);
  const normalizedPrefix = prefix
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const found = files.find((f) => {
    const norm = f
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return norm.startsWith(normalizedPrefix) && norm.endsWith(".xlsx");
  });
  if (!found) {
    throw new Error(`Fichier Excel introuvable pour "${prefix}" dans ${NOMENCLATURES_DIR}`);
  }
  return path.join(NOMENCLATURES_DIR, found);
}

function classifyAccessDiploma(label) {
  const norm = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (norm === "baccalaureat") return "BAC";
  if (
    norm.includes("brevet de technicien") ||
    norm.includes("technicien specialise") ||
    norm.includes("universitaire de technologie") ||
    norm.includes("etudes universitaires generales") ||
    norm.includes("etudes universitaire en sciences et techniques") ||
    norm.includes("etudes generales dans les sciences et techniques") ||
    norm.includes("etudes universitaires professionnelles") ||
    norm.includes("classes preparatoires") ||
    norm.includes("annees preparatoires") ||
    norm.includes("etudes preparatoires") ||
    norm.includes("admissibilite au cnc") ||
    norm === '3 ans apres "2ans"'
  ) {
    return "BAC_2";
  }
  if (
    norm.startsWith("licence") ||
    norm.includes("ancien licence") ||
    norm === "bachelor" ||
    norm.startsWith("bac + 3 ans") ||
    norm.startsWith("3 ans apres bac")
  ) {
    return "BAC_3";
  }
  if (norm.includes("doctorat")) return "DOCTORAT";
  if (norm.includes("master") || norm.includes("d.e.s.s") || norm.includes("d.e.a") || norm.includes('apres un diplome "bac+3ans"') || norm.includes('apres "bac+3ans"')) {
    return "MASTER";
  }
  if (norm.includes("ingenieur")) return "INGENIEUR";
  return "AUTRE";
}

function uniqueStrings(values) {
  const seen = new Set();
  const out = [];
  for (const v of values) {
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}

// 1. Extraction des 5 fichiers Excel
const paysRows = readXlsxRows(findNomenclatureFile("pays")).slice(1);
const rawPays = uniqueStrings(paysRows.map((r) => r[0]));
// Mettre "Maroc" en première position pour un accès immédiat, suivi du tri d'origine
const PAYS_MINISTERE = [
  ...(rawPays.includes("Maroc") ? ["Maroc"] : []),
  ...rawPays.filter((p) => p !== "Maroc"),
];

const provincesRows = readXlsxRows(findNomenclatureFile("provinces")).slice(1);
const PROVINCES_MINISTERE = uniqueStrings(provincesRows.map((r) => r[0]));

const diplomesRows = readXlsxRows(findNomenclatureFile("diplomes")).slice(1);
const DIPLOMES_MINISTERE = uniqueStrings(diplomesRows.map((r) => r[0])).map((label) => ({
  code: label,
  label,
  accessCategory: classifyAccessDiploma(label),
}));

const seriesBacRows = readXlsxRows(findNomenclatureFile("seriesbac")).slice(1);
const seenSeriesCodes = new Set();
const SERIES_BAC_MINISTERE = [];
for (const r of seriesBacRows) {
  const code = (r[0] || "").trim();
  const labelFr = (r[1] || "").trim();
  const labelAr = (r[2] || "").trim();
  const type = (r[3] || "Marocain").trim() === "Etranger" ? "Etranger" : "Marocain";
  if (!code || seenSeriesCodes.has(code)) continue;
  seenSeriesCodes.add(code);
  SERIES_BAC_MINISTERE.push({ code, labelFr, labelAr, type });
}

const filieresRows = readXlsxRows(findNomenclatureFile("filieres_accreditees")).slice(1);
const FILIERES_ACCREDITEES_MINISTERE = filieresRows
  .filter((r) => r[2])
  .map((r) => ({
    etablissement: r[0] || "",
    diplome: r[1] || "",
    codeFiliere: r[2] || "",
    filiere: r[3] || "",
    dureeAnnees: Number.parseInt(r[4] || "3", 10) || 3,
    anneeAccreditation: Number.parseInt(r[5] || "2024", 10) || 2024,
  }));

const generatedTsContent = `/**
 * FICHIER GÉNÉRÉ AUTOMATIQUEMENT — NE PAS MODIFIER À LA MAIN
 * Source : docs/nomenclatures/*.xlsx
 * Script : node scripts/generate-nomenclatures.mjs
 */

export type SerieBacType = "Marocain" | "Etranger";

export interface SerieBacMinistere {
  code: string;
  labelFr: string;
  labelAr: string;
  type: SerieBacType;
}

export type AccessDiplomaCategory =
  | "BAC"
  | "BAC_2"
  | "BAC_3"
  | "MASTER"
  | "INGENIEUR"
  | "DOCTORAT"
  | "AUTRE";

export interface DiplomeMinistere {
  code: string;
  label: string;
  accessCategory: AccessDiplomaCategory;
}

export interface FiliereAccrediteeMinistere {
  etablissement: string;
  diplome: string;
  codeFiliere: string;
  filiere: string;
  dureeAnnees: number;
  anneeAccreditation: number;
}

export interface CodeLabelOption<TCode extends string = string> {
  code: TCode;
  label: string;
}

/** Codes officiels Ministère — Sexe */
export const SEXE_MINISTERE: ReadonlyArray<CodeLabelOption<"F" | "M">> = [
  { code: "F", label: "Féminin" },
  { code: "M", label: "Masculin" },
];

/** Codes officiels Ministère — Mention du diplôme d'accès */
export const MENTIONS_DIPLOME_MINISTERE: ReadonlyArray<
  CodeLabelOption<"p" | "ab" | "b" | "tb" | "e" | "ns">
> = [
  { code: "p", label: "Passable" },
  { code: "ab", label: "Assez bien" },
  { code: "b", label: "Bien" },
  { code: "tb", label: "Très bien" },
  { code: "e", label: "Excellent" },
  { code: "ns", label: "Non spécifié" },
];

/** Codes officiels Ministère — Situation de handicap */
export const HANDICAPS_MINISTERE: ReadonlyArray<
  CodeLabelOption<"N" | "A" | "M" | "V" | "AM" | "AV" | "MV" | "T" | "XX">
> = [
  { code: "N", label: "Aucun handicap" },
  { code: "A", label: "Handicap Auditif" },
  { code: "M", label: "Handicap Moteur" },
  { code: "V", label: "Handicap Visuel" },
  { code: "AM", label: "Handicap Auditif et Moteur" },
  { code: "AV", label: "Handicap Auditif et Visuel" },
  { code: "MV", label: "Handicap Moteur et Visuel" },
  { code: "T", label: "Handicap Auditif, Moteur et Visuel" },
  { code: "XX", label: "Autres handicaps" },
];

/** Codes officiels Ministère — Oui / Non (Fonctionnaire, Résident, Mobilité) */
export const OUI_NON_MINISTERE: ReadonlyArray<CodeLabelOption<"O" | "N">> = [
  { code: "N", label: "Non" },
  { code: "O", label: "Oui" },
];

/** Codes officiels Ministère — Situation académique de l'étudiant (géré par l'ERP) */
export const SITUATIONS_ETUDIANT_MINISTERE: ReadonlyArray<CodeLabelOption<"N" | "R" | "P">> = [
  { code: "N", label: "Nouveau inscrit" },
  { code: "R", label: "Redoublant" },
  { code: "P", label: "Promu" },
];

/** Valeur spéciale CNE/Massar exigée par le Ministère hors système éducatif marocain */
export const CNE_HORS_SYSTEME_MAROCAIN = "be";

/** Valeur spéciale Lieu d'obtention du diplôme d'accès pour un diplôme étranger */
export const PROVINCE_ETRANGERE_MINISTERE = "Province étrangère";

/** Nomenclature officielle des Pays d'origine (${PAYS_MINISTERE.length} pays) */
export const PAYS_MINISTERE: ReadonlyArray<string> = ${JSON.stringify(PAYS_MINISTERE, null, 2)};

/** Nomenclature officielle des Provinces d'obtention du diplôme (${PROVINCES_MINISTERE.length} entrées) */
export const PROVINCES_MINISTERE: ReadonlyArray<string> = ${JSON.stringify(PROVINCES_MINISTERE, null, 2)};

/** Nomenclature officielle des Diplômes (${DIPLOMES_MINISTERE.length} diplômes uniques) */
export const DIPLOMES_MINISTERE: ReadonlyArray<DiplomeMinistere> = ${JSON.stringify(DIPLOMES_MINISTERE, null, 2)};

/** Nomenclature officielle des Séries du Baccalauréat (${SERIES_BAC_MINISTERE.length} séries) */
export const SERIES_BAC_MINISTERE: ReadonlyArray<SerieBacMinistere> = ${JSON.stringify(SERIES_BAC_MINISTERE, null, 2)};

/** Filières UIB accréditées par le Ministère (${FILIERES_ACCREDITEES_MINISTERE.length} accréditations) */
export const FILIERES_ACCREDITEES_MINISTERE: ReadonlyArray<FiliereAccrediteeMinistere> = ${JSON.stringify(
  FILIERES_ACCREDITEES_MINISTERE,
  null,
  2,
)};
`;

const TARGET_FILES = [
  path.join(ROOT_DIR, "apps", "api", "src", "common", "nomenclatures", "ministere-nomenclatures.ts"),
  path.join(ROOT_DIR, "apps", "UIB", "src", "features", "admission", "data", "ministereNomenclatures.ts"),
  path.join(ROOT_DIR, "apps", "app-interne", "src", "data", "ministereNomenclatures.ts"),
];

for (const target of TARGET_FILES) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, generatedTsContent, "utf8");
  console.log(`✔ Généré : ${path.relative(ROOT_DIR, target)}`);
}

console.log(
  `Résumé : ${PAYS_MINISTERE.length} pays | ${PROVINCES_MINISTERE.length} provinces | ${DIPLOMES_MINISTERE.length} diplômes | ${SERIES_BAC_MINISTERE.length} séries Bac | ${FILIERES_ACCREDITEES_MINISTERE.length} filières accréditées.`,
);
