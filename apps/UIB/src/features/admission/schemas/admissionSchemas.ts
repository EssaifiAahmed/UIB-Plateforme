import { z } from "zod";
import { isValidPhoneForCountry } from "../utils/countries";
import { CNE_HORS_SYSTEME_MAROCAIN } from "../data/ministereNomenclatures";

const FIVE_MB = 5 * 1024 * 1024;
export const MAX_PROGRAM_CHOICES = 5;
const personNameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;
const cniMoroccoRegex = /^[A-Z]{1,2}\d{4,8}$/;
const icaoPassportRegex = /^[A-Z0-9]{6,9}$/;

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
  nom_arabe: z.string().min(2, "Le nom en arabe est requis"),
  prenom_arabe: z.string().min(2, "Le prénom en arabe est requis"),
  birthDate: z.string().min(1, "Date de naissance requise"),
  lieu_naissance: z.string().min(2, "Lieu de naissance requis"),
  nationality: z.string().min(1, "Pays d'origine requis"),
  gender: z.enum(["F", "M"], { message: "Sélectionnez Féminin (F) ou Masculin (M)" }),
  handicap: z.enum(["N", "A", "M", "V", "AM", "AV", "MV", "T", "XX"]),
  fonctionnaire: z.enum(["O", "N"]),
  situation_familiale: z.enum(["Célibataire", "Marié(e)", "Divorcé(e)"], { message: "Sélectionnez la situation familiale" }),
  pere_vivant: z.boolean(),
  nom_pere: z.string().optional(),
  cin_pere: z.string().optional(),
  mere_vivante: z.boolean(),
  nom_mere: z.string().optional(),
  cin_mere: z.string().optional(),
  address: z.string().min(5, "Adresse requise"),
  phone: z.string().min(4, "Téléphone requis"),
  phoneCountryCode: z.string().min(2, "Indicatif téléphone requis"),
  documentType: z.enum(["CNI", "PASSPORT"]),
  identityDocumentNumber: z.string().min(5, "Numéro de document requis"),
  isForeignBac: z.boolean().optional(),
  cne: z.string().min(2, "CNE/MASSAR requis").max(15, "CNE/MASSAR limité à 15 caractères"),
  cniDocument: z.any().optional(),
  cniDocumentUrl: z.string().optional(),
  profilePhoto: z.any().optional(),
  profilePhotoUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  const birthDate = new Date(data.birthDate);
  const today = new Date();
  const maxBirthDate = new Date(today.getFullYear() - 14, today.getMonth(), today.getDate());
  const minBirthDate = new Date(today.getFullYear() - 70, today.getMonth(), today.getDate());

  if (Number.isNaN(birthDate.getTime()) || birthDate > maxBirthDate || birthDate < minBirthDate) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "L'âge du candidat doit être compris entre 14 et 70 ans", path: ["birthDate"] });
  }

  if (!isValidPhoneForCountry(data.phone, data.phoneCountryCode)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Numéro de téléphone invalide pour l'indicatif sélectionné", path: ["phone"] });
  }

  if (data.pere_vivant) {
    if (!data.nom_pere || data.nom_pere.trim().length < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Nom complet du père requis", path: ["nom_pere"] });
    }
    if (!data.cin_pere || data.cin_pere.trim().length < 4) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CIN du père requise", path: ["cin_pere"] });
    }
  }

  if (data.mere_vivante) {
    if (!data.nom_mere || data.nom_mere.trim().length < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Nom complet de la mère requis", path: ["nom_mere"] });
    }
    if (!data.cin_mere || data.cin_mere.trim().length < 4) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CIN de la mère requise", path: ["cin_mere"] });
    }
  }

  const trimmedCne = data.cne.trim();
  const isBe = data.isForeignBac || trimmedCne.toLowerCase() === CNE_HORS_SYSTEME_MAROCAIN;
  if (isBe) {
    if (trimmedCne.toLowerCase() !== CNE_HORS_SYSTEME_MAROCAIN) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Pour un baccalauréat étranger, la valeur doit être 'be'", path: ["cne"] });
    }
  } else if (trimmedCne.length < 8 || !/^[A-Z0-9]+$/i.test(trimmedCne)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Code Massar / CNE marocain invalide (8 à 15 caractères alphanumériques)", path: ["cne"] });
  }

  const isMoroccan = data.nationality.trim().toLowerCase() === "maroc";
  const expectedDocType = isMoroccan ? "CNI" : "PASSPORT";
  const documentNumber = data.identityDocumentNumber.trim().toUpperCase();
  if (expectedDocType === "CNI" && !cniMoroccoRegex.test(documentNumber)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Format CNIE marocain attendu: 1 ou 2 lettres suivies de 4 à 8 chiffres", path: ["identityDocumentNumber"] });
  }

  if (expectedDocType === "PASSPORT" && !icaoPassportRegex.test(documentNumber)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Format passeport attendu: 6 à 9 caractères alphanumériques", path: ["identityDocumentNumber"] });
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

export const step4Schema = z.object({
  scholarshipRequested: z.boolean(),
  rsuDocument: z.any().optional(),
  rsuDocumentUrl: z.string().optional(),
  financialJustification: z.any().optional(),
  financialJustificationUrl: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.scholarshipRequested) {
    requirePdfWithin(
      data.rsuDocument,
      data.rsuDocumentUrl,
      "Le document RSU",
      ctx,
      ["rsuDocument"],
    );
    requirePdfWithin(
      data.financialJustification,
      data.financialJustificationUrl,
      "Le justificatif de situation financière",
      ctx,
      ["financialJustification"],
    );
  } else {
    validateOptionalPdfWithin(data.rsuDocument, "Le document RSU", ctx, ["rsuDocument"]);
    validateOptionalPdfWithin(data.financialJustification, "Le justificatif de situation financière", ctx, ["financialJustification"]);
  }
});

