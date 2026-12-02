/**
 * Detects the current academic year from a list of academic years.
 *
 * Strategy (in order):
 *  1. Use the year flagged as `est_active` by the administration.
 *  2. Check if the current date falls within [date_debut, date_fin] of any year.
 *  3. Match by libelle pattern (e.g. "2025/2026" or "2025-2026").
 *  4. Fallback to the first year in the list.
 *
 * @param years - Array of academic year objects from the API.
 * @returns The id_annee of the detected year, or null if the list is empty.
 */
export function detectAcademicYear(years: any[]): number | null {
  if (!Array.isArray(years) || years.length === 0) return null;

  const currentDate = new Date();
  const currentMonth = currentDate.getMonth(); // 0-indexed
  const currentCalendarYear = currentDate.getFullYear();

  // Academic year starts in September (month 8)
  const academicStartYear = currentMonth >= 8 ? currentCalendarYear : currentCalendarYear - 1;
  const academicEndYear = academicStartYear + 1;

  const targetLibelle1 = `${academicStartYear}/${academicEndYear}`;
  const targetLibelle2 = `${academicStartYear}-${academicEndYear}`;

  // 1. Active flag configured by super admin
  let matched = years.find((y: any) => y.est_active);

  // 2. Date range match
  if (!matched) {
    matched = years.find((y: any) => {
    if (!y.date_debut || !y.date_fin) return false;
    const start = new Date(y.date_debut);
    const end = new Date(y.date_fin);
    return currentDate >= start && currentDate <= end;
    });
  }

  // 3. Libelle match
  if (!matched) {
    matched = years.find((y: any) => {
      const lib = (y.libelle || '').trim();
      return (
        lib === targetLibelle1 ||
        lib === targetLibelle2 ||
        lib.startsWith(String(academicStartYear))
      );
    });
  }

  // 4. First in list
  if (!matched) {
    matched = years[0];
  }

  return matched?.id_annee ?? null;
}

/**
 * Returns the libelle of the detected academic year, or an empty string.
 */
export function getAcademicYearLabel(years: any[]): string {
  const id = detectAcademicYear(years);
  if (id === null) return '';
  const found = years.find((y: any) => y.id_annee === id);
  return found?.libelle || '';
}
