import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Loader2, Save, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';

const defaultWeights = {
  controleContinu: 20,
  travauxPratiques: 20,
  activiteParascolaire: 10,
  examenFinal: 50,
};

const weightLabels: Record<string, string> = {
  controleContinu: 'Controle continu',
  travauxPratiques: 'TP',
  activiteParascolaire: 'Activite parascolaire',
  examenFinal: 'Examen final',
};

const controlColumns = [
  { key: 'CC1', label: 'CC1' },
  { key: 'CC2', label: 'CC2' },
  { key: 'CC3', label: 'CC3' },
  { key: 'CC4', label: 'CC4' },
  { key: 'TP1', label: 'TP1' },
  { key: 'TP2', label: 'TP2' },
  { key: 'TP3', label: 'TP3' },
  { key: 'TP4', label: 'TP4' },
  { key: 'AP1', label: 'AP1' },
  { key: 'AP2', label: 'AP2' },
  { key: 'AP3', label: 'AP3' },
  { key: 'EXAMEN', label: 'Examen' },
  { key: 'RATTRAPAGE', label: 'Rattrapage' },
];

const primaryControlColumns = controlColumns.filter((column) => column.key === 'EXAMEN');
const secondaryControlColumns = controlColumns.filter((column) => column.key !== 'EXAMEN');

const cycleLabels: Record<string, string> = {
  PREPA: 'Classes préparatoires',
  LICENCE: 'Licence',
  MASTER: 'Master',
  CYCLE_INGENIEUR: 'Cycle ingénieur',
};

const cycleOrder = ['PREPA', 'LICENCE', 'MASTER', 'CYCLE_INGENIEUR'];

type NoteRow = {
  key: string;
  studentId: number | string;
  elementId: number | string;
  profId: number | null;
  studentName: string;
  studentCode: string;
  professorName: string;
  moduleName: string;
  elementName: string;
  notesByControl: Record<string, any>;
  isVirtual?: boolean;
};

type ElementDispense = {
  id_dispense?: number;
  etudiant_id: number;
  element_id: number;
  annee_id: number;
  filiere_id: number;
  active: boolean;
  motif?: string | null;
};

const toArray = (value: any) => Array.isArray(value) ? value : (value?.data || []);