export const step5Schema = z.object({
  programChoices: z.array(z.object({
    programType: z.enum(["LICENCE", "MASTER", "INGENIERIE"], { message: "Sélectionnez le type de formation" }),
    campusId: z.string().min(1, "Sélectionnez un campus"),
    schoolId: z.string().min(1, "Sélectionnez une école"),
    formationId: z.string().min(1, "Sélectionnez une filière"),
  })).min(1, "Veuillez choisir au moins une filière").max(MAX_PROGRAM_CHOICES, `Maximum ${MAX_PROGRAM_CHOICES} choix`),
  diplomaType: z.enum(["bac", "bac+2", "bac+3"]),
  diplome_acces: z.string().min(1, "Diplôme d'accès requis"),
  bac_serie: z.string().min(1, "Série du baccalauréat requise"),
  bac_annee: z.string().regex(/^\d{4}\/\d{4}$/, "Année d'obtention du Bac requise (AAAA/AAAA+1)"),
  bac_mention: z.string().optional(),
  bac_province: z.string().optional(),
  mention_acces: z.enum(["p", "ab", "b", "tb", "e", "ns"], { message: "Mention du diplôme d'accès requise" }),
  lieu_obtention_diplome: z.string().min(1, "Province d'obtention du diplôme d'accès requise"),
  annee_dernier_diplome: z.string().optional(),
  ecole_dernier_diplome: z.string().optional(),
  bacType: z.string().optional(),
  bacTypeOther: z.string().optional(),
  bac2DiplomaType: z.string().optional(),
  bac2Field: z.string().optional(),
  bac3DiplomaType: z.string().optional(),
  bac3Field: z.string().optional(),

  // Notes Bac (Toutes catégories)
  noteRegionale: z.string().min(1, "Note régionale requise"),
  noteNationale: z.string().min(1, "Note nationale requise"),
  noteBacTotal: z.string().optional(),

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
  validateOptionalNote(data.noteBacTotal, "Note totale du Bac", ctx, ["noteBacTotal"]);

  if (data.diplomaType === "bac+2" || data.diplomaType === "bac+3") {
    if (!data.bac_province?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Province d'obtention du Bac requise", path: ["bac_province"] });
    }
    if (!["p", "ab", "b", "tb", "e", "ns"].includes(String(data.bac_mention || ""))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Mention du Bac requise", path: ["bac_mention"] });
    }
  }

  if (data.diplomaType === "bac+2") {
    if (!data.annee_dernier_diplome?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Année d'obtention du diplôme Bac+2 requise", path: ["annee_dernier_diplome"] });
    }
    if (!data.ecole_dernier_diplome?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "École / Établissement d'obtention requis", path: ["ecole_dernier_diplome"] });
    }
    if (!data.bac2Field?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Filière / Spécialité du diplôme Bac+2 requise", path: ["bac2Field"] });
    }
    requirePdfWithin(data.releveNotesBac2, data.releveNotesBac2Url, "Le releve Bac+2", ctx, ["releveNotesBac2"]);
  }

  if (data.diplomaType === "bac+3") {
    if (!data.annee_dernier_diplome?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Année d'obtention du diplôme Bac+3 requise", path: ["annee_dernier_diplome"] });
    }
    if (!data.ecole_dernier_diplome?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "École / Établissement d'obtention requis", path: ["ecole_dernier_diplome"] });
    }
    if (!data.bac3Field?.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Filière / Spécialité du diplôme Bac+3 requise", path: ["bac3Field"] });
    }
    requirePdfWithin(data.releveNotesBac3, data.releveNotesBac3Url, "Le releve Bac+3", ctx, ["releveNotesBac3"]);
  }

  requirePdfWithin(data.diplomeBac, data.diplomeBacUrl, "Le diplome du baccalaureat", ctx, ["diplomeBac"]);
  requirePdfWithin(data.releveNotesBac, data.releveNotesBacUrl, "Le releve de notes du Bac", ctx, ["releveNotesBac"]);

  if (data.diplomaType === "bac+2") {
    requirePdfWithin(data.diplomeBac2, data.diplomeBac2Url, "Le diplome Bac+2", ctx, ["diplomeBac2"]);
  } else {
    validateOptionalPdfWithin(data.diplomeBac2, "Le diplome Bac+2", ctx, ["diplomeBac2"]);
  }

  if (data.diplomaType === "bac+3") {
    requirePdfWithin(data.diplomeBac3, data.diplomeBac3Url, "Le diplome Bac+3", ctx, ["diplomeBac3"]);
  } else {
    validateOptionalPdfWithin(data.diplomeBac3, "Le diplome Bac+3", ctx, ["diplomeBac3"]);
  }

  data.programChoices.forEach((choice, index) => {
    if ((data.diplomaType === "bac" || data.diplomaType === "bac+2") && choice.programType === "MASTER") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Le master est réservé aux candidats Bac+3", path: ["programChoices", index, "programType"] });
    }
    if (data.diplomaType === "bac+3" && choice.programType === "LICENCE") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "La licence est réservée aux candidats Bac ou Bac+2", path: ["programChoices", index, "programType"] });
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
