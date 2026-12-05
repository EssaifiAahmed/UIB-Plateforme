/**
 * Résout automatiquement le "Code filière" officiel du Ministère pour une filière donnée
 * en tenant compte du campus de l'étudiant (ex: Mohammedia vs Essaouira) et de l'accréditation
 * active la plus récente.
 */
export function resolveCodeFiliereMinistere(
  filiere: {
    code?: string | null;
    code_ministere?: string | null;
    accreditations?: Array<{
      code_ministere: string;
      campus_id?: number | null;
      annee_accreditation?: number | null;
      est_active?: boolean | null;
    }>;
  } | null | undefined,
  campusId?: number | null,
): string | null {
  if (!filiere) return null;

  const activeAccreditations = (filiere.accreditations || [])
    .filter((acc) => acc.est_active !== false && Boolean(acc.code_ministere))
    .sort((a, b) => (b.annee_accreditation || 0) - (a.annee_accreditation || 0));

  if (campusId && activeAccreditations.length > 0) {
    const campusMatch = activeAccreditations.find((acc) => acc.campus_id === campusId);
    if (campusMatch) {
      return campusMatch.code_ministere;
    }
  }

  return filiere.code_ministere || activeAccreditations[0]?.code_ministere || filiere.code || null;
}