const uniqueByNumberId = <T,>(items: T[], idOf: (item: T) => number | undefined) => {
  const seen = new Set<number>();
  return items.filter((item) => {
    const id = idOf(item);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

const elementFromNote = (note: any) => note?.controle?.element || null;
const moduleFromNote = (note: any) => elementFromNote(note)?.module || null;
const dispenseKey = (studentId: number | string, elementId: number | string) => `${studentId}-${elementId}`;
const isElementDispensed = (dispenses: Record<string, ElementDispense>, studentId: number | string, elementId: number | string) =>
  Boolean(dispenses[dispenseKey(studentId, elementId)]?.active);

const getFiliereCycle = (filiere: any) => String(filiere?.type || filiere?.formation_type || '').toUpperCase();

const validationThresholdForFiliere = (filiere: any) =>
  getFiliereCycle(filiere) === 'CYCLE_INGENIEUR' ? 12 : 10;

const controlKeyOf = (note: any) => {
  const label = String(note?.controle?.libelle || '').trim().toUpperCase();
  const type = String(note?.controle?.type || '').trim().toUpperCase();
  const suffix = label.match(/(\d+)$/)?.[1] || '1';

  if (type === 'EXAMEN_RATTRAPAGE' || label.includes('RATTRAP')) return 'RATTRAPAGE';
  if (label.startsWith('TP') || type.includes('TP')) return `TP${suffix}`;
  if (label.startsWith('AP') || type.includes('PARASCOLAIRE')) return `AP${suffix}`;
  if (label.startsWith('EXAM') || type === 'EXAMEN_NORMAL') return 'EXAMEN';
  if (label.startsWith('CC') || type.includes('CONTROLE')) return `CC${suffix}`;
  return label || type || `NOTE-${note?.id_note || ''}`;
};

const isEntered = (value: unknown) => value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value));

const groupNotesByStudent = (notes: any[]): NoteRow[] => {
  const rows = new Map<string, NoteRow>();

  for (const note of notes) {
    const studentId = note?.etudiant_id || note?.etudiant?.id_etudiant || 'student';
    const profId = note?.prof_id || note?.prof?.id_prof || 'prof';
    const elementId = note?.controle?.element_id || note?.controle?.element?.id_element || 'element';
    const key = `${studentId}-${profId}-${elementId}`;
    const row: NoteRow = rows.get(key) || {
      key,
      studentId,
      elementId,
      profId: note?.prof_id || note?.prof?.id_prof || null,
      studentName: `${note?.etudiant?.personne?.prenom || ''} ${note?.etudiant?.personne?.nom || ''}`.trim() || '-',
      studentCode: note?.etudiant?.code_apogee || '-',
      professorName: `${note?.prof?.personne?.prenom || ''} ${note?.prof?.personne?.nom || ''}`.trim() || '-',
      moduleName: note?.controle?.element?.module?.nom || '-',
      elementName: note?.controle?.element?.nom || '-',
      notesByControl: {},
    };

    row.notesByControl[controlKeyOf(note)] = note;
    rows.set(key, row);
  }

  return Array.from(rows.values());
};

const controlGroupForKey = (controlKey: string) => {
  if (controlKey.startsWith('TP')) return 'travauxPratiques';
  if (controlKey.startsWith('AP')) return 'activiteParascolaire';
  if (controlKey === 'EXAMEN') return 'examenFinal';
  if (controlKey.startsWith('CC')) return 'controleContinu';
  return '';
};

const noteValueForControl = (row: NoteRow, controlKey: string, draftNotes: Record<number, string>) => {
  const note = row.notesByControl[controlKey];
  if (!note) return '';
  return draftNotes[note.id_note] ?? note.valeur ?? '';
};

const rowAverageFromControlCoefficients = (row: NoteRow, draftNotes: Record<number, string>) => {
  const requiredGroups = new Set(['controleContinu', 'travauxPratiques', 'examenFinal']);
  const groups = new Map<string, { weight: number; values: number[] }>();

  for (const [controlKey, note] of Object.entries(row.notesByControl)) {
    if (!note || controlKey === 'RATTRAPAGE') continue;
    const groupKey = controlGroupForKey(controlKey);
    if (!groupKey) continue;

    const current = groups.get(groupKey) || { weight: 0, values: [] };
    current.weight += Math.max(0, Number(note?.controle?.coefficient) || 0);

    const rawValue = noteValueForControl(row, controlKey, draftNotes);
    if (isEntered(rawValue)) current.values.push(Number(rawValue));
    groups.set(groupKey, current);
  }

  for (const groupKey of requiredGroups) {
    const group = groups.get(groupKey);
    if (group && group.weight > 0 && !group.values.length) return null;
  }

  let weightedSum = 0;
  let totalWeight = 0;
  for (const [groupKey, group] of groups.entries()) {
    if (!group.values.length) continue;
    if (groupKey === 'activiteParascolaire' && group.weight <= 0) continue;
    const average = group.values.reduce((sum, value) => sum + value, 0) / group.values.length;
    weightedSum += average * group.weight;
    totalWeight += group.weight;
  }

  return totalWeight > 0 ? weightedSum / totalWeight : null;
};

const rowRetakeValue = (row: NoteRow, draftNotes: Record<number, string>) => {
  const note = row.notesByControl.RATTRAPAGE;
  if (!note) return null;
  const value = noteValueForControl(row, 'RATTRAPAGE', draftNotes);
  return isEntered(value) ? Number(value) : null;
};

const rowRetakeAverageFromControlCoefficients = (row: NoteRow, draftNotes: Record<number, string>) => {
  const retake = rowRetakeValue(row, draftNotes);
  if (retake === null) return null;

  const groups = new Map<string, { weight: number; values: number[] }>();
  for (const [controlKey, note] of Object.entries(row.notesByControl)) {
    if (!note || controlKey === 'RATTRAPAGE') continue;
    const groupKey = controlGroupForKey(controlKey);
    if (!groupKey) continue;

    const current = groups.get(groupKey) || { weight: 0, values: [] };
    current.weight += Math.max(0, Number(note?.controle?.coefficient) || 0);

    const rawValue = noteValueForControl(row, controlKey, draftNotes);
    if (isEntered(rawValue)) current.values.push(Number(rawValue));
    groups.set(groupKey, current);
  }

  const tpGroup = groups.get('travauxPratiques');
  if (!tpGroup?.values.length) return null;
  const tpAverage = tpGroup.values.reduce((sum, value) => sum + value, 0) / tpGroup.values.length;
  const totalWeight = Array.from(groups.values()).reduce((sum, group) => group.values.length ? sum + group.weight : sum, 0);
  const tpWeight = Math.max(0, Number(tpGroup.weight) || 0);
  if (!totalWeight || tpWeight >= totalWeight) return retake;

  return ((tpAverage * tpWeight) + (retake * (totalWeight - tpWeight))) / totalWeight;
};

const rowOfficialAverageFromControlCoefficients = (row: NoteRow, draftNotes: Record<number, string>, threshold: number) => {
  const initialAverage = rowAverageFromControlCoefficients(row, draftNotes);
  const retakeAverage = rowRetakeAverageFromControlCoefficients(row, draftNotes);
  if (initialAverage === null) return { initialAverage, retakeAverage, officialAverage: null, hasRetake: retakeAverage !== null };
  if (retakeAverage === null) return { initialAverage, retakeAverage, officialAverage: initialAverage, hasRetake: false };
  if (initialAverage >= threshold) return { initialAverage, retakeAverage, officialAverage: initialAverage, hasRetake: true };
  return {
    initialAverage,
    retakeAverage,
    officialAverage: retakeAverage,
    hasRetake: true,
  };
};

const elementWeightForFiliere = (element: any, filiereId: string) => {
  const weights = element?.poids_filieres || [];
  const scoped = weights.find((item: any) => String(item?.filiere_id) === String(filiereId));
  const value = Number(scoped?.poids);
  return Number.isFinite(value) && value > 0 ? value : 0;
};

const moduleAverageForRow = (
  row: NoteRow,
  moduleRows: NoteRow[],
  moduleElements: any[],
  filiereId: string,
  draftNotes: Record<number, string>,
  dispenses: Record<string, ElementDispense>,
  threshold: number,
) => {
  const rowsByElement = new Map<string, NoteRow>();
  moduleRows
    .filter((item) => String(item.studentId) === String(row.studentId))
    .forEach((item) => {
      const key = String(item.elementId);
      if (!rowsByElement.has(key)) rowsByElement.set(key, item);
    });

  const expectedElements = moduleElements.length
    ? moduleElements
    : uniqueByNumberId(
        moduleRows.map((item) => ({ id_element: item.elementId })).filter(Boolean),
        (item: any) => Number(item?.id_element),
      );

  if (!expectedElements.length) return null;

  const elementAverages: { average: number; weight: number; hasRetake: boolean }[] = [];
  for (const element of expectedElements) {
    const elementId = element?.id_element || element?.element_id;
    if (isElementDispensed(dispenses, row.studentId, elementId)) continue;
    const elementRow = rowsByElement.get(String(elementId));
    if (!elementRow) return null;
    const summary = rowOfficialAverageFromControlCoefficients(elementRow, draftNotes, threshold);
    if (summary.officialAverage === null) return null;
    elementAverages.push({
      average: summary.officialAverage,
      weight: elementWeightForFiliere(element, filiereId),
      hasRetake: summary.hasRetake,
    });
  }

  if (!elementAverages.length) return null;

  const totalWeight = elementAverages.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight > 0) {
    const average = elementAverages.reduce((sum, item) => sum + item.average * item.weight, 0) / totalWeight;
    return elementAverages.some((item) => item.hasRetake) ? Math.min(average, threshold) : average;
  }

  const average = elementAverages.reduce((sum, item) => sum + item.average, 0) / elementAverages.length;
  return elementAverages.some((item) => item.hasRetake) ? Math.min(average, threshold) : average;
};

