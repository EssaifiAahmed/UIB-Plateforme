/**
 * Règles officielles des gabarits Ministère « Liste des étudiants » et
 * « Liste des diplômés » (onglet "nomenclature" des fichiers fournis).
 * Module pur : aucune dépendance Nest/Prisma, testé dans ministere.rules.spec.ts.
 */
import referentiels from "./data/referentiels.json";

export type Referentiels = typeof referentiels;
export const REFERENTIELS: Referentiels = referentiels;

export const MENTIONS = { p: "Passable", ab: "Assez bien", b: "Bien", tb: "Très bien", e: "Excellent", ns: "Non spécifié" } as const;
export const HANDICAPS = {
  N: "Aucun handicap", A: "Auditif", M: "Moteur", V: "Visuel", AM: "Auditif moteur",
  AV: "Auditif visuel", MV: "Moteur visuel", T: "Auditif moteur visuel", XX: "Autres handicaps",
} as const;
export const SITUATIONS = { N: "Nouveau inscrit", R: "Redoublant", P: "Promu" } as const;
/** Les 12 régions du Maroc (découpage 2015), plus « Étranger » pour une famille résidant hors du Maroc. */
export const REGIONS_MAROC = [
  "Tanger-Tétouan-Al Hoceïma", "L'Oriental", "Fès-Meknès", "Rabat-Salé-Kénitra", "Béni Mellal-Khénifra",
  "Casablanca-Settat", "Marrakech-Safi", "Drâa-Tafilalet", "Souss-Massa", "Guelmim-Oued Noun",
  "Laâyoune-Sakia El Hamra", "Dakhla-Oued Ed-Dahab", "Étranger",
];
export const TYPES_BOURSE = { EXCELLENCE: "Bourse d'excellence", SOCIALE: "Bourse sociale", AUTRE: "Autre bourse" } as const;
export const PAYS_MAROC = "Maroc";
export const PROVINCE_ETRANGERE = "Province étrangère";
export const DIPLOME_BAC = "Baccalauréat";
export const MASSAR_HORS_SYSTEME = "be";
/** Candidats algériens : titre de séjour à la place de la CNIE (décision de l'établissement). */
export const PAYS_TITRE_SEJOUR = "Algérie";

export type PieceIdentite = "CNI" | "TITRE_SEJOUR" | "PASSPORT";

/** Pièce d'identité exigée selon le pays d'origine : CNIE (Maroc), titre de séjour + passeport (Algérie), passeport (autres). */
export function pieceIdentiteAttendue(pays?: string | null): PieceIdentite {
  if (pays === PAYS_MAROC) return "CNI";
  if (pays === PAYS_TITRE_SEJOUR) return "TITRE_SEJOUR";
  return "PASSPORT";
}

/** Massar à déclarer : le code saisi, sinon « be » si l'étudiant vient d'un autre pays ou a un bac étranger. */
export function massarDeclare(codeMassar: string | null | undefined, pays: string, serieBac: string | null | undefined): string {
  const code = String(codeMassar ?? "").trim();
  if (code) return code;
  const bacEtranger = trouverSerieBac(serieBac)?.type === "Etranger";
  return (pays && pays !== PAYS_MAROC) || bacEtranger ? MASSAR_HORS_SYSTEME : "";
}

/** En-têtes exacts des gabarits officiels, dans l'ordre (extraits des fichiers du Ministère). */
export const ETUDIANT_HEADERS: string[] = REFERENTIELS.gabarits.etudiants;
export const DIPLOME_HEADERS: string[] = REFERENTIELS.gabarits.diplomes;

export interface LigneEtudiant {
  massar: string; cnie: string; passeport: string; nom: string; prenom: string;
  sexe: string; dateNaissance: string; pays: string; codeFiliere: string; niveau: string;
  situation: string; diplomeAcces: string; serieBac: string; anneeBac: string;
  specialite: string; mention: string; lieuObtention: string; premiereAnnee: string;
  handicap: string; resident: string; fonctionnaire: string; bourse: string; mobilite: string;
  documents: string; annexe: string;
}

