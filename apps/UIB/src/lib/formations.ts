import type { FormationSummary, School } from "./payloadTypes";

// Libellés d'affichage des types de formation.
// Le contenu des formations (catalogue, objectifs, programme, frais...) est géré dans Payload CMS.
export type FormationType = 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR' | 'CLASSE_PREPA';

export const typeLabels: Record<FormationType, string> = {
  CLASSE_PREPA: 'Classe Préparatoire',
  CYCLE_INGENIEUR: 'Cycle Ingénieur',
  LICENCE: 'Licence',
  MASTER: 'Master',
};

export const getTypeLabel = (type?: string) =>
  (type && typeLabels[type.toUpperCase() as FormationType]) || type || '';

export const getFormationSchools = ({ school }: Pick<FormationSummary, "school">) =>
  (school ?? []).filter((entry): entry is School => entry !== null && typeof entry === "object");
