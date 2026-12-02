import { api } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';

export type TeacherWorkspace = {
  professor: any;
  academicYear: any;
  academicYears: any[];
  affectations: any[];
};

export type TeacherSelection = {
  formationType: string;
  filiereId: string;
  niveauId: string;
  semestre: string;
  groupeId: string;
  moduleId: string;
  elementId: string;
};

export const semesters = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];

export const emptySelection: TeacherSelection = {
  formationType: '',
  filiereId: '',
  niveauId: '',
  semestre: '',
  groupeId: '',
  moduleId: '',
  elementId: '',
};

export const toArray = (value: any) => (Array.isArray(value) ? value : (value?.data || []));

export const loadTeacherWorkspace = async (fallbackProfId?: number, preferredYearId?: number): Promise<TeacherWorkspace> => {
  const [currentProfessor, yearsResponse] = await Promise.all([
    api.getCurrentProfessor(),
    api.getAnneesUniversitaires().catch(() => ({ data: [] })),
  ]);
  const profId = currentProfessor?.id_prof || fallbackProfId;
  const professor = profId
    ? await api.getProfesseur(profId).catch(() => currentProfessor)
    : currentProfessor;
  const years = toArray(yearsResponse);
  const yearId = preferredYearId || detectAcademicYear(years) || years[0]?.id_annee;
  const academicYear = years.find((year: any) => year.id_annee === yearId) || years[0] || null;
  const affectations = profId && academicYear?.id_annee
    ? toArray(await api.getAffectationsByProfAndAnnee(profId, academicYear.id_annee))
    : [];

  const professorFilieres = professor?.filieres || [];
  return {
    professor,
    academicYear,
    academicYears: years,
    affectations: affectations.map((affectation: any) => ({
      ...affectation,
      prof_filieres: professorFilieres,
    })),
  };
};

