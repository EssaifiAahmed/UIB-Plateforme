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
  if (type === "DOCTORAT") return "DOCTORAT";
  return "INGENIERIE";
};

export const dossierToAdmissionFormData = (
  dossier: any,
  seedData: Partial<AdmissionFormData> = {},
): Partial<AdmissionFormData> => {
  const personne = dossier?.personne || dossier?.candidat?.personne || {};
  // Étranger : passeport = identifiant (un ancien dossier « titre de séjour » est repris en passeport + titre).
  const documentType = dossier?.document_type === "CNI" || (!dossier?.document_type && personne?.cin) ? "CNI" : "PASSPORT";
  const numeroPiece = documentType === "CNI" ? personne?.cin : personne?.passeport;

  return {
    ...seedData,
    nom: personne?.nom || seedData.nom || "",
    prenom: personne?.prenom || seedData.prenom || "",
    email: personne?.email_personnel || personne?.email_academique || seedData.email || "",
    birthDate: toDateInput(personne?.date_naissance),
    nationality: personne?.nationalite || seedData.nationality || "Maroc",
    lieuNaissance: personne?.lieu_naissance || "",
    situationFamiliale: personne?.situation_familiale || seedData.situationFamiliale || "Célibataire",
    parentsSepares: personne?.parents_separes ?? seedData.parentsSepares ?? false,
    pereVivant: personne?.pere_vivant ?? seedData.pereVivant ?? true,
    nomPere: personne?.nom_pere || "",
    cinPere: personne?.cin_pere || "",
    professionPere: personne?.profession_pere || "",
    revenuBrutPere: personne?.revenu_brut_pere !== null && personne?.revenu_brut_pere !== undefined ? String(personne.revenu_brut_pere) : "",
    mereVivante: personne?.mere_vivante ?? seedData.mereVivante ?? true,
    nomMere: personne?.nom_mere || "",
    cinMere: personne?.cin_mere || "",
    professionMere: personne?.profession_mere || "",
    revenuBrutMere: personne?.revenu_brut_mere !== null && personne?.revenu_brut_mere !== undefined ? String(personne.revenu_brut_mere) : "",
    gender: personne?.sexe === "F" || personne?.sexe === "M" ? personne.sexe : seedData.gender === "F" ? "F" : "M",
    address: personne?.adresse || "",
    phone: personne?.telephone || seedData.phone || "",
    phoneCountryCode: "MA",
    documentType,
    identityDocumentNumber: numeroPiece || "",
    titreSejour: documentType === "PASSPORT" ? personne?.titre_sejour || "" : "",
    cne: dossier?.cne === "be" ? "" : dossier?.cne || "",
    bacEtranger: dossier?.cne === "be",
    cniDocumentUrl: dossier?.cin_url || "",
    profilePhotoUrl: personne?.photo_url || "",
    nomAr: personne?.nom_ar || "",
    prenomAr: personne?.prenom_ar || "",
    paysOrigine: dossier?.pays_origine || personne?.nationalite || seedData.paysOrigine || "Maroc",
    handicap: dossier?.handicap || "N",
    fonctionnaire: dossier?.est_fonctionnaire ? "O" : "N",

    bourseStatut:
      dossier?.bourse_statut === "DEJA_ATTRIBUEE" || dossier?.bourse_statut === "DEMANDE" || dossier?.bourse_statut === "NON"
        ? dossier.bourse_statut
        : dossier?.demande_bourse
          ? "DEMANDE"
          : "NON",
    bourseRsu: dossier?.bourse_rsu || "",
    scholarshipRequested: Boolean(dossier?.demande_bourse),
    rsuDocumentUrl: dossier?.fich_rsu || "",
    bourseType: dossier?.bourse_type || "",
    bourseEtablissement: dossier?.bourse_etablissement || "",
    bourseProvince: dossier?.bourse_province || "",
    bourseRegion: dossier?.bourse_region || "",
    attestationTravailUrl: dossier?.bourse_attestation_travail_url || "",
    releveBancaireUrl: dossier?.bourse_releve_bancaire_url || "",
    attestationRevenuUrl: dossier?.bourse_attestation_revenu_url || "",
    financialJustificationUrl: dossier?.bourse_statut !== "DEMANDE" ? dossier?.justificatif_bourse_url || "" : "",
    bourseAutreDocumentUrl: dossier?.bourse_statut === "DEMANDE" ? dossier?.justificatif_bourse_url || "" : "",

    diplomaType: dossier?.diploma_type || "bac",
    bacType: dossier?.bac_type || "",
    bacTypeOther: dossier?.bac_type_other || "",
    bacSerie: dossier?.bac_serie || "",
    bacAnnee: dossier?.bac_annee ? String(dossier.bac_annee) : "",
    diplomeAcces: dossier?.diplome_acces || "",
    mentionDiplome: dossier?.mention_diplome_acces || "",
    lieuObtention: dossier?.lieu_obtention_diplome || "",
    anneeDiplome: dossier?.annee_diplome_acces ? String(dossier.annee_diplome_acces) : "",
    etablissementDiplome: dossier?.etablissement_diplome_acces || "",
    mentionBac: dossier?.bac_mention || "",
    provinceBac: dossier?.bac_province || "",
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
      campusId: String(voeu?.campus_id || dossier?.campus_id || dossier?.campus?.id_campus || ""),
      schoolId: String(voeu?.filiere?.departement?.ecole_id || dossier?.ecole_id || dossier?.ecole?.id_ecole || ""),
      formationId: String(voeu?.filiere_id || voeu?.filiere?.id_filiere || ""),
    })),
  };
};
