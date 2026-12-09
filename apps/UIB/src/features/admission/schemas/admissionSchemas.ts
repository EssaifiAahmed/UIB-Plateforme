import { z } from "zod";
import { isValidPhoneForCountry } from "../utils/countries";

const FIVE_MB = 5 * 1024 * 1024;
export const MAX_PROGRAM_CHOICES = 5;
const personNameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;
const cniMoroccoRegex = /^[A-Z]{1,2}\d{4,8}$/;
const icaoPassportRegex = /^[A-Z0-9]{6,9}$/;
// Règles du Ministère (identiques à celles de l'ERP) : Massar = lettre + 9 chiffres, CNE = 10 chiffres.
const massarRegex = /^([A-Z]\d{9}|\d{10})$/;
const arabicNameRegex = /^[؀-ۿ\s'-]+$/;

const firstBrowserFile = (value: unknown): File | null => {
  if (!value || typeof File === "undefined") return null;
  if (value instanceof File) return value;
  if (typeof FileList !== "undefined" && value instanceof FileList) return value.item(0);
  if (Array.isArray(value) && value[0] instanceof File) return value[0];
  return null;
};

const optionalFileWithin = (value: unknown, maxSize: number, allowedTypes: string[]) => {
  const file = firstBrowserFile(value);
  if (!file) return true;
  return file.size <= maxSize && allowedTypes.includes(file.type);
};

const parseNote = (value?: string) => {
  if (!value?.trim()) return null;
  const note = Number(value.replace(",", "."));
  return Number.isFinite(note) ? note : Number.NaN;
};

const validateRequiredNote = (value: string | undefined, label: string, ctx: z.RefinementCtx, path: string[]) => {
  const note = parseNote(value);
  if (note === null) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} requise`, path });
    return;
  }

  if (Number.isNaN(note) || note < 0 || note > 20) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} doit être comprise entre 0 et 20`, path });
  }
};

const validateOptionalNote = (value: string | undefined, label: string, ctx: z.RefinementCtx, path: string[]) => {
  const note = parseNote(value);
  if (note === null) return;

  if (Number.isNaN(note) || note < 0 || note > 20) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} doit être comprise entre 0 et 20`, path });
  }
};

const requirePdfWithin = (
  value: unknown,
  existingUrl: string | undefined,
  label: string,
  ctx: z.RefinementCtx,
  path: string[],
) => {
  if (!existingUrl && !firstBrowserFile(value)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} requis en PDF`, path });
    return;
  }

  if (!optionalFileWithin(value, FIVE_MB, ["application/pdf"])) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} doit etre un PDF de 5 Mo maximum`, path });
  }
};

const validateOptionalPdfWithin = (
  value: unknown,
  label: string,
  ctx: z.RefinementCtx,
  path: string[],
) => {
  if (!optionalFileWithin(value, FIVE_MB, ["application/pdf"])) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} doit etre un PDF de 5 Mo maximum`, path });
  }
};

export const step1Schema = z.object({
  nom: z.string().min(2, "Le nom est requis"),
  prenom: z.string().min(2, "Le prénom est requis"),
  email: z.string().email("Email invalide"),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères"),
});

export const step2Schema = z.object({
  otp: z.string().length(6, "Le code doit contenir 6 chiffres"),
});

