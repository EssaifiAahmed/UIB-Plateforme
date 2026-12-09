/** Bourse saisie à l'inscription en ligne (mêmes libellés que le site UIB, page 3). */
export const BOURSE_STATUTS: Record<string, string> = {
  DEJA_ATTRIBUEE: 'Bourse déjà attribuée',
  DEMANDE: 'Demande de bourse',
  NON: 'Non',
};

/** Pièces de la bourse, chacune déposée séparément (champ du dossier → libellé). */
export const PIECES_BOURSE = [
  { champ: 'fich_rsu', libelle: 'Attestation RSU' },
  { champ: 'bourse_attestation_revenu_url', libelle: 'Attestation de revenu des parents (DGI)' },
  { champ: 'bourse_attestation_travail_url', libelle: 'Attestation travail / salaire (ou non-travail) des parents' },
  { champ: 'bourse_releve_bancaire_url', libelle: 'Relevé bancaire 3 derniers mois' },
] as const;

/** Dossiers déposés avant les 3 choix : « demande de bourse » si une bourse avait été demandée. */
export const statutBourse = (dossier: any): string =>
  dossier?.bourse_statut in BOURSE_STATUTS ? dossier.bourse_statut : dossier?.demande_bourse ? 'DEMANDE' : 'NON';

export const typeBourseLabel = (dossier: any) => (dossier?.demande_bourse ? BOURSE_STATUTS[statutBourse(dossier)] : '-');