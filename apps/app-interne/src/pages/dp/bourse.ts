/** Demande de bourse saisie à l'inscription en ligne (mêmes libellés que le site UIB). */
export const TYPES_BOURSE: Record<string, string> = {
  EXCELLENCE: "Bourse d'excellence",
  SOCIALE: 'Bourse sociale',
  AUTRE: 'Autre bourse',
};

/** Pièces de la bourse, chacune déposée séparément (champ du dossier → libellé). */
export const PIECES_BOURSE = [
  { champ: 'fich_rsu', libelle: 'Attestation RSU' },
  { champ: 'bourse_attestation_travail_url', libelle: 'Attestation travail / salaire (ou non-travail) des parents' },
  { champ: 'bourse_releve_bancaire_url', libelle: 'Relevé bancaire 3 derniers mois' },
  { champ: 'bourse_attestation_revenu_url', libelle: 'Attestation de revenu (Trésorerie Générale)' },
] as const;

export const typeBourseLabel = (dossier: any) => TYPES_BOURSE[dossier?.bourse_type] || (dossier?.demande_bourse ? 'Demandée' : '-');