export const step3Schema = z.object({
  nom: z.string().min(2, "Le nom est requis").regex(personNameRegex, "Le nom ne doit pas contenir de chiffres"),
  prenom: z.string().min(2, "Le prénom est requis").regex(personNameRegex, "Le prénom ne doit pas contenir de chiffres"),
  birthDate: z.string().min(1, "Date de naissance requise"),
  lieuNaissance: z.string().trim().min(2, "Lieu de naissance requis"),
  nationality: z.string().min(1, "Nationalité requise"),
  // Le Ministère n'accepte que F ou M.
  gender: z.enum(["M", "F"], { message: "Sélectionnez Féminin ou Masculin" }),
  address: z.string().min(5, "Adresse requise"),
  phone: z.string().min(4, "Téléphone requis"),
  phoneCountryCode: z.string().min(2, "Indicatif téléphone requis"),
  documentType: z.enum(["CNI", "PASSPORT", "TITRE_SEJOUR"]),
  identityDocumentNumber: z.string().min(5, "Numéro de document requis"),
  // Candidat étranger résidant au Maroc : N° du titre de séjour, facultatif (le passeport reste l'identifiant).
  titreSejour: z.string().optional(),
  cne: z.string().max(10, "CNE/MASSAR limité à 10 caractères").optional(),
  // Bac hors système éducatif marocain : pas de code Massar, « be » pour le Ministère.
  bacEtranger: z.boolean().optional(),
  // Informations exigées par le Ministère
  nomAr: z.string().optional(),
  prenomAr: z.string().optional(),
  paysOrigine: z.string().min(1, "Pays d'origine requis"),
  handicap: z.string().min(1, "Indiquez votre situation de handicap"),
  fonctionnaire: z.enum(["N", "O"], { message: "Indiquez si vous êtes fonctionnaire" }),
  // Situation familiale et parents
  situationFamiliale: z.enum(["Célibataire", "Marié(e)", "Divorcé(e)", "Veuf(ve)"], { message: "Sélectionnez la situation familiale" }),
  pereVivant: z.boolean(),
  nomPere: z.string().optional(),
  cinPere: z.string().optional(),
  mereVivante: z.boolean(),
  nomMere: z.string().optional(),
  cinMere: z.string().optional(),
  cniDocument: z.any().optional(),
  cniDocumentUrl: z.string().optional(),
  profilePhoto: z.any().optional(),
  profilePhotoUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  const birthDate = new Date(data.birthDate);
  const today = new Date();
  // Âge accepté par le Ministère : entre 14 et 70 ans.
  const maxBirthDate = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
  const minBirthDate = new Date(today.getFullYear() - 70, today.getMonth(), today.getDate());

  if (Number.isNaN(birthDate.getTime()) || birthDate > maxBirthDate || birthDate < minBirthDate) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "L'âge du candidat doit être compris entre 14 et 70 ans", path: ["birthDate"] });
  }

  if (!isValidPhoneForCountry(data.phone, data.phoneCountryCode)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Numéro de téléphone invalide pour l'indicatif sélectionné", path: ["phone"] });
  }

  const parents = [["Pere", data.pereVivant, data.nomPere, data.cinPere, "du père"], ["Mere", data.mereVivante, data.nomMere, data.cinMere, "de la mère"]] as const;
  for (const [cle, vivant, nom, cin, qui] of parents) {
    if (!vivant) continue;
    if (!nom || nom.trim().length < 3 || /\d/.test(nom)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Nom complet ${qui} requis (sans chiffres)`, path: [`nom${cle}`] });
    }
    if (!/^[A-Z0-9]{4,12}$/.test(cin?.trim().toUpperCase() || "")) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `CIN ${qui} : 4 à 12 lettres ou chiffres (ex. AB123456)`, path: [`cin${cle}`] });
    }
  }

  const marocain = data.paysOrigine === "Maroc";
  // Ministère : Massar/CNE obligatoire pour le système éducatif marocain, « be » pour les autres (case « bac étranger »).
  const cne = data.cne?.trim().toUpperCase() || "";
  if (data.bacEtranger) {
    // « be » : rien à contrôler.
  } else if (!cne) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CNE / Code Massar requis (cochez « bac étranger » si votre bac est hors système marocain)", path: ["cne"] });
  } else if (cne && !massarRegex.test(cne)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Format attendu : une lettre suivie de 9 chiffres (ex. R130000000) ou 10 chiffres", path: ["cne"] });
  }

  for (const [champ, libelle] of [["nomAr", "Le nom"], ["prenomAr", "Le prénom"]] as const) {
    const valeur = data[champ]?.trim() || "";
    if (marocain && !valeur) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${libelle} en arabe est requis pour les candidats marocains`, path: [champ] });
    } else if (valeur && !arabicNameRegex.test(valeur)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${libelle} doit être écrit en caractères arabes`, path: [champ] });
    }
  }

  const documentNumber = data.identityDocumentNumber.trim().toUpperCase();
  if (data.documentType === "CNI" && !cniMoroccoRegex.test(documentNumber)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Format CNI marocain attendu: une ou deux lettres suivies de 4 à 8 chiffres", path: ["identityDocumentNumber"] });
  }

  if (data.documentType === "PASSPORT" && !icaoPassportRegex.test(documentNumber)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Format passeport OACI attendu: 6 à 9 caractères alphanumériques", path: ["identityDocumentNumber"] });
  }

  const titreSejour = data.titreSejour?.trim().toUpperCase();
  if (data.documentType !== "CNI" && titreSejour && !/^[A-Z0-9]{5,12}$/.test(titreSejour)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "N° du titre de séjour : 5 à 12 lettres ou chiffres", path: ["titreSejour"] });
  }

  if (!data.cniDocumentUrl && !firstBrowserFile(data.cniDocument)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Document d'identité obligatoire", path: ["cniDocument"] });
  } else if (!optionalFileWithin(data.cniDocument, FIVE_MB, ["application/pdf"])) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Le document doit être un PDF de 5 Mo maximum", path: ["cniDocument"] });
  }

  if (!data.profilePhotoUrl && !firstBrowserFile(data.profilePhoto)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Photo de profil obligatoire", path: ["profilePhoto"] });
  } else if (!optionalFileWithin(data.profilePhoto, FIVE_MB, ["image/jpeg", "image/png", "image/webp"])) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "La photo doit être JPG, PNG ou WebP et ne pas dépasser 5 Mo", path: ["profilePhoto"] });
  }
});

export const BOURSE_STATUTS = {
  DEJA_ATTRIBUEE: "Bourse déjà attribuée",
  DEMANDE: "Demande de bourse",
  NON: "Non",
} as const;
export type BourseStatut = keyof typeof BOURSE_STATUTS;

export const TYPES_BOURSE = { EXCELLENCE: "Bourse d'excellence", SOCIALE: "Bourse sociale", AUTRE: "Autre bourse" } as const;
export type TypeBourse = keyof typeof TYPES_BOURSE;

/** Liste des pièces à fournir pour une demande de bourse (un PDF par pièce, max 5 Mo). */
export const PIECES_BOURSE = [
  { fichier: "rsuDocument", url: "rsuDocumentUrl", court: "RSU", obligatoire: true, libelle: "Attestation RSU (Registre Social Unifié)" },
  { fichier: "attestationRevenu", url: "attestationRevenuUrl", court: "Attestation de revenu (DGI)", obligatoire: true, libelle: "Attestation de revenu des parents (Direction Générale des Impôts / Trésorerie Générale)" },
  { fichier: "attestationTravail", url: "attestationTravailUrl", court: "Attestation travail / salaire", obligatoire: true, libelle: "Attestation de travail et de salaire des parents (ou attestation de non-travail)" },
  { fichier: "releveBancaire", url: "releveBancaireUrl", court: "Relevé bancaire 3 mois", obligatoire: true, libelle: "Relevé bancaire des 3 derniers mois des parents" },
  { fichier: "bourseAutreDocument", url: "bourseAutreDocumentUrl", court: "Autre justificatif", obligatoire: false, libelle: "Autre justificatif (facultatif)" },
] as const;

export const step4Schema = z.object({
  bourseStatut: z.enum(["DEJA_ATTRIBUEE", "DEMANDE", "NON"]),
  scholarshipRequested: z.boolean(),
  bourseType: z.string().optional(),
  bourseEtablissement: z.string().optional(),
  bourseProvince: z.string().optional(),
  bourseRegion: z.string().optional(),
  bourseRsu: z.string().optional(),
  parentsSepares: z.boolean().optional(),
  pereVivant: z.boolean().optional(),
  nomPere: z.string().optional(),
  cinPere: z.string().optional(),
  professionPere: z.string().optional(),
  revenuBrutPere: z.string().optional(),
  mereVivante: z.boolean().optional(),
  nomMere: z.string().optional(),
  cinMere: z.string().optional(),
  professionMere: z.string().optional(),
  revenuBrutMere: z.string().optional(),
  financialJustification: z.any().optional(),
  financialJustificationUrl: z.string().optional(),
  rsuDocument: z.any().optional(),
  rsuDocumentUrl: z.string().optional(),
  attestationTravail: z.any().optional(),
  attestationTravailUrl: z.string().optional(),
  releveBancaire: z.any().optional(),
  releveBancaireUrl: z.string().optional(),
  attestationRevenu: z.any().optional(),
  attestationRevenuUrl: z.string().optional(),
  bourseAutreDocument: z.any().optional(),
  bourseAutreDocumentUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.bourseStatut === "DEJA_ATTRIBUEE") {
    if (!data.bourseEtablissement?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Fondation / organisme qui a attribué la bourse requis", path: ["bourseEtablissement"] });
    }
    if (!data.bourseProvince?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Province requise", path: ["bourseProvince"] });
    }
    requirePdfWithin(data.financialJustification, data.financialJustificationUrl, "Copie du dossier de bourse (PDF)", ctx, ["financialJustification"]);
    return;
  }

  if (data.bourseStatut !== "DEMANDE") return;

  if (!data.bourseRsu?.trim()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Identifiant / score RSU requis", path: ["bourseRsu"] });
  }

  for (const piece of PIECES_BOURSE) {
    if (piece.obligatoire) {
      requirePdfWithin(data[piece.fichier], data[piece.url], piece.libelle, ctx, [piece.fichier]);
    } else {
      validateOptionalPdfWithin(data[piece.fichier], piece.libelle, ctx, [piece.fichier]);
    }
  }

  const checkParent = (
    vivant: boolean | undefined,
    nom: string | undefined,
    cin: string | undefined,
    profession: string | undefined,
    revenu: string | undefined,
    champs: { nom: "nomPere" | "nomMere"; cin: "cinPere" | "cinMere"; prof: "professionPere" | "professionMere"; rev: "revenuBrutPere" | "revenuBrutMere" },
    qui: string,
  ) => {
    if (vivant === false) return;
    const n = nom?.trim() || "";
    if (n.length < 3 || /\d/.test(n)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Nom complet ${qui} requis (sans chiffres)`, path: [champs.nom] });
    }
    if (!/^[A-Za-z0-9]{4,12}$/.test(cin?.trim() || "")) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `CIN ${qui} invalide (4 à 12 caractères)`, path: [champs.cin] });
    }
    if (!profession?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Profession ${qui} requise`, path: [champs.prof] });
    }
    const revStr = revenu?.trim() ?? "";
    const revNum = Number(revStr.replace(",", "."));
    if (revStr === "" || Number.isNaN(revNum) || revNum < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Revenu brut annuel ${qui} requis (saisissez 0 si néant)`, path: [champs.rev] });
    }
  };

  checkParent(data.pereVivant, data.nomPere, data.cinPere, data.professionPere, data.revenuBrutPere, {
    nom: "nomPere", cin: "cinPere", prof: "professionPere", rev: "revenuBrutPere",
  }, "du père");
  checkParent(data.mereVivante, data.nomMere, data.cinMere, data.professionMere, data.revenuBrutMere, {
    nom: "nomMere", cin: "cinMere", prof: "professionMere", rev: "revenuBrutMere",
  }, "de la mère");
});