export interface LigneDiplome {
  massar: string; cnie: string; passeport: string; nom: string; prenom: string;
  nomAr: string; prenomAr: string; sexe: string; dateNaissance: string; pays: string;
  codeFiliere: string; premiereAnnee: string; anneeDiplomation: string;
}

/** Ordre des clés = ordre des colonnes du gabarit. */
export const ETUDIANT_KEYS: (keyof LigneEtudiant)[] = [
  "massar", "cnie", "passeport", "nom", "prenom", "sexe", "dateNaissance", "pays", "codeFiliere", "niveau",
  "situation", "diplomeAcces", "serieBac", "anneeBac", "specialite", "mention", "lieuObtention", "premiereAnnee",
  "handicap", "resident", "fonctionnaire", "bourse", "mobilite", "documents", "annexe",
];
export const DIPLOME_KEYS: (keyof LigneDiplome)[] = [
  "massar", "cnie", "passeport", "nom", "prenom", "nomAr", "prenomAr", "sexe", "dateNaissance", "pays",
  "codeFiliere", "premiereAnnee", "anneeDiplomation",
];

export interface Anomalie { champ: string; message: string }

// ── Normalisations ──────────────────────────────────────────────

const fold = (v: unknown) =>
  String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "'").toLowerCase().replace(/\s+/g, " ").trim();

/** "2025-2026", "2025/26", 2026 → "2025/2026" ; un entier seul est l'année de fin. */
export function formatAnneeUniversitaire(v: unknown): string {
  const s = String(v ?? "").trim();
  const m = s.match(/^(\d{4})\s*[-/]\s*(\d{2}|\d{4})$/);
  if (m) {
    const debut = Number(m[1]);
    return `${debut}/${debut + 1}`;
  }
  if (/^\d{4}$/.test(s)) return `${Number(s) - 1}/${s}`;
  return s;
}

export function normaliserSexe(v: unknown): string {
  const s = fold(v);
  if (["m", "h", "homme", "masculin", "male"].includes(s)) return "M";
  if (["f", "femme", "feminin", "female"].includes(s)) return "F";
  return String(v ?? "").trim().toUpperCase();
}

export function normaliserMention(v: unknown): string {
  const s = fold(v);
  const map: Record<string, string> = {
    p: "p", passable: "p", ab: "ab", "assez bien": "ab", b: "b", bien: "b",
    tb: "tb", "tres bien": "tb", e: "e", excellent: "e", ns: "ns", "non specifie": "ns",
  };
  return map[s] ?? (s ? s : "ns");
}

export const ouiNon = (v: boolean | null | undefined) => (v ? "O" : "N");

