// Libellés des codes Ministère (mention, handicap), partagés par la déclaration et les admissions.
export const MENTIONS: Record<string, string> = { p: 'Passable', ab: 'Assez bien', b: 'Bien', tb: 'Très bien', e: 'Excellent', ns: 'Non spécifié' };
export const HANDICAPS: Record<string, string> = {
  N: 'Aucun', A: 'Auditif', M: 'Moteur', V: 'Visuel', AM: 'Auditif moteur', AV: 'Auditif visuel',
  MV: 'Moteur visuel', T: 'Auditif moteur visuel', XX: 'Autre',
};