/** Niveaux du dernier diplôme ; Bac+3 à Bac+5 utilisent les champs « bac3 » (diplôme supérieur). */
export const NIVEAUX_DIPLOME = ["bac", "bac+2", "bac+3", "bac+4", "bac+5"] as const;
export type NiveauDiplome = (typeof NIVEAUX_DIPLOME)[number];
export const NIVEAUX_SUPERIEURS: readonly string[] = ["bac+3", "bac+4", "bac+5"];
export type ProgramType = "LICENCE" | "MASTER" | "INGENIERIE" | "DOCTORAT";
/** Types de formation ouverts selon le dernier diplôme (même règle côté API). */
export const TYPES_FORMATION_PAR_NIVEAU: Record<NiveauDiplome, ProgramType[]> = {
  bac: ["LICENCE", "INGENIERIE"],
  "bac+2": ["LICENCE", "INGENIERIE"],
  "bac+3": ["MASTER", "INGENIERIE"],
  "bac+4": ["MASTER", "INGENIERIE"],
  "bac+5": ["DOCTORAT"],
};

export const step5Schema = z.object({
  programChoices: z.array(z.object({
    programType: z.enum(["LICENCE", "MASTER", "INGENIERIE", "DOCTORAT"], { message: "Sélectionnez le type de formation" }),
    campusId: z.string().min(1, "Sélectionnez un campus"),
    schoolId: z.string().min(1, "Sélectionnez une école"),
    formationId: z.string().min(1, "Sélectionnez une formation"),
  })).min(1, "Veuillez choisir au moins une formation").max(MAX_PROGRAM_CHOICES, `Maximum ${MAX_PROGRAM_CHOICES} choix`),
  diplomaType: z.enum(NIVEAUX_DIPLOME),
  bacType: z.string().optional(),
  bacTypeOther: z.string().optional(),
  // Informations exigées par le Ministère (codes et libellés officiels)
  bacSerie: z.string().min(1, "Série du baccalauréat requise"),
  bacAnnee: z.string().min(1, "Année d'obtention du bac requise"),
  diplomeAcces: z.string().optional(),
  mentionDiplome: z.string().min(1, "Mention requise"),
  lieuObtention: z.string().min(1, "Lieu d'obtention requis"),
  // Candidat post-bac : diplôme d'accès (année, établissement) et bac (mention, province)
  anneeDiplome: z.string().optional(),
  etablissementDiplome: z.string().optional(),
  mentionBac: z.string().optional(),
  provinceBac: z.string().optional(),
  bac2DiplomaType: z.string().optional(),
  bac2Field: z.string().optional(),
  bac3DiplomaType: z.string().optional(),
  bac3Field: z.string().optional(),

  // Notes Bac (Toutes catégories)
  noteRegionale: z.string().min(1, "Note régionale requise"),
  noteNationale: z.string().min(1, "Note nationale requise"),
  noteBacTotal: z.string().min(1, "Note totale du Bac requise"),

  // Notes Bac+2
  notesS1: z.string().optional(),
  notesS2: z.string().optional(),
  notesS3: z.string().optional(),
  notesS4: z.string().optional(),

  // Notes Bac+3
  notesS5: z.string().optional(),
  notesS6: z.string().optional(),

  // Documents
  releveNotesBac: z.any().optional(),
  releveNotesBac2: z.any().optional(),
  releveNotesBac3: z.any().optional(),
  diplomeBac: z.any().optional(),
  diplomeBac2: z.any().optional(),
  diplomeBac3: z.any().optional(),
  releveNotesBacUrl: z.string().optional(),
  releveNotesBac2Url: z.string().optional(),
  releveNotesBac3Url: z.string().optional(),
  diplomeBacUrl: z.string().optional(),
  diplomeBac2Url: z.string().optional(),
  diplomeBac3Url: z.string().optional(),
}).superRefine((data, ctx) => {
  validateRequiredNote(data.noteRegionale, "Note régionale", ctx, ["noteRegionale"]);
  validateRequiredNote(data.noteNationale, "Note nationale", ctx, ["noteNationale"]);
  validateRequiredNote(data.noteBacTotal, "Note totale du Bac", ctx, ["noteBacTotal"]);

  const anneeBac = Number(data.bacAnnee);
  if (data.bacAnnee && (!Number.isInteger(anneeBac) || anneeBac < 1950 || anneeBac > new Date().getFullYear())) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Année entre 1950 et ${new Date().getFullYear()}`, path: ["bacAnnee"] });
  }

  if (data.diplomaType !== "bac") {
    if (!data.diplomeAcces?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Diplôme obtenu requis", path: ["diplomeAcces"] });
    }
    const anneeDiplome = Number(data.anneeDiplome);
    if (!Number.isInteger(anneeDiplome) || anneeDiplome > new Date().getFullYear() || (Number.isInteger(anneeBac) && anneeDiplome <= anneeBac)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Année d'obtention requise (après le bac)", path: ["anneeDiplome"] });
    }
    if (!data.etablissementDiplome?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Établissement d'obtention requis", path: ["etablissementDiplome"] });
    }
    if (!data.mentionBac) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Mention du bac requise", path: ["mentionBac"] });
    }
    if (!data.provinceBac?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Province d'obtention du bac requise", path: ["provinceBac"] });
    }
  }

  if (data.diplomaType === "bac+2") {
    if (!data.bac2Field?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Spécialité du diplôme requise", path: ["bac2Field"] });
    }
    requirePdfWithin(data.releveNotesBac2, data.releveNotesBac2Url, "Le releve Bac+2", ctx, ["releveNotesBac2"]);
  }

  const superieur = NIVEAUX_SUPERIEURS.includes(data.diplomaType);
  const niveau = data.diplomaType.replace("bac", "Bac");
  if (superieur) {
    if (!data.bac3Field?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Spécialité du diplôme requise", path: ["bac3Field"] });
    }
    requirePdfWithin(data.releveNotesBac3, data.releveNotesBac3Url, `Le releve ${niveau}`, ctx, ["releveNotesBac3"]);
  }

  requirePdfWithin(data.diplomeBac, data.diplomeBacUrl, "Le diplome du baccalaureat", ctx, ["diplomeBac"]);
  requirePdfWithin(data.releveNotesBac, data.releveNotesBacUrl, "Le releve de notes du Bac", ctx, ["releveNotesBac"]);

  if (data.diplomaType === "bac+2") {
    requirePdfWithin(data.diplomeBac2, data.diplomeBac2Url, "Le diplome Bac+2", ctx, ["diplomeBac2"]);
  } else {
    validateOptionalPdfWithin(data.diplomeBac2, "Le diplome Bac+2", ctx, ["diplomeBac2"]);
  }

  if (superieur) {
    requirePdfWithin(data.diplomeBac3, data.diplomeBac3Url, `Le diplome ${niveau}`, ctx, ["diplomeBac3"]);
  } else {
    validateOptionalPdfWithin(data.diplomeBac3, "Le diplome Bac+3", ctx, ["diplomeBac3"]);
  }

  data.programChoices.forEach((choice, index) => {
    if (choice.programType && !TYPES_FORMATION_PAR_NIVEAU[data.diplomaType].includes(choice.programType)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Type de formation non accessible avec votre dernier diplôme", path: ["programChoices", index, "programType"] });
    }
  });

  if (data.diplomaType === "bac+2" || data.diplomaType === "bac+3") {
    validateRequiredNote(data.notesS1, "Note S1", ctx, ["notesS1"]);
    validateRequiredNote(data.notesS2, "Note S2", ctx, ["notesS2"]);
    validateRequiredNote(data.notesS3, "Note S3", ctx, ["notesS3"]);
    validateRequiredNote(data.notesS4, "Note S4", ctx, ["notesS4"]);
  } else {
    validateOptionalNote(data.notesS1, "Note S1", ctx, ["notesS1"]);
    validateOptionalNote(data.notesS2, "Note S2", ctx, ["notesS2"]);
    validateOptionalNote(data.notesS3, "Note S3", ctx, ["notesS3"]);
    validateOptionalNote(data.notesS4, "Note S4", ctx, ["notesS4"]);
  }
  if (data.diplomaType === "bac+3") {
    validateRequiredNote(data.notesS5, "Note S5", ctx, ["notesS5"]);
    validateRequiredNote(data.notesS6, "Note S6", ctx, ["notesS6"]);
  } else {
    validateOptionalNote(data.notesS5, "Note S5", ctx, ["notesS5"]);
    validateOptionalNote(data.notesS6, "Note S6", ctx, ["notesS6"]);
  }
});

export type Step1Data = z.infer<typeof step1Schema>;
export type Step2Data = z.infer<typeof step2Schema>;
export type Step3Data = z.infer<typeof step3Schema>;
export type Step4Data = z.infer<typeof step4Schema>;
export type Step5Data = z.infer<typeof step5Schema>;

export type AdmissionFormData = Step1Data & Step2Data & Step3Data & Step4Data & Step5Data;