export const uniqueBy = (items: any[], keyOf: (item: any) => string) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyOf(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const getFiliereFromAffectation = (affectation: any) => affectation.filiere || affectation.seances?.[0]?.edt?.filiere || null;
export const getFiliereType = (filiere: any) => String(
  filiere?.type_formation ||
  filiere?.formation_type ||
  filiere?.type_filiere ||
  filiere?.cycle ||
  filiere?.type ||
  '',
).toUpperCase();

export const formatFormationType = (type?: string) => {
  const value = String(type || '').toUpperCase();
  if (!value) return '-';
  if (value.includes('PREPA') || value.includes('PREPARATOIRE')) return 'Cycle Preparatoire';
  if (value.includes('INGEN')) return 'Cycle Ingenieur';
  if (value.includes('LICENCE')) return 'Licence';
  if (value.includes('MASTER')) return 'Master';
  return value.replaceAll('_', ' ');
};

export const getFilieresFromAffectation = (affectation: any) => {
  const assignedFiliere = getFiliereFromAffectation(affectation);
  if (assignedFiliere) return [assignedFiliere];

  const filieres = [
    ...(affectation.element?.poids_filieres || []).map((item: any) => item.filiere),
    ...(affectation.element?.module?.plans || []).map((item: any) => item.filiere),
    ...(affectation.prof_filieres || []).map((item: any) => item.filiere || item),
  ].filter(Boolean);

  return uniqueBy(filieres, (filiere) => String(filiere.id_filiere));
};
export const getNiveauFromAffectation = (affectation: any) => affectation.niveau || affectation.seances?.[0]?.edt?.niveau || null;
export const getGroupFromAffectation = (affectation: any) => affectation.groupe || null;
export const getSectionFromAffectation = (affectation: any) => affectation.section || null;

const normalizeSemestre = (value: any) => String(value || '').trim().toUpperCase();

const getScopedPlansFromAffectation = (affectation: any) => {
  const plans = affectation.element?.module?.plans || [];
  const assignedFiliere = getFiliereFromAffectation(affectation);
  const assignedNiveau = getNiveauFromAffectation(affectation);

  return plans.filter((plan: any) => {
    const planFiliereId = Number(plan.filiere_id || plan.filiere?.id_filiere || 0);
    const planNiveauId = Number(plan.niveau_id || plan.niveau?.id_niveau || 0);
    return (
      (!assignedFiliere?.id_filiere || planFiliereId === Number(assignedFiliere.id_filiere)) &&
      (!assignedNiveau?.id_niveau || !planNiveauId || planNiveauId === Number(assignedNiveau.id_niveau))
    );
  });
};

export const getSemestresFromAffectation = (affectation: any) => {
  return uniqueBy(
    getScopedPlansFromAffectation(affectation)
      .map((plan: any) => normalizeSemestre(plan.semestre))
      .filter(Boolean)
      .map((semestre: string) => ({ semestre })),
    (item) => item.semestre,
  ).map((item) => item.semestre);
};

export const buildTeacherOptions = (affectations: any[]) => {
  const filieres = uniqueBy(
    affectations.flatMap(getFilieresFromAffectation).filter(Boolean),
    (filiere) => String(filiere.id_filiere),
  );
  const formationTypes = uniqueBy(
    filieres
      .map((filiere: any) => getFiliereType(filiere))
      .filter(Boolean)
      .map((type) => ({ type, label: formatFormationType(type) })),
    (item) => item.type,
  );
  const groupes = uniqueBy(
    affectations.map(getGroupFromAffectation).filter(Boolean),
    (groupe) => String(groupe.id_groupe),
  );
  const niveaux = uniqueBy(
    affectations.map(getNiveauFromAffectation).filter(Boolean),
    (niveau) => String(niveau.id_niveau),
  );
  const modules = uniqueBy(
    affectations.map((affectation) => affectation.element?.module).filter(Boolean),
    (module) => String(module.id_module),
  );
  const elements = uniqueBy(
    affectations.map((affectation) => affectation.element).filter(Boolean),
    (element) => String(element.id_element),
  );
  const semestres = uniqueBy(
    affectations
      .flatMap(getSemestresFromAffectation)
      .filter(Boolean)
      .map((semestre) => ({ semestre })),
    (item) => item.semestre,
  ).map((item) => item.semestre);

  return { formationTypes, filieres, niveaux, groupes, modules, elements, semestres };
};

export const filterAffectations = (affectations: any[], selection: Partial<TeacherSelection>) => {
  return affectations.filter((affectation) => {
    const filieres = getFilieresFromAffectation(affectation);
    const module = affectation.element?.module;
    const element = affectation.element;
    const groupe = affectation.groupe;
    const niveau = getNiveauFromAffectation(affectation);
    const semestres = getSemestresFromAffectation(affectation);
    return (
      (!selection.formationType || filieres.some((filiere: any) => getFiliereType(filiere) === selection.formationType)) &&
      (!selection.filiereId || filieres.some((filiere: any) => String(filiere?.id_filiere) === selection.filiereId)) &&
      (!selection.niveauId || !niveau?.id_niveau || String(niveau.id_niveau) === selection.niveauId) &&
      (!selection.semestre || semestres.includes(normalizeSemestre(selection.semestre))) &&
      (!selection.groupeId || !groupe?.id_groupe || String(groupe.id_groupe) === selection.groupeId) &&
      (!selection.moduleId || String(module?.id_module) === selection.moduleId) &&
      (!selection.elementId || String(element?.id_element) === selection.elementId)
    );
  });
};

export const getCurrentInscription = (student: any) => student.inscriptions?.[0] || {};

export const filterStudents = (students: any[], selection: Partial<TeacherSelection>) => {
  return students.filter((student) => {
    const inscription = getCurrentInscription(student);
    const filiere = inscription.filiere || {};
    const learningGroupIds = new Set([
      inscription.groupe_id || inscription.groupe?.id_groupe,
      ...(inscription.groupes || []).map((membership: any) => membership.groupe_id || membership.groupe?.id_groupe),
    ].filter(Boolean).map(String));
    return (
      (!selection.formationType || getFiliereType(filiere) === selection.formationType) &&
      (!selection.filiereId || String(inscription.filiere_id || inscription.filiere?.id_filiere) === selection.filiereId) &&
      (!selection.niveauId || String(inscription.niveau_id || inscription.niveau?.id_niveau) === selection.niveauId) &&
      (!selection.groupeId || learningGroupIds.has(String(selection.groupeId)))
    );
  });
};

export const studentIdOf = (student: any) => student.id_etudiant || student.id;
export const studentNameOf = (student: any) => {
  const person = student.personne || {};
  return `${person.prenom || student.prenom || ''} ${person.nom || student.nom || ''}`.trim() || 'Etudiant';
};

export const loadLocalList = <T,>(key: string): T[] => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
};

export const saveLocalList = <T,>(key: string, items: T[]) => {
  localStorage.setItem(key, JSON.stringify(items));
};

export const upsertLocalItem = <T extends { id: string }>(key: string, item: T) => {
  const current = loadLocalList<T>(key);
  const next = [item, ...current.filter((entry) => entry.id !== item.id)];
  saveLocalList(key, next);
  return next;
};