const NotesManage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [savingWeights, setSavingWeights] = useState(false);
  const [savingRowKey, setSavingRowKey] = useState<string | null>(null);
  const [annees, setAnnees] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [elements, setElements] = useState<any[]>([]);
  const [planModules, setPlanModules] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [scopeNotes, setScopeNotes] = useState<any[]>([]);
  const [allowedModuleIds, setAllowedModuleIds] = useState<number[]>([]);
  const [allowedElementIds, setAllowedElementIds] = useState<number[]>([]);
  const [loadingFilterOptions, setLoadingFilterOptions] = useState(false);
  const [weights, setWeights] = useState<Record<string, number>>(defaultWeights);
  const [filters, setFilters] = useState({ anneeId: '', cycle: '', filiereId: '', semestre: '', moduleId: '', elementId: '' });
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});
  const [elementDispenses, setElementDispenses] = useState<Record<string, ElementDispense>>({});
  const [savingDispenseKey, setSavingDispenseKey] = useState<string | null>(null);
  const [publicationStatus, setPublicationStatus] = useState<{ approved: boolean; approvedAt?: string | null }>({ approved: false });
  const [approvingPublication, setApprovingPublication] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [anneesRes, filieresRes, modulesRes, elementsRes] = await Promise.all([
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
          api.getFilieres({ ...(user?.ecole_id ? { ecoleId: user.ecole_id } : {}) }).catch(() => ({ data: [] })),
          api.getModules({ ...(user?.ecole_id ? { ecoleId: user.ecole_id } : {}) }).catch(() => ({ data: [] })),
          api.getElements({ ...(user?.ecole_id ? { ecoleId: user.ecole_id } : {}) }).catch(() => ({ data: [] })),
        ]);
        const years = toArray(anneesRes);
        const activeYearId = detectAcademicYear(years) || years[0]?.id_annee;
        const loadedFilieres = toArray(filieresRes);
        setAnnees(years);
        setFilieres(loadedFilieres);
        setModules(toArray(modulesRes));
        setElements(toArray(elementsRes));
        setFilters({
          anneeId: activeYearId ? String(activeYearId) : '',
          cycle: '',
          filiereId: '',
          semestre: '',
          moduleId: '',
          elementId: '',
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.ecole_id]);

  useEffect(() => {
    const loadFilterOptions = async () => {
      if (!filters.anneeId || !filters.filiereId) {
        setAllowedModuleIds([]);
        setAllowedElementIds([]);
        setPlanModules([]);
        setScopeNotes([]);
        setNotes([]);
        setFilters((current) => ({ ...current, moduleId: '', elementId: '' }));
        return;
      }

      setLoadingFilterOptions(true);
      try {
        const [plansRes, notesRes, elementFilieresRes] = await Promise.all([
          api.getPlanEtudes(Number(filters.filiereId), Number(filters.anneeId)).catch(() => []),
          api.getNotes(undefined, {
            anneeId: Number(filters.anneeId),
            filiereId: Number(filters.filiereId),
            ...(filters.semestre ? { semestre: filters.semestre } : {}),
            limit: 5000,
          }).catch(() => ({ data: [] })),
          api.getElementFilieres(Number(filters.filiereId)).catch(() => []),
        ]);

        const plans = toArray(plansRes);
        const scopedNotes = toArray(notesRes);
        const elementMappings = toArray(elementFilieresRes);
        const mappedElements = elementMappings
          .map((mapping: any) => {
            const element = mapping?.element;
            if (!element) return null;
            return {
              ...element,
              module_id: element.module_id,
              poids_filieres: [
                ...(Array.isArray(element.poids_filieres) ? element.poids_filieres : []),
                { filiere_id: Number(filters.filiereId), poids: mapping.poids },
              ],
            };
          })
          .filter(Boolean);
        const mappedElementIdsByModule = new Map<number, Set<number>>();
        mappedElements.forEach((element: any) => {
          const moduleId = Number(element?.module_id);
          const elementId = Number(element?.id_element);
          if (!moduleId || !elementId) return;
          const current = mappedElementIdsByModule.get(moduleId) || new Set<number>();
          current.add(elementId);
          mappedElementIdsByModule.set(moduleId, current);
        });
        const scopedPlans = plans.filter((plan: any) =>
          !filters.semestre || String(plan.semestre || '').toUpperCase() === filters.semestre
        );
        const planModuleOptions = uniqueByNumberId(
          scopedPlans
            .map((plan: any) => plan?.module || (plan?.module_id ? { id_module: plan.module_id, nom: `Module ${plan.module_id}` } : null))
            .filter(Boolean),
          (module: any) => Number(module?.id_module),
        );
        const planElementOptions = scopedPlans.flatMap((plan: any) => {
          const moduleId = Number(plan?.module_id || plan?.module?.id_module);
          const mappedIds = mappedElementIdsByModule.get(moduleId);
          if (mappedIds?.size) {
            return mappedElements.filter((element: any) => Number(element?.module_id) === moduleId);
          }
          return toArray(plan?.module?.elements).map((element: any) => ({
            ...element,
            module_id: element?.module_id || moduleId,
            module: element?.module || plan?.module,
          }));
        });
        const noteElementsForScope = uniqueByNumberId(
          scopedNotes.map(elementFromNote).filter(Boolean),
          (element: any) => Number(element?.id_element),
        );
        const elementsForScope = uniqueByNumberId(
          [...elements, ...planElementOptions, ...mappedElements, ...noteElementsForScope],
          (element: any) => Number(element?.id_element),
        );
        const noteModuleIds = new Set<number>();
        const noteElementIds = new Set<number>();

        for (const note of scopedNotes) {
          const element = note?.controle?.element;
          const moduleId = element?.module?.id_module || element?.module_id;
          const elementId = element?.id_element || note?.controle?.element_id;
          if (moduleId) noteModuleIds.add(Number(moduleId));
          if (elementId) noteElementIds.add(Number(elementId));
        }

        const scopedPlanModuleIds = scopedPlans
          .map((plan: any) => Number(plan.module_id || plan.module?.id_module))
          .filter(Boolean);
        const plannedElementIds = scopedPlanModuleIds.length
          ? planElementOptions.map((element: any) => Number(element.id_element)).filter(Boolean)
          : [];
        const notesInsidePlanElementIds = Array.from(noteElementIds).filter((elementId) => plannedElementIds.includes(elementId));
        const notesInsidePlanModuleIds = Array.from(noteModuleIds).filter((moduleId) => scopedPlanModuleIds.includes(moduleId));
        const nextElementIds = Array.from(new Set([...plannedElementIds, ...notesInsidePlanElementIds]));
        const nextModuleIds = Array.from(new Set([
          ...scopedPlanModuleIds,
          ...notesInsidePlanModuleIds,
          ...elementsForScope
            .filter((element) => nextElementIds.includes(Number(element.id_element)))
            .map((element) => Number(element.module_id))
            .filter(Boolean),
        ]));

        setPlanModules(planModuleOptions);
        setAllowedModuleIds(nextModuleIds);
        setAllowedElementIds(nextElementIds);
        setScopeNotes(scopedNotes.filter((note: any) => {
          const element = note?.controle?.element;
          const moduleId = Number(element?.module?.id_module || element?.module_id);
          const elementId = Number(element?.id_element || note?.controle?.element_id);
          return nextModuleIds.includes(moduleId) && nextElementIds.includes(elementId);
        }));

        setFilters((current) => {
          if (current.anneeId !== filters.anneeId || current.filiereId !== filters.filiereId) return current;

          const currentModuleAllowed = nextModuleIds.includes(Number(current.moduleId));
          const nextModuleId = currentModuleAllowed ? current.moduleId : (nextModuleIds[0] ? String(nextModuleIds[0]) : '');
          const elementOptionsForModule = elementsForScope.filter((element) =>
            (!nextModuleId || String(element.module_id) === nextModuleId)
            && (!nextElementIds.length || nextElementIds.includes(Number(element.id_element)))
          );
          const currentElementAllowed = elementOptionsForModule.some((element) => String(element.id_element) === current.elementId);
          const nextElementId = currentElementAllowed
            ? current.elementId
            : (elementOptionsForModule[0]?.id_element ? String(elementOptionsForModule[0].id_element) : '');

          return {
            ...current,
            moduleId: nextModuleId,
            elementId: nextElementId,
          };
        });
      } finally {
        setLoadingFilterOptions(false);
      }
    };

    loadFilterOptions().catch((error) => console.error('Failed to load DP note filter options:', error));
  }, [filters.anneeId, filters.filiereId, filters.semestre, elements]);

  const cycleOptions = useMemo(() => {
    const available = new Set(filieres.map(getFiliereCycle).filter(Boolean));
    return cycleOrder.filter((cycle) => available.has(cycle));
  }, [filieres]);

  const filiereOptions = useMemo(
    () => filieres.filter((filiere) => !filters.cycle || getFiliereCycle(filiere) === filters.cycle),
    [filieres, filters.cycle],
  );

  useEffect(() => {
    if (!filters.filiereId) return;
    const selectedFiliere = filieres.find((filiere) => String(filiere.id_filiere) === filters.filiereId);
    if (filters.cycle && selectedFiliere && getFiliereCycle(selectedFiliere) !== filters.cycle) {
      setFilters((current) => ({ ...current, filiereId: '', moduleId: '', elementId: '' }));
    }
  }, [filieres, filters.cycle, filters.filiereId]);

  const noteModuleOptions = useMemo(
    () => uniqueByNumberId(scopeNotes.map(moduleFromNote).filter(Boolean), (module: any) => Number(module?.id_module)),
    [scopeNotes],
  );

  const combinedModules = useMemo(
    () => uniqueByNumberId([...modules, ...planModules, ...noteModuleOptions], (module: any) => Number(module?.id_module)),
    [modules, planModules, noteModuleOptions],
  );

  const noteElementOptions = useMemo(
    () => uniqueByNumberId(scopeNotes.map(elementFromNote).filter(Boolean), (element: any) => Number(element?.id_element)),
    [scopeNotes],
  );

  const combinedElements = useMemo(
    () => uniqueByNumberId([...elements, ...noteElementOptions], (element: any) => Number(element?.id_element)),
    [elements, noteElementOptions],
  );

  const moduleOptions = useMemo(() => {
    if (!allowedModuleIds.length) return [];
    return combinedModules.filter((module) => allowedModuleIds.includes(Number(module.id_module)));
  }, [combinedModules, allowedModuleIds]);

  const elementOptions = useMemo(
    () => combinedElements.filter((element) =>
      (!filters.moduleId || String(element.module_id) === filters.moduleId)
      && (!allowedElementIds.length || allowedElementIds.includes(Number(element.id_element)))
    ),
    [combinedElements, filters.moduleId, allowedElementIds],
  );

  const loadNotes = async () => {
    if (!filters.anneeId || !filters.filiereId || !filters.moduleId || !filters.elementId) {
      setNotes([]);
      setDraftNotes({});
      setWeights(defaultWeights);
      setElementDispenses({});
      setPublicationStatus({ approved: false });
      return;
    }
    setLoading(true);
    try {
      const [notesRes, weightsRes, dispensesRes, publicationRes] = await Promise.all([
        api.getNotes(undefined, {
          anneeId: Number(filters.anneeId),
          ...(filters.filiereId ? { filiereId: Number(filters.filiereId) } : {}),
          ...(filters.semestre ? { semestre: filters.semestre } : {}),
          elementId: Number(filters.elementId),
          limit: 500,
        }),
        filters.filiereId
          ? api.getGradeWeights({
              anneeId: Number(filters.anneeId),
              filiereId: Number(filters.filiereId),
              elementId: Number(filters.elementId),
            }).catch(() => null)
          : Promise.resolve(null),
        api.getElementDispenses({
          anneeId: Number(filters.anneeId),
          filiereId: Number(filters.filiereId),
          moduleId: Number(filters.moduleId),
        }).catch(() => ({ data: [] })),
        api.getGradePublication({
          anneeId: Number(filters.anneeId),
          filiereId: Number(filters.filiereId),
          semestre: filters.semestre,
          elementId: Number(filters.elementId),
        }).catch(() => ({ approved: false })),
      ]);
      const selectedElementId = Number(filters.elementId);
      const rows = toArray(notesRes).filter((note: any) =>
        Number(note?.controle?.element_id || note?.controle?.element?.id_element) === selectedElementId
      );
      setNotes(rows);
      setDraftNotes(Object.fromEntries(rows.map((note: any) => [note.id_note, note.valeur ?? ''])));
      if (weightsRes?.weights) setWeights({ ...defaultWeights, ...weightsRes.weights });
      setPublicationStatus({ approved: publicationRes?.approved === true, approvedAt: publicationRes?.approvedAt || null });
      setElementDispenses(Object.fromEntries(
        toArray(dispensesRes).map((dispense: ElementDispense) => [dispenseKey(dispense.etudiant_id, dispense.element_id), dispense]),
      ));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!loading && filters.anneeId && filters.filiereId && filters.moduleId && filters.elementId) {
      loadNotes().catch((error) => console.error('Failed to load DP notes:', error));
    } else if (!loading) {
      setNotes([]);
      setDraftNotes({});
      setWeights(defaultWeights);
      setElementDispenses({});
      setPublicationStatus({ approved: false });
    }
  }, [filters.anneeId, filters.filiereId, filters.semestre, filters.moduleId, filters.elementId]);

  const saveWeights = async () => {
    if (!filters.anneeId || !filters.filiereId || !filters.semestre || !filters.elementId) {
      alert('Choisissez une annee, une filiere, un semestre et un element.');
      return;
    }
    setSavingWeights(true);
    try {
      await api.saveGradeWeights({
        annee_id: Number(filters.anneeId),
        filiere_id: Number(filters.filiereId),
        semestre: filters.semestre || undefined,
        element_id: Number(filters.elementId),
        prof_id: null,
        weights,
      });
      alert('Ponderation par defaut enregistree pour les professeurs.');
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la sauvegarde de la ponderation.');
    } finally {
      setSavingWeights(false);
    }
  };

  const validateNoteValue = (noteId: number) => {
    const rawValue = draftNotes[noteId];
    const value = rawValue === '' ? null : Number(rawValue);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 20)) {
      return { valid: false, value: null };
    }
    return { valid: true, value };
  };

  const saveNoteRow = async (row: NoteRow) => {
    if (row.isVirtual || isElementDispensed(elementDispenses, row.studentId, row.elementId)) return;
    const rowNotes = Object.values(row.notesByControl).filter(Boolean);
    for (const note of rowNotes) {
      if (!validateNoteValue(note.id_note).valid) {
        alert('La note doit etre comprise entre 0 et 20.');
        return;
      }
    }

    setSavingRowKey(row.key);
    try {
      await Promise.all(rowNotes.map((note) => {
        const { value } = validateNoteValue(note.id_note);
        return api.updateNote(note.id_note, { valeur: value as any });
      }));
      await loadNotes();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la modification des notes.');
    } finally {
      setSavingRowKey(null);
    }
  };

  const approvePublication = async () => {
    if (!filters.anneeId || !filters.filiereId || !filters.semestre || !filters.elementId || !notes.length) {
      alert('Choisissez un élément contenant des notes avant la publication.');
      return;
    }
    if (!window.confirm('Publier les notes de cet élément aux étudiants ? Une nouvelle correction retirera cette publication.')) return;

    setApprovingPublication(true);
    try {
      await api.approveGradebook({
        annee_id: Number(filters.anneeId),
        filiere_id: Number(filters.filiereId),
        semestre: filters.semestre,
        element_id: Number(filters.elementId),
      });
      await loadNotes();
      alert('Notes approuvées et publiées aux étudiants.');
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la publication des notes.');
    } finally {
      setApprovingPublication(false);
    }
  };

  const toggleElementDispense = async (row: NoteRow, active: boolean) => {
    if (!filters.anneeId || !filters.filiereId || !row.studentId || !row.elementId) {
      alert('Choisissez une annee, une filiere et un element.');
      return;
    }

    const confirmation = active
      ? `Confirmer la dispense de ${row.studentName} pour l'element ${row.elementName} ?`
      : `Reintegrer ${row.studentName} dans le calcul de l'element ${row.elementName} ?`;
    if (!window.confirm(confirmation)) return;

    const key = dispenseKey(row.studentId, row.elementId);
    setSavingDispenseKey(key);
    try {
      await api.saveElementDispense({
        annee_id: Number(filters.anneeId),
        filiere_id: Number(filters.filiereId),
        element_id: Number(row.elementId),
        etudiant_id: Number(row.studentId),
        active,
        motif: active ? 'Dispense accordee par le directeur pedagogique' : '',
      });
      await loadNotes();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la sauvegarde de la dispense.');
    } finally {
      setSavingDispenseKey(null);
    }
  };

  const totalWeight = Object.values(weights).reduce((sum, value) => sum + Number(value || 0), 0);
  const noteRows = useMemo(() => groupNotesByStudent(notes), [notes]);
  const moduleNoteRows = useMemo(
    () => groupNotesByStudent(scopeNotes.filter((note: any) =>
      String(note?.controle?.element?.module?.id_module || note?.controle?.element?.module_id) === String(filters.moduleId)
    )),
    [scopeNotes, filters.moduleId],
  );
  const moduleElementOptions = useMemo(
    () => combinedElements.filter((element) =>
      String(element.module_id) === String(filters.moduleId)
      && (!allowedElementIds.length || allowedElementIds.includes(Number(element.id_element)))
    ),
    [combinedElements, filters.moduleId, allowedElementIds],
  );
  const selectedElement = useMemo(
    () => combinedElements.find((element) => String(element.id_element) === String(filters.elementId)),
    [combinedElements, filters.elementId],
  );
  const selectedFiliere = useMemo(
    () => filieres.find((filiere) => String(filiere.id_filiere) === String(filters.filiereId)),
    [filieres, filters.filiereId],
  );
  const validationThreshold = validationThresholdForFiliere(selectedFiliere);
  const selectedModule = useMemo(
    () => combinedModules.find((module) => String(module.id_module) === String(filters.moduleId)),
    [combinedModules, filters.moduleId],
  );
  const displayedRows = useMemo(() => {
    const rowsByStudent = new Map<string, NoteRow>();
    noteRows.forEach((row) => rowsByStudent.set(String(row.studentId), row));

    if (filters.elementId && selectedElement) {
      moduleNoteRows.forEach((moduleRow) => {
        const studentKey = String(moduleRow.studentId);
        if (rowsByStudent.has(studentKey)) return;
        rowsByStudent.set(studentKey, {
          key: `${studentKey}-virtual-${filters.elementId}`,
          studentId: moduleRow.studentId,
          elementId: Number(filters.elementId),
          profId: null,
          studentName: moduleRow.studentName,
          studentCode: moduleRow.studentCode,
          professorName: '-',
          moduleName: selectedElement?.module?.nom || selectedModule?.nom || moduleRow.moduleName || '-',
          elementName: selectedElement?.nom || '-',
          notesByControl: {},
          isVirtual: true,
        });
      });
    }

    return Array.from(rowsByStudent.values()).sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [noteRows, moduleNoteRows, filters.elementId, selectedElement, selectedModule]);
  const hasRequiredFilters = Boolean(filters.anneeId && filters.filiereId && filters.semestre && filters.moduleId && filters.elementId);

  if (loading && annees.length === 0) {
    return <div className="flex items-center justify-center p-10 text-slate-400"><Loader2 className="animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notes & ponderation</h1>
        <p className="mt-1 text-sm text-slate-500">Consulter les notes saisies par les professeurs, les corriger si necessaire et definir la ponderation par defaut.</p>
      </div>

      <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
          <Search size={18} /> Filtres pedagogiques
          {loadingFilterOptions ? (
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-400">
              <Loader2 size={13} className="animate-spin" /> Chargement des modules...
            </span>
          ) : scopeNotes.length > 0 ? (
            <span className="ml-auto text-xs font-medium text-slate-400">
              {scopeNotes.length} note{scopeNotes.length > 1 ? 's' : ''} dans ce périmètre
            </span>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
          <Select label="Annee universitaire" value={filters.anneeId} onChange={(value) => setFilters({ ...filters, anneeId: value, moduleId: '', elementId: '' })}>
            {annees.map((annee) => <option key={annee.id_annee} value={annee.id_annee}>{annee.libelle}</option>)}
          </Select>
          <Select label="Cycle" value={filters.cycle} onChange={(value) => setFilters({ ...filters, cycle: value, filiereId: '', semestre: '', moduleId: '', elementId: '' })}>
            {cycleOptions.map((cycle) => <option key={cycle} value={cycle}>{cycleLabels[cycle] || cycle}</option>)}
          </Select>
          <Select label="Filiere" value={filters.filiereId} onChange={(value) => setFilters({ ...filters, filiereId: value, moduleId: '', elementId: '' })}>
            {filiereOptions.map((filiere) => <option key={filiere.id_filiere} value={filiere.id_filiere}>{filiere.nom}</option>)}
          </Select>
          <Select label="Semestre" value={filters.semestre} onChange={(value) => setFilters({ ...filters, semestre: value, moduleId: '', elementId: '' })}>
            {['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].map((semestre) => <option key={semestre} value={semestre}>{semestre}</option>)}
          </Select>
          <Select label="Module" value={filters.moduleId} onChange={(value) => {
            const firstElement = combinedElements.find((element) =>
              String(element.module_id) === value
              && (!allowedElementIds.length || allowedElementIds.includes(Number(element.id_element)))
            );
            setFilters({ ...filters, moduleId: value, elementId: firstElement?.id_element ? String(firstElement.id_element) : '' });
          }}>
            {moduleOptions.map((module) => <option key={module.id_module} value={module.id_module}>{module.nom}</option>)}
          </Select>
          <Select label="Element" value={filters.elementId} onChange={(value) => setFilters({ ...filters, elementId: value })}>
            {elementOptions.map((element) => <option key={element.id_element} value={element.id_element}>{element.nom}</option>)}
          </Select>
        </div>
        {!loadingFilterOptions && filters.anneeId && filters.filiereId && moduleOptions.length === 0 ? (
          <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Aucun module trouvé pour cette filière et cette année. Vérifiez le plan d'étude ou les notes déjà saisies.
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <SlidersHorizontal size={18} /> Ponderation definie par le DP
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${totalWeight === 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>Total {totalWeight}%</span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          {Object.entries(weightLabels).map(([key, label]) => (
            <label key={key} className="text-sm font-medium text-slate-700">
              {label}
              <div className="mt-1 flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weights[key] ?? 0}
                  onChange={(event) => setWeights({ ...weights, [key]: Math.max(0, Math.min(100, Number(event.target.value) || 0)) })}
                  className="w-full bg-transparent py-2 text-sm outline-none"
                />
                <span className="text-xs text-slate-400">%</span>
              </div>
            </label>
          ))}
        </div>
        <button onClick={saveWeights} disabled={savingWeights || totalWeight !== 100} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {savingWeights ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Enregistrer la ponderation
        </button>
      </section>

      <section className="rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900"><BookOpenCheck size={18} /> Notes saisies</h2>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${publicationStatus.approved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {publicationStatus.approved ? 'Publié aux étudiants' : 'Non publié'}
            </span>
            <button
              onClick={approvePublication}
              disabled={approvingPublication || !hasRequiredFilters || !notes.length}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {approvingPublication ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />} Approuver
            </button>
            <button onClick={loadNotes} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600">Actualiser</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[1440px] text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Etudiant</th>
                <th className="px-5 py-3">Element</th>
                <th className="px-5 py-3">Professeur</th>
                {primaryControlColumns.map((column) => (
                  <th key={column.key} className="px-3 py-3 text-center">{column.label}</th>
                ))}
                <th className="px-5 py-3 text-center">Avant ratt.</th>
                <th className="px-5 py-3 text-center">Apres ratt.</th>
                <th className="px-5 py-3 text-center">Note finale</th>
                <th className="px-5 py-3 text-center">Note module</th>
                {secondaryControlColumns.map((column) => (
                  <th key={column.key} className="px-3 py-3 text-center">{column.label}</th>
                ))}
                <th className="px-5 py-3 text-center">Dispense</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {!hasRequiredFilters ? (
                <tr><td colSpan={controlColumns.length + 9} className="px-5 py-10 text-center text-slate-400">Choisissez une filiere, un semestre, un module et un element pour afficher les notes.</td></tr>
              ) : displayedRows.length === 0 ? (
                <tr><td colSpan={controlColumns.length + 9} className="px-5 py-10 text-center text-slate-400">Aucune note saisie pour ce contexte.</td></tr>
              ) : displayedRows.map((row) => {
                const rowDispensed = isElementDispensed(elementDispenses, row.studentId, row.elementId);
                const elementSummary = rowDispensed
                  ? { initialAverage: null, retakeAverage: null, officialAverage: null, hasRetake: false }
                  : rowOfficialAverageFromControlCoefficients(row, draftNotes, validationThreshold);
                const moduleAverage = moduleAverageForRow(row, moduleNoteRows, moduleElementOptions, filters.filiereId, draftNotes, elementDispenses, validationThreshold);
                const rowDispenseKey = dispenseKey(row.studentId, row.elementId);
                return (
                  <tr key={row.key} className={rowDispensed ? 'bg-sky-50/60 hover:bg-sky-50' : 'hover:bg-slate-50'}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{row.studentName}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-700">{row.elementName}</p>
                      <p className="text-xs text-slate-400">{row.moduleName}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{row.professorName}</td>
                    {primaryControlColumns.map((column) => {
                      const note = row.notesByControl[column.key];
                      return (
                        <td key={column.key} className="px-3 py-3 text-center">
                          {rowDispensed ? (
                            <span className="text-xs font-semibold text-sky-600">Dispense</span>
                          ) : note ? (
                            <input
                              type="number"
                              min={0}
                              max={20}
                              step="0.01"
                              value={draftNotes[note.id_note] ?? ''}
                              onChange={(event) => setDraftNotes({ ...draftNotes, [note.id_note]: event.target.value })}
                              className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
                            />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-5 py-3 text-center">
                      {rowDispensed ? (
                        <span className="inline-flex min-w-20 justify-center rounded-full bg-sky-50 px-3 py-1 text-sm font-bold text-sky-700">Dispensé</span>
                      ) : elementSummary.initialAverage === null ? (
                        <span className="text-slate-300">-</span>
                      ) : (
                        <span className={`inline-flex min-w-20 justify-center rounded-full px-3 py-1 text-sm font-bold ${elementSummary.initialAverage >= validationThreshold ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {elementSummary.initialAverage.toFixed(2)} / 20
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {rowDispensed ? (
                        <span className="text-xs font-semibold text-sky-600">Dispense</span>
                      ) : elementSummary.retakeAverage === null ? (
                        <span className="text-slate-300">-</span>
                      ) : (
                        <span className={`inline-flex min-w-20 justify-center rounded-full px-3 py-1 text-sm font-bold ${elementSummary.retakeAverage >= validationThreshold ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {elementSummary.retakeAverage.toFixed(2)} / 20
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {rowDispensed ? (
                        <span className="text-xs font-semibold text-sky-600">Dispense</span>
                      ) : elementSummary.officialAverage === null ? (
                        <span className="text-slate-300">-</span>
                      ) : (
                        <span className={`inline-flex min-w-20 justify-center rounded-full px-3 py-1 text-sm font-bold ${elementSummary.officialAverage >= validationThreshold ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {elementSummary.officialAverage.toFixed(2)} / 20
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {moduleAverage === null ? (
                        <span className="text-slate-300">-</span>
                      ) : (
                        <span className={`inline-flex min-w-20 justify-center rounded-full px-3 py-1 text-sm font-bold ${moduleAverage >= validationThreshold ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {moduleAverage.toFixed(2)} / 20
                        </span>
                      )}
                    </td>
                    {secondaryControlColumns.map((column) => {
                      const note = row.notesByControl[column.key];
                      return (
                        <td key={column.key} className="px-3 py-3 text-center">
                          {rowDispensed ? (
                            <span className="text-xs font-semibold text-sky-600">Dispense</span>
                          ) : note ? (
                            <input
                              type="number"
                              min={0}
                              max={20}
                              step="0.01"
                              value={draftNotes[note.id_note] ?? ''}
                              onChange={(event) => setDraftNotes({ ...draftNotes, [note.id_note]: event.target.value })}
                              className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500"
                            />
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-5 py-3 text-center">
                      {rowDispensed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700">
                          <ShieldCheck size={13} /> Dispensé
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Non</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => toggleElementDispense(row, !rowDispensed)}
                          disabled={savingDispenseKey === rowDispenseKey}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${
                            rowDispensed
                              ? 'bg-white text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50'
                              : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                          }`}
                        >
                          {savingDispenseKey === rowDispenseKey ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                          {rowDispensed ? 'Reintegrer' : 'Dispenser'}
                        </button>
                        <button onClick={() => saveNoteRow(row)} disabled={rowDispensed || row.isVirtual || savingRowKey === row.key} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60">
                          {savingRowKey === row.key ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Enregistrer
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

const Select = ({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) => (
  <label className="text-sm font-medium text-slate-700">
    {label}
    <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
      <option value="">Choisir</option>
      {children}
    </select>
  </label>
);

export default NotesManage;
