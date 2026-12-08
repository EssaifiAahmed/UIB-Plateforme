import { AdmissionFormData } from "../schemas/admissionSchemas";

const toDateInput = (value?: string | Date | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const toScore = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "";
  return String(value);
};

const programTypeFromFiliereType = (type?: string) => {
  if (type === "LICENCE") return "LICENCE";
  if (type === "MASTER") return "MASTER";
  return "INGENIERIE";
};

export const dossierToAdmissionFormData = (
  dossier: any,
  seedData: Partial<AdmissionFormData> = {},
): Partial<AdmissionFormData> => {
  const personne = dossier?.personne || dossier?.candidat?.personne || {};
  const documentType = dossier?.document_type || (personne?.passeport ? "PASSPORT" : "CNI");

  return {
    ...seedData,
    nom: personne?.nom || seedData.nom || "",
    prenom: personne?.prenom || seedData.prenom || "",
    nom_arabe: personne?.nom_arabe || seedData.nom_arabe || "",
    prenom_arabe: personne?.prenom_arabe || seedData.prenom_arabe || "",
    email: personne?.email_personnel || personne?.email_academique || seedData.email || "",
    situation_familiale: personne?.situation_familiale || seedData.situation_familiale || "Célibataire",
    pere_vivant: personne?.pere_vivant ?? seedData.pere_vivant ?? true,
    nom_pere: personne?.nom_pere || seedData.nom_pere || "",
    cin_pere: personne?.cin_pere || seedData.cin_pere || "",
    mere_vivante: personne?.mere_vivante ?? seedData.mere_vivante ?? true,
    nom_mere: personne?.nom_mere || seedData.nom_mere || "",
    cin_mere: personne?.cin_mere || seedData.cin_mere || "",
    birthDate: toDateInput(personne?.date_naissance),
    lieu_naissance: personne?.lieu_naissance || seedData.lieu_naissance || "",
    nationality: personne?.nationalite || seedData.nationality || "Maroc",
    gender: personne?.sexe === "F" || personne?.sexe === "M" ? personne.sexe : (seedData.gender === "F" || seedData.gender === "M" ? seedData.gender : "M"),
    handicap: personne?.handicap || "N",
    fonctionnaire: personne?.fonctionnaire || "N",
    address: personne?.adresse || "",
    phone: personne?.telephone || seedData.phone || "",
    phoneCountryCode: "MA",
    documentType,
    identityDocumentNumber: documentType === "PASSPORT" ? personne?.passeport || "" : personne?.cin || "",
    isForeignBac: String(dossier?.cne || "").trim().toLowerCase() === "be",
    cne: dossier?.cne || "",
    cniDocumentUrl: dossier?.cin_url || "",
    profilePhotoUrl: personne?.photo_url || "",

    scholarshipRequested: Boolean(dossier?.demande_bourse),
    rsuDocumentUrl: dossier?.fich_rsu || "",
    financialJustificationUrl: dossier?.justificatif_bourse_url || "",

    diplomaType: dossier?.diploma_type || "bac",
    diplome_acces: dossier?.diplome_acces || "",
    bac_serie: dossier?.bac_serie || "",
    bac_annee: dossier?.bac_annee || "",
    bac_mention: dossier?.bac_mention || undefined,
    bac_province: dossier?.bac_province || "",
    mention_acces: dossier?.mention_acces || undefined,
    lieu_obtention_diplome: dossier?.lieu_obtention_diplome || "",
    annee_dernier_diplome: dossier?.annee_dernier_diplome || "",
    ecole_dernier_diplome: dossier?.ecole_dernier_diplome || "",
    bacType: dossier?.bac_type || "",
    bacTypeOther: dossier?.bac_type_other || "",
    bac2DiplomaType: dossier?.bac2_diploma_type || "",
    bac2Field: dossier?.bac2_field || "",
    bac3DiplomaType: dossier?.bac3_diploma_type || "",
    bac3Field: dossier?.bac3_field || "",
    noteRegionale: toScore(dossier?.note_regionale),
    noteNationale: toScore(dossier?.note_nationale),
    noteBacTotal: toScore(dossier?.note_bac_total),
    notesS1: toScore(dossier?.notes_s1),
    notesS2: toScore(dossier?.notes_s2),
    notesS3: toScore(dossier?.notes_s3),
    notesS4: toScore(dossier?.notes_s4),
    notesS5: toScore(dossier?.notes_s5),
    notesS6: toScore(dossier?.notes_s6),
    diplomeBacUrl: dossier?.diplome_bac_url || dossier?.bac_url || "",
    releveNotesBacUrl: dossier?.releve_notes_bac_url || dossier?.releve_notes_url || "",
    diplomeBac2Url: dossier?.diplome_bac2_url || "",
    releveNotesBac2Url: dossier?.releve_notes_bac2_url || "",
    diplomeBac3Url: dossier?.diplome_bac3_url || "",
    releveNotesBac3Url: dossier?.releve_notes_bac3_url || "",

    programChoices: (dossier?.voeux || []).map((voeu: any) => ({
      programType: programTypeFromFiliereType(voeu?.filiere?.type),
      campusId: String(voeu?.campus_id || voeu?.campus?.id_campus || dossier?.campus_id || dossier?.campus?.id_campus || ""),
      schoolId: String(voeu?.filiere?.departement?.ecole_id || dossier?.ecole_id || dossier?.ecole?.id_ecole || ""),
      formationId: String(voeu?.filiere_id || voeu?.filiere?.id_filiere || ""),
    })),
  };
};