/** Date → "JJ/MM/AAAA" (UTC, les dates Prisma @db.Date sont à minuit UTC). */
export function formatDateJJMMAAAA(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(date.getUTCDate())}/${p(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

/** "JJ/MM/AAAA" → Date UTC, ou null si invalide (ex. 31/02/2000). */
export function parseDateJJMMAAAA(v: unknown): Date | null {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  const m = String(v ?? "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [j, mo, a] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(a, mo - 1, j));
  return d.getUTCDate() === j && d.getUTCMonth() === mo - 1 ? d : null;
}

// ── Recherche dans les nomenclatures (insensible aux accents/casse) ──

const indexer = (values: string[]) => new Map(values.map((v) => [fold(v), v]));
const PAYS = indexer(REFERENTIELS.pays);
const PROVINCES = indexer(REFERENTIELS.provinces);
const DIPLOMES = indexer(REFERENTIELS.diplomes);
const SERIES = new Map(REFERENTIELS.seriesBac.map((s) => [s.code.toUpperCase(), s]));
const FILIERES = new Map(REFERENTIELS.filieresAccreditees.map((f) => [f.code.toUpperCase(), f]));

/** Valeur officielle correspondante (accents/casse corrigés) ou null. */
export const trouverPays = (v: unknown) => PAYS.get(fold(v)) ?? null;
export const trouverProvince = (v: unknown) => PROVINCES.get(fold(v)) ?? null;
export const trouverDiplome = (v: unknown) => DIPLOMES.get(fold(v)) ?? null;
export const trouverSerieBac = (v: unknown) => SERIES.get(String(v ?? "").trim().toUpperCase()) ?? null;
export const trouverFiliereAccreditee = (v: unknown) => FILIERES.get(String(v ?? "").trim().toUpperCase()) ?? null;

// ── Validation ───────────────────────────────────────────────────

const RE_MASSAR = /^([A-Z]\d{9}|\d{10})$/i; // code Massar (lettre + 9 chiffres) ou CNE (10 chiffres)
const RE_CNIE = /^[A-Z]{1,2}\d{1,7}$/i;
const RE_ANNEE_UNIV = /^(\d{4})\/(\d{4})$/;
const RE_ARABE = /[؀-ۿ]/;

function anneeUnivValide(v: string) {
  const m = v.match(RE_ANNEE_UNIV);
  return !!m && Number(m[2]) === Number(m[1]) + 1;
}

function age(naissance: Date, reference: Date) {
  let a = reference.getUTCFullYear() - naissance.getUTCFullYear();
  const avantAnniv =
    reference.getUTCMonth() < naissance.getUTCMonth() ||
    (reference.getUTCMonth() === naissance.getUTCMonth() && reference.getUTCDate() < naissance.getUTCDate());
  return avantAnniv ? a - 1 : a;
}

/** Règles communes aux deux gabarits (identité). */
function validerIdentite(l: Pick<LigneEtudiant, "massar" | "cnie" | "passeport" | "nom" | "prenom" | "sexe" | "dateNaissance" | "pays" | "codeFiliere" | "premiereAnnee">, reference: Date): Anomalie[] {
  const a: Anomalie[] = [];
  const err = (champ: string, message: string) => a.push({ champ, message });

  if (!l.massar) err("massar", "N° Massar/CNE obligatoire (« be » pour les étudiants hors système marocain).");
  else if (l.massar.toLowerCase() !== "be" && !RE_MASSAR.test(l.massar))
    err("massar", `N° Massar/CNE « ${l.massar} » invalide (lettre + 9 chiffres, 10 chiffres, ou « be »).`);

  const pays = trouverPays(l.pays);
  if (!l.pays) err("pays", "Pays d'origine obligatoire.");
  else if (!pays) err("pays", `Pays « ${l.pays} » absent de la nomenclature.`);

  const marocain = pays === PAYS_MAROC;
  if (marocain && !l.cnie) err("cnie", "N° CNIE obligatoire pour les marocains.");
  if (l.cnie && !RE_CNIE.test(l.cnie)) err("cnie", `N° CNIE « ${l.cnie} » invalide (ex. AB123456).`);
  if (pays && !marocain && !l.passeport) err("passeport", "N° passeport obligatoire pour les étrangers.");

  if (!l.nom) err("nom", "Nom obligatoire.");
  if (!l.prenom) err("prenom", "Prénom obligatoire.");
  if (!["M", "F"].includes(l.sexe)) err("sexe", "Sexe obligatoire : M ou F.");

  const naissance = parseDateJJMMAAAA(l.dateNaissance);
  if (!naissance) err("dateNaissance", "Date de naissance obligatoire au format JJ/MM/AAAA.");
  else {
    const ans = age(naissance, reference);
    if (ans < 14 || ans > 70) err("dateNaissance", `Âge calculé ${ans} ans : doit être entre 14 et 70 ans.`);
  }

  if (!l.codeFiliere) err("codeFiliere", "Code filière obligatoire (filière non rattachée à un code accrédité pour ce campus).");
  else if (!trouverFiliereAccreditee(l.codeFiliere)) err("codeFiliere", `Code filière « ${l.codeFiliere} » absent des filières accréditées.`);

  if (!anneeUnivValide(l.premiereAnnee)) err("premiereAnnee", "1ère année d'inscription obligatoire au format AAAA/AAAA+1.");
  return a;
}

/** Contrôle une ligne « Liste des étudiants ». `reference` = date de calcul de l'âge. */
export function validerLigneEtudiant(l: LigneEtudiant, reference = new Date()): Anomalie[] {
  const a = validerIdentite(l, reference);
  const err = (champ: string, message: string) => a.push({ champ, message });

  const filiere = trouverFiliereAccreditee(l.codeFiliere);
  const niveau = Number(l.niveau);
  if (!Number.isInteger(niveau) || niveau < 1 || niveau > 7) err("niveau", "Niveau de formation obligatoire (1 à 7).");
  else if (filiere && niveau > filiere.dureeAnnees)
    err("niveau", `Niveau ${niveau} supérieur à la durée de la filière (${filiere.dureeAnnees} ans).`);

  if (!(l.situation in SITUATIONS)) err("situation", "Situation obligatoire : N, R ou P.");

  const diplome = trouverDiplome(l.diplomeAcces);
  if (!l.diplomeAcces) err("diplomeAcces", "Diplôme d'accès obligatoire.");
  else if (!diplome) err("diplomeAcces", `Diplôme « ${l.diplomeAcces} » absent de la nomenclature.`);
  if (diplome && diplome !== DIPLOME_BAC && !l.specialite)
    err("specialite", "Spécialité obligatoire pour un diplôme d'accès post-bac.");

  if (!l.serieBac) err("serieBac", "Code série du baccalauréat obligatoire.");
  else if (!trouverSerieBac(l.serieBac)) err("serieBac", `Série du bac « ${l.serieBac} » absente de la nomenclature.`);

  if (!anneeUnivValide(l.anneeBac)) err("anneeBac", "Année d'obtention du bac obligatoire au format AAAA/AAAA+1.");
  else if (anneeUnivValide(l.premiereAnnee) && Number(l.anneeBac.slice(5)) > Number(l.premiereAnnee.slice(5)))
    err("anneeBac", "Le bac doit être obtenu avant la 1ère inscription.");

  if (!(l.mention in MENTIONS)) err("mention", "Mention invalide : p, ab, b, tb, e ou ns.");

  if (!l.lieuObtention) err("lieuObtention", "Lieu d'obtention du diplôme d'accès obligatoire.");
  else if (!trouverProvince(l.lieuObtention)) err("lieuObtention", `Lieu « ${l.lieuObtention} » absent de la liste des provinces.`);

  if (!(l.handicap in HANDICAPS)) err("handicap", "Handicap invalide : N, A, M, V, AM, AV, MV, T ou XX.");
  for (const champ of ["resident", "fonctionnaire", "mobilite"] as const)
    if (!["O", "N"].includes(l[champ])) err(champ, "Valeur attendue : O ou N.");

  const bourse = Number(l.bourse);
  if (l.bourse === "" || !Number.isFinite(bourse) || bourse < 0 || bourse > 100)
    err("bourse", "Pourcentage de bourse entre 0 et 100.");
  return a;
}

/** Contrôle une ligne « Liste des diplômés ». */
export function validerLigneDiplome(l: LigneDiplome, reference = new Date()): Anomalie[] {
  const a = validerIdentite(l, reference);
  const err = (champ: string, message: string) => a.push({ champ, message });
  if (l.nomAr && !RE_ARABE.test(l.nomAr)) err("nomAr", "Le nom en arabe doit être écrit en caractères arabes.");
  if (l.prenomAr && !RE_ARABE.test(l.prenomAr)) err("prenomAr", "Le prénom en arabe doit être écrit en caractères arabes.");
  if (!anneeUnivValide(l.anneeDiplomation)) err("anneeDiplomation", "Année de diplomation obligatoire au format AAAA/AAAA+1.");
  else if (anneeUnivValide(l.premiereAnnee) && Number(l.anneeDiplomation.slice(0, 4)) < Number(l.premiereAnnee.slice(0, 4)))
    err("anneeDiplomation", "L'année de diplomation précède la 1ère inscription.");
  return a;
}

// ── Inscription en ligne : informations Ministère saisies par le candidat ──

export type NiveauCandidat = "bac" | "bac+2" | "bac+3" | "bac+4" | "bac+5";

export interface SaisieCandidat {
  pays?: string | null; massar?: string | null; nomAr?: string | null; prenomAr?: string | null;
  diplomeAcces?: string | null; specialite?: string | null; serieBac?: string | null;
  anneeBac?: number | string | null; mention?: string | null; lieuObtention?: string | null; handicap?: string | null;
  /** Candidat post-bac (Bac+2 à Bac+5) : diplôme d'accès, son année et son établissement, mention et province du bac. */
  niveau?: NiveauCandidat | string | null; anneeDiplome?: number | string | null; etablissementDiplome?: string | null;
  mentionBac?: string | null; provinceBac?: string | null;
}

export interface CandidatNormalise {
  pays: string; massar: string | null; nomAr: string | null; prenomAr: string | null;
  diplomeAcces: string; serieBac: string; anneeBac: number; mention: string; lieuObtention: string; handicap: string;
  anneeDiplome: number | null; etablissementDiplome: string | null; mentionBac: string | null; provinceBac: string | null;
}

/** Diplômes d'accès proposés selon le niveau du candidat (Bac+2 à Bac+5). */
export const DIPLOMES_PAR_NIVEAU: Record<string, string[]> = REFERENTIELS.diplomesParNiveau;

const RE_ARABE_COMPLET = /^[؀-ۿ\s'-]+$/;

/**
 * Contrôle la saisie du candidat avec les nomenclatures officielles et renvoie les valeurs
 * normalisées (libellés et codes officiels) à enregistrer : un candidat admis est ainsi
 * directement conforme dans la déclaration Ministère.
 */
export function validerSaisieCandidat(s: SaisieCandidat, reference = new Date()): { valeurs: CandidatNormalise; anomalies: Anomalie[] } {
  const anomalies: Anomalie[] = [];
  const err = (champ: string, message: string) => anomalies.push({ champ, message });
  const t = (v: unknown) => String(v ?? "").trim();

  const pays = trouverPays(s.pays);
  if (!t(s.pays)) err("pays", "Pays d'origine obligatoire.");
  else if (!pays) err("pays", `Pays « ${t(s.pays)} » absent de la liste officielle.`);
  const marocain = pays === PAYS_MAROC;

  // Ministère : Massar/CNE obligatoire pour le système éducatif marocain, « be » pour les autres (selon le bac, pas la nationalité).
  const massar = t(s.massar).toLowerCase() === MASSAR_HORS_SYSTEME ? MASSAR_HORS_SYSTEME : t(s.massar).toUpperCase() || null;
  if (!massar) err("massar", "Le CNE / Code Massar est obligatoire (« be » pour un bac hors système marocain).");
  else if (massar && massar !== MASSAR_HORS_SYSTEME && !RE_MASSAR.test(massar))
    err("massar", "CNE / Code Massar invalide : une lettre suivie de 9 chiffres (ex. R130000000) ou 10 chiffres.");

  const nomAr = t(s.nomAr) || null;
  const prenomAr = t(s.prenomAr) || null;
  if (marocain && !nomAr) err("nomAr", "Le nom en arabe est obligatoire pour les candidats marocains.");
  if (nomAr && !RE_ARABE_COMPLET.test(nomAr)) err("nomAr", "Le nom en arabe doit être écrit en caractères arabes.");
  if (marocain && !prenomAr) err("prenomAr", "Le prénom en arabe est obligatoire pour les candidats marocains.");
  if (prenomAr && !RE_ARABE_COMPLET.test(prenomAr)) err("prenomAr", "Le prénom en arabe doit être écrit en caractères arabes.");

  const diplomeAcces = trouverDiplome(s.diplomeAcces);
  const postBac = Boolean(s.niveau) && s.niveau !== "bac";
  if (!t(s.diplomeAcces)) err("diplomeAcces", "Diplôme d'accès obligatoire.");
  else if (!diplomeAcces) err("diplomeAcces", `Diplôme « ${t(s.diplomeAcces)} » absent de la liste officielle.`);
  else if (postBac && !DIPLOMES_PAR_NIVEAU[s.niveau as string]?.includes(diplomeAcces))
    err("diplomeAcces", `« ${diplomeAcces} » n'est pas un diplôme de niveau ${String(s.niveau).replace("bac", "Bac")}.`);
  else if (diplomeAcces !== DIPLOME_BAC && !t(s.specialite)) err("specialite", "Spécialité du diplôme obligatoire pour un diplôme post-bac.");

  const serie = trouverSerieBac(s.serieBac);
  if (!t(s.serieBac)) err("serieBac", "Série du baccalauréat obligatoire.");
  else if (!serie) err("serieBac", `Série du bac « ${t(s.serieBac)} » absente de la liste officielle.`);
  else if (massar === MASSAR_HORS_SYSTEME && serie.type !== "Etranger")
    err("serieBac", "Bac étranger déclaré : choisissez une série du baccalauréat étranger.");

  const anneeBac = Number(s.anneeBac);
  if (!Number.isInteger(anneeBac) || anneeBac < 1950 || anneeBac > reference.getFullYear())
    err("anneeBac", `Année d'obtention du bac invalide (entre 1950 et ${reference.getFullYear()}).`);

  const mention = normaliserMention(s.mention);
  if (!(mention in MENTIONS)) err("mention", "Mention invalide.");

  const lieu = trouverProvince(s.lieuObtention);
  if (!t(s.lieuObtention)) err("lieuObtention", "Lieu d'obtention du diplôme obligatoire.");
  else if (!lieu) err("lieuObtention", `Lieu « ${t(s.lieuObtention)} » absent de la liste officielle des provinces.`);

  const handicap = t(s.handicap).toUpperCase() || "N";
  if (!(handicap in HANDICAPS)) err("handicap", "Situation de handicap invalide.");

  // Candidat Bac+2 / Bac+3 : le diplôme d'accès n'est pas le bac, on garde aussi la mention et la province du bac.
  let anneeDiplome: number | null = null;
  let mentionBac: string | null = null;
  let provinceBac: string | null = null;
  const etablissementDiplome = postBac ? t(s.etablissementDiplome) || null : null;
  if (postBac) {
    anneeDiplome = Number(s.anneeDiplome);
    if (!Number.isInteger(anneeDiplome) || anneeDiplome > reference.getFullYear() || (Number.isInteger(anneeBac) && anneeDiplome <= anneeBac))
      err("anneeDiplome", "Année d'obtention du diplôme invalide (après le bac, au plus l'année en cours).");
    if (!etablissementDiplome) err("etablissementDiplome", "Établissement d'obtention du diplôme obligatoire.");
    mentionBac = normaliserMention(s.mentionBac);
    if (!t(s.mentionBac) || !(mentionBac in MENTIONS)) err("mentionBac", "Mention du bac obligatoire.");
    provinceBac = trouverProvince(s.provinceBac);
    if (!provinceBac) err("provinceBac", "Province d'obtention du bac obligatoire (liste officielle).");
  }

  return {
    anomalies,
    valeurs: {
      pays: pays ?? t(s.pays), massar, nomAr, prenomAr,
      diplomeAcces: diplomeAcces ?? t(s.diplomeAcces), serieBac: serie?.code ?? t(s.serieBac),
      anneeBac, mention, lieuObtention: lieu ?? t(s.lieuObtention), handicap,
      anneeDiplome, etablissementDiplome, mentionBac, provinceBac,
    },
  };
}

// ── Rattachement filière locale → code accrédité ────────────────

/** Ville du campus d'un établissement accrédité : Essaouira si son nom le dit, sinon Mohammedia (siège). */
export const villeEtablissement = (etablissement: string) => (fold(etablissement).includes("essaouira") ? "Essaouira" : "Mohammedia");

/**
 * Code filière à déclarer pour un étudiant : l'accréditation la plus récente de son campus
 * (une accréditation sans campus vaut pour tous). Sans aucune accréditation : le code principal.
 * Filière accréditée seulement sur un autre campus : "" (anomalie à corriger).
 */
export function codeFilierePourCampus(
  accreditations: { code_ministere: string; campus_id: number | null; annee_accreditation: number }[],
  campusId: number | null | undefined,
  codePrincipal: string | null,
): string {
  if (!accreditations.length) return codePrincipal ?? "";
  const valables = accreditations
    .filter((a) => a.campus_id === null || a.campus_id === campusId)
    .sort((a, b) => b.annee_accreditation - a.annee_accreditation);
  return valables[0]?.code_ministere ?? "";
}

const TYPE_DIPLOME: Record<string, string[]> = {
  LICENCE: ["bac + 3 ans", "licence"],
  MASTER: ["2 ans apres un diplome", "master"],
  CYCLE_INGENIEUR: ["5 ans apres baccalaureat", "ingenieur"],
  PREPA: ["preparatoires"],
  DOCTORAT: ["doctorat"],
};
const MOTS_ECOLE: Record<string, string[]> = {
  sante: ["sante", "biomedical"],
  informatique: ["informatiques", "digitales"],
  environnement: ["eau", "energie"],
};
const VILLES = ["essaouira", "mohammedia"];
const MOTS_VIDES = new Set(["de", "des", "du", "la", "le", "les", "et", "en", "a", "l", "d", "licence", "master", "cycle", "ingenieur", "filiere"]);
const tokens = (s: string) => new Set(fold(s).split(/[^a-z0-9]+/).filter((t) => t.length > 1 && !MOTS_VIDES.has(t)));

/**
 * Propose les codes accrédités les plus proches d'une filière locale :
 * similarité de l'intitulé (Jaccard) + cohérence du type de diplôme, de l'école et du campus.
 */
export function suggererCodesFiliere(
  filiere: { nom: string; type: string; ecole?: string | null; ville?: string | null },
  limite = 3,
) {
  const mots = tokens(filiere.nom);
  const ecole = fold(filiere.ecole);
  const ville = fold(filiere.ville);
  return REFERENTIELS.filieresAccreditees
    .map((f) => {
      const cand = tokens(f.filiere);
      const communs = [...mots].filter((t) => cand.has(t)).length;
      const union = new Set([...mots, ...cand]).size || 1;
      let score = communs / union;
      if ((TYPE_DIPLOME[filiere.type] || []).some((k) => fold(f.diplome).includes(k))) score += 0.25;
      const etab = fold(f.etablissement);
      for (const [cle, motsEtab] of Object.entries(MOTS_ECOLE))
        if (ecole.includes(cle) && motsEtab.some((m) => etab.includes(m))) score += 0.15;
      if (ville && etab.includes(ville)) score += 0.1;
      else if (ville && VILLES.some((v) => v !== ville && etab.includes(v))) score -= 0.15; // autre campus
      return { ...f, score: Math.round(score * 100) / 100, communs };
    })
    .filter((f) => f.communs > 0)
    .sort((x, y) => y.score - x.score || y.anneeAccreditation - x.anneeAccreditation)
    .slice(0, limite)
    .map(({ communs: _c, ...f }) => f);
}
