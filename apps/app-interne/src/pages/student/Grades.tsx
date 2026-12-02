import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';
import styles from './Grades.module.css';

const semesterOptions = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];

const toArray = (value: any) => Array.isArray(value) ? value : (value?.data || []);

const getLevelOrder = (niveau: any) => {
  const source = `${niveau?.code || ''} ${niveau?.nom || ''}`.toLowerCase();
  const directMatch = source.match(/(?:an|annee|année|n|niveau)\s*([1-6])/i);
  if (directMatch) return Number(directMatch[1]);
  const codeMatch = source.match(/\b(?:l|m|ci|p)?\s*([1-6])\b/i);
  if (codeMatch) return Number(codeMatch[1]);
  if (source.includes('prem')) return 1;
  if (source.includes('deux')) return 2;
  if (source.includes('trois') || source.includes('3')) return 3;
  return Number.MAX_SAFE_INTEGER;
};

const semestersForLevel = (niveau: any) => {
  const order = getLevelOrder(niveau);
  if (!Number.isFinite(order) || order === Number.MAX_SAFE_INTEGER) return semesterOptions;
  return [`S${order * 2 - 1}`, `S${order * 2}`].filter((semestre) => semesterOptions.includes(semestre));
};

const getInscriptionYearId = (inscription: any) => inscription?.annee_id || inscription?.annee?.id_annee;
const getInscriptionFiliereId = (inscription: any) => inscription?.filiere_id || inscription?.filiere?.id_filiere;
const getInscriptionNiveauId = (inscription: any) => inscription?.niveau_id || inscription?.niveau?.id_niveau;
const getFiliereCycle = (filiere: any) => String(filiere?.type || filiere?.formation_type || '').toUpperCase();
const validationThresholdForFiliere = (filiere: any) =>
  getFiliereCycle(filiere) === 'CYCLE_INGENIEUR' ? 12 : 10;

const uniqueByValue = <T,>(items: T[], valueOf: (item: T) => string) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const value = valueOf(item);
    if (!value || seen.has(value)) return false;
    seen.add(value);
    return true;
  });
};

const Grades: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<any[]>([]);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [studentId, setStudentId] = useState<number | null>(null);
  const [student, setStudent] = useState<any | null>(null);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [selectedFiliereId, setSelectedFiliereId] = useState('');
  const [selectedNiveauId, setSelectedNiveauId] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [modules, setModules] = useState<any[]>([]);
  const [elementDispenses, setElementDispenses] = useState<any[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [student, yearsResponse, modulesResponse] = await Promise.all([
          api.getCurrentStudent(),
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
          api.getModules({ limit: 2000 }).catch(() => ({ data: [] })),
        ]);
        const years = Array.isArray(yearsResponse) ? yearsResponse : (yearsResponse.data || []);
        const loadedModules = Array.isArray(modulesResponse) ? modulesResponse : (modulesResponse.data || []);
        const yearId = detectAcademicYear(years);
        const id = student?.id_etudiant || student?.id || null;
        const inscriptions = toArray(student?.inscriptions);
        const selectedInscription = inscriptions.find((inscription: any) => String(getInscriptionYearId(inscription)) === String(yearId))
          || inscriptions[0]
          || {};

        setStudentId(id);
        setStudent(student);
        setAcademicYears(years);
        setModules(loadedModules);
        setSelectedYearId(yearId ? String(yearId) : '');
        setSelectedFiliereId(getInscriptionFiliereId(selectedInscription) ? String(getInscriptionFiliereId(selectedInscription)) : '');
        setSelectedNiveauId(getInscriptionNiveauId(selectedInscription) ? String(getInscriptionNiveauId(selectedInscription)) : '');
        setNotes(id ? [] : (student?.notes || []));
        setInitialized(true);
      } catch (error) {
        console.error('Failed to fetch grades:', error);
        setNotes([]);
        setInitialized(true);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const inscriptions = useMemo(() => toArray(student?.inscriptions), [student]);

  const yearContextInscriptions = useMemo(
    () => inscriptions.filter((inscription: any) => !selectedYearId || String(getInscriptionYearId(inscription)) === selectedYearId),
    [inscriptions, selectedYearId],
  );

  const filiereOptions = useMemo(
    () => uniqueByValue(
      yearContextInscriptions.filter((inscription: any) => getInscriptionFiliereId(inscription)),
      (inscription: any) => String(getInscriptionFiliereId(inscription)),
    ),
    [yearContextInscriptions],
  );

  const niveauOptions = useMemo(
    () => uniqueByValue(
      yearContextInscriptions
        .filter((inscription: any) => !selectedFiliereId || String(getInscriptionFiliereId(inscription)) === selectedFiliereId)
        .filter((inscription: any) => getInscriptionNiveauId(inscription)),
      (inscription: any) => String(getInscriptionNiveauId(inscription)),
    ),
    [yearContextInscriptions, selectedFiliereId],
  );

  const selectedNiveau = useMemo(
    () => niveauOptions.find((inscription: any) => String(getInscriptionNiveauId(inscription)) === selectedNiveauId)?.niveau,
    [niveauOptions, selectedNiveauId],
  );

  const availableSemesters = useMemo(() => semestersForLevel(selectedNiveau), [selectedNiveau]);

  useEffect(() => {
    if (!selectedYearId) return;
    const yearInscriptions = inscriptions.filter((inscription: any) => String(getInscriptionYearId(inscription)) === selectedYearId);
    const currentFiliereIsValid = yearInscriptions.some((inscription: any) => String(getInscriptionFiliereId(inscription)) === selectedFiliereId);
    const nextInscription = currentFiliereIsValid
      ? yearInscriptions.find((inscription: any) => String(getInscriptionFiliereId(inscription)) === selectedFiliereId)
      : yearInscriptions[0];

    if (!nextInscription) {
      setSelectedFiliereId('');
      setSelectedNiveauId('');
      setSelectedSemester('');
      return;
    }

    const nextFiliereId = String(getInscriptionFiliereId(nextInscription) || '');
    const nextNiveauId = String(getInscriptionNiveauId(nextInscription) || '');
    if (selectedFiliereId !== nextFiliereId) setSelectedFiliereId(nextFiliereId);
    if (selectedNiveauId !== nextNiveauId) setSelectedNiveauId(nextNiveauId);
  }, [inscriptions, selectedYearId]);

  useEffect(() => {
    if (selectedSemester && !availableSemesters.includes(selectedSemester)) {
      setSelectedSemester('');
    }
  }, [availableSemesters, selectedSemester]);

  useEffect(() => {
    if (!initialized) return;
    if (!studentId || !selectedYearId) {
      setNotes(student?.notes || []);
      setElementDispenses([]);
      return;
    }
    const fetchFilteredNotes = async () => {
      try {
        setLoading(true);
        const [data, dispensesRes] = await Promise.all([
          api.getNotes(studentId, {
            anneeId: Number(selectedYearId),
            ...(selectedFiliereId ? { filiereId: Number(selectedFiliereId) } : {}),
            ...(selectedNiveauId ? { niveauId: Number(selectedNiveauId) } : {}),
            ...(selectedSemester ? { semestre: selectedSemester } : {}),
            limit: 5000,
          }),
          selectedFiliereId
            ? api.getElementDispenses({
                anneeId: Number(selectedYearId),
                filiereId: Number(selectedFiliereId),
                etudiantId: Number(studentId),
              }).catch(() => ({ data: [] }))
            : Promise.resolve({ data: [] }),
        ]);
        setNotes(Array.isArray(data) ? data : (data.data || []));
        setElementDispenses(toArray(dispensesRes).filter((dispense: any) => dispense.active !== false));
        setExpandedModules([]);
      } catch (error) {
        console.error('Failed to fetch filtered grades:', error);
        setNotes([]);
        setElementDispenses([]);
      } finally {
        setLoading(false);
      }
    };
    fetchFilteredNotes();
  }, [initialized, studentId, student, selectedYearId, selectedFiliereId, selectedNiveauId, selectedSemester]);

  const toggleModule = (id: string) => {
    setExpandedModules(prev => (prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]));
  };

  const getMention = (avg: number) => {
    if (avg >= 16) return { label: 'Tres Bien', color: '#1b5e20' };
    if (avg >= 14) return { label: 'Bien', color: '#2e7d32' };
    if (avg >= 12) return { label: 'Assez Bien', color: '#1976d2' };
    if (avg >= 10) return { label: 'Passable', color: '#ed6c02' };
    return { label: 'Ajourne', color: '#d32f2f' };
  };

  const controlKeyOf = (note: any) => {
    const label = String(note?.controle?.libelle || '').trim().toUpperCase();
    const type = String(note?.controle?.type || '').trim().toUpperCase();
    const suffix = label.match(/(\d+)$/)?.[1] || '1';

    if (type === 'EXAMEN_RATTRAPAGE' || label.includes('RATTRAP')) return 'Rattrapage';
    if (label.startsWith('TP') || type.includes('TP')) return `TP${suffix}`;
    if (label.startsWith('AP')) return `AP${suffix}`;
    if (label.startsWith('EXAM') || type === 'EXAMEN_NORMAL') return 'Examen final';
    if (label.startsWith('CC') || type.includes('CONTROLE')) return `CC${suffix}`;
    return label || type || 'Note';
  };

  const controlGroupOf = (note: any) => {
    const label = String(note?.controle?.libelle || '').trim().toUpperCase();
    const type = String(note?.controle?.type || '').trim().toUpperCase();
    if (type === 'EXAMEN_RATTRAPAGE' || label.includes('RATTRAP')) return 'rattrapage';
    if (label.startsWith('TP') || type.includes('TP')) return 'travauxPratiques';
    if (label.startsWith('AP')) return 'activiteParascolaire';
    if (label.startsWith('EXAM') || type === 'EXAMEN_NORMAL') return 'examenFinal';
    if (label.startsWith('CC') || type.includes('CONTROLE')) return 'controleContinu';
    return 'autre';
  };

  const selectedFiliere = useMemo(
    () => filiereOptions.find((inscription: any) => String(getInscriptionFiliereId(inscription)) === selectedFiliereId)?.filiere,
    [filiereOptions, selectedFiliereId],
  );
  const validationThreshold = validationThresholdForFiliere(selectedFiliere);

  const elementWeightForStudent = (element: any) => {
    const weights = element?.poids_filieres || [];
    const scopedWeight = selectedFiliereId
      ? weights.find((item: any) => String(item?.filiere_id) === selectedFiliereId)
      : weights[0];
    const weight = Number(scopedWeight?.poids);
    return Number.isFinite(weight) && weight > 0 ? weight : 0;
  };

  const computeElementAverage = (elementNotes: any[]) => {
    const requiredGroups = new Set(['controleContinu', 'travauxPratiques', 'examenFinal']);
    const groups = new Map<string, { weight: number; values: number[] }>();

    elementNotes.forEach((note) => {
      const groupKey = controlGroupOf(note);
      if (groupKey === 'autre' || groupKey === 'rattrapage') return;

      const current = groups.get(groupKey) || { weight: 0, values: [] };
      current.weight += Math.max(0, Number(note?.controle?.coefficient) || 0);

      if (note.valeur !== null && note.valeur !== undefined) {
        current.values.push(note.est_absent && !note.est_justifie ? 0 : Number(note.valeur));
      }
      groups.set(groupKey, current);
    });

    for (const groupKey of requiredGroups) {
      const group = groups.get(groupKey);
      if (group && group.weight > 0 && !group.values.length) return null;
    }

    let weightedSum = 0;
    let totalWeight = 0;
    groups.forEach((group, groupKey) => {
      if (!group.values.length) return;
      if (groupKey === 'activiteParascolaire' && group.weight <= 0) return;
      const groupAverage = group.values.reduce((sum, value) => sum + value, 0) / group.values.length;
      weightedSum += groupAverage * group.weight;
      totalWeight += group.weight;
    });

    return totalWeight > 0 ? weightedSum / totalWeight : null;
  };

  const computeRetakeAverage = (elementNotes: any[]) => {
    const retakeValues = elementNotes
      .filter((note) => controlGroupOf(note) === 'rattrapage')
      .filter((note) => note.valeur !== null && note.valeur !== undefined)
      .map((note) => Number(note.valeur));
    if (!retakeValues.length) return null;

    const retakeExam = retakeValues.reduce((sum, value) => sum + value, 0) / retakeValues.length;
    const groups = new Map<string, { weight: number; values: number[] }>();

    elementNotes.forEach((note) => {
      const groupKey = controlGroupOf(note);
      if (groupKey === 'autre' || groupKey === 'rattrapage') return;

      const current = groups.get(groupKey) || { weight: 0, values: [] };
      current.weight += Math.max(0, Number(note?.controle?.coefficient) || 0);

      if (note.valeur !== null && note.valeur !== undefined) {
        current.values.push(note.est_absent && !note.est_justifie ? 0 : Number(note.valeur));
      }
      groups.set(groupKey, current);
    });

    const tpGroup = groups.get('travauxPratiques');
    if (!tpGroup?.values.length) return null;
    const tpAverage = tpGroup.values.reduce((sum, value) => sum + value, 0) / tpGroup.values.length;
    const totalWeight = Array.from(groups.values()).reduce((sum, group) => group.values.length ? sum + group.weight : sum, 0);
    const tpWeight = Math.max(0, Number(tpGroup.weight) || 0);
    if (!totalWeight || tpWeight >= totalWeight) return retakeExam;

    return ((tpAverage * tpWeight) + (retakeExam * (totalWeight - tpWeight))) / totalWeight;
  };

  const computeElementSummary = (elementNotes: any[]) => {
    const initialAverage = computeElementAverage(elementNotes);
    const retakeAverage = computeRetakeAverage(elementNotes);
    if (initialAverage === null) return { initialAverage, retakeAverage, officialAverage: null, hasRetake: retakeAverage !== null };
    if (retakeAverage === null) return { initialAverage, retakeAverage, officialAverage: initialAverage, hasRetake: false };
    if (initialAverage >= validationThreshold) return { initialAverage, retakeAverage, officialAverage: initialAverage, hasRetake: true };
    return {
      initialAverage,
      retakeAverage,
      officialAverage: retakeAverage,
      hasRetake: true,
    };
  };

  const noteMatchesSelectedFilters = (note: any) => {
    const controle = note?.controle || {};
    const element = controle?.element || {};
    const module = element?.module || {};
    const affectation = controle?.affectation || {};
    const plans = toArray(module?.plans);

    if (selectedSemester) {
      const semestreCandidates = [
        controle.semestre,
        element.semestre,
        ...plans.map((plan: any) => plan.semestre),
      ].filter(Boolean).map((value) => String(value).toUpperCase());
      if (semestreCandidates.length && !semestreCandidates.includes(selectedSemester)) return false;
    }

    if (selectedFiliereId) {
      const filiereCandidates = [
        affectation.filiere_id,
        ...plans.map((plan: any) => plan.filiere_id || plan.filiere?.id_filiere),
      ].filter(Boolean).map(String);
      if (filiereCandidates.length && !filiereCandidates.includes(selectedFiliereId)) return false;
    }

    if (selectedNiveauId) {
      const niveauCandidates = [affectation.niveau_id, affectation.niveau?.id_niveau].filter(Boolean).map(String);
      if (niveauCandidates.length && !niveauCandidates.includes(selectedNiveauId)) return false;
    }

    return true;
  };

  const filteredNotes = useMemo(
    () => notes.filter(noteMatchesSelectedFilters),
    [notes, selectedFiliereId, selectedNiveauId, selectedSemester],
  );

  const modulesList = useMemo(() => {
    const modulesMap: Record<string, any> = {};
    const modulesById = new Map(modules.map((module) => [String(module.id_module || module.id), module]));
    const dispensesByElement = new Map(
      elementDispenses
        .filter((dispense: any) => !selectedSemester || String(dispense.semestre || selectedSemester).toUpperCase() === selectedSemester)
        .map((dispense: any) => [String(dispense.element_id), dispense]),
    );

    filteredNotes.forEach(note => {
      const module = note.controle?.element?.module || {};
      const element = note.controle?.element || {};
      const moduleId = module.id_module || module.id || element.module_id;
      const moduleFromCatalog = moduleId ? modulesById.get(String(moduleId)) : null;
      const modId = String(moduleId || `element-${element.id_element || 'N/A'}`);
      const elementId = String(element.id_element || note.controle?.element_id || 'element');

      if (!modulesMap[modId]) {
        modulesMap[modId] = {
          id: modId,
          name: module.nom || moduleFromCatalog?.nom || 'Module inconnu',
          code: module.code || moduleFromCatalog?.code || '',
          semester: note.controle?.semestre || element.semestre || note.controle?.session?.libelle || 'N/A',
          elementsMap: {},
        };
      }

      if (!modulesMap[modId].elementsMap[elementId]) {
        modulesMap[modId].elementsMap[elementId] = {
          id: elementId,
          name: element.nom || 'Element inconnu',
          code: element.code || '',
          weight: elementWeightForStudent(element),
          grades: [],
          dispensed: dispensesByElement.has(elementId),
        };
      }

      if (dispensesByElement.has(elementId)) {
        modulesMap[modId].elementsMap[elementId].dispensed = true;
      } else {
        modulesMap[modId].elementsMap[elementId].grades.push(note);
      }
    });

    elementDispenses.forEach((dispense: any) => {
      if (dispense.active === false) return;
      if (selectedSemester && dispense.semestre && String(dispense.semestre).toUpperCase() !== selectedSemester) return;

      const moduleId = dispense.module_id || `dispense-${dispense.element_id}`;
      const moduleFromCatalog = moduleId ? modulesById.get(String(moduleId)) : null;
      const modId = String(moduleId);
      const elementId = String(dispense.element_id);

      if (!modulesMap[modId]) {
        modulesMap[modId] = {
          id: modId,
          name: dispense.module_nom || moduleFromCatalog?.nom || 'Module inconnu',
          code: dispense.module_code || moduleFromCatalog?.code || '',
          semester: selectedSemester || 'Dispense',
          elementsMap: {},
        };
      }

      if (!modulesMap[modId].elementsMap[elementId]) {
        modulesMap[modId].elementsMap[elementId] = {
          id: elementId,
          name: dispense.element_nom || 'Element dispensé',
          code: dispense.element_code || '',
          weight: 0,
          grades: [],
          dispensed: true,
        };
      } else {
        modulesMap[modId].elementsMap[elementId].dispensed = true;
      }
    });

    return Object.values(modulesMap).map((module: any) => {
      const elements = Object.values(module.elementsMap).map((element: any) => {
        const summary = element.dispensed
          ? { initialAverage: null, retakeAverage: null, officialAverage: null, hasRetake: false }
          : computeElementSummary(element.grades);
        return {
          ...element,
          initialAverage: summary.initialAverage,
          retakeAverage: summary.retakeAverage,
          average: summary.officialAverage,
          hasRetake: summary.hasRetake,
        };
      });
      const completeElements = elements.filter((element: any) => !element.dispensed && element.average !== null);
      const totalWeight = completeElements.reduce((sum: number, element: any) => sum + Number(element.weight || 0), 0);
      const rawModuleAverage = !completeElements.length
        ? null
        : totalWeight > 0
          ? completeElements.reduce((sum: number, element: any) => sum + Number(element.average) * Number(element.weight || 0), 0) / totalWeight
          : completeElements.reduce((sum: number, element: any) => sum + Number(element.average), 0) / completeElements.length;
      const hasRetake = completeElements.some((element: any) => element.hasRetake);
      const moduleAverage = rawModuleAverage === null
        ? null
        : hasRetake
          ? Math.min(rawModuleAverage, validationThreshold)
          : rawModuleAverage;

      return {
        ...module,
        elements,
        average: moduleAverage,
        rawAverage: rawModuleAverage,
        hasRetake,
      };
    });
  }, [filteredNotes, modules, elementDispenses, selectedSemester, selectedFiliereId, validationThreshold]);

  const completedModules = modulesList.filter((module: any) => module.average !== null);
  const average = completedModules.length > 0
    ? completedModules.reduce((acc: number, module: any) => acc + Number(module.average || 0), 0) / completedModules.length
    : 0;
  const mention = getMention(average);
  const selectedYear = academicYears.find((year) => String(year.id_annee) === selectedYearId);
  const isHistoricalYear = selectedYear ? !selectedYear.est_active : false;

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement de vos notes...</p>
      </div>
    );
  }

  return (
    <div className={styles.gradesPage}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.pageTitle}>Notes & Resultats</h1>
          <p className={styles.pageSubtitle}>Consultez vos performances academiques et vos evaluations.</p>
        </div>
        <div className={styles.headerActions}>
          {isHistoricalYear && <span className={styles.historyBadge}>Historique lecture seule</span>}
        </div>
      </header>

      <section className={styles.filtersCard}>
        <div className={styles.filtersHeader}>
          <h2>Filtres academiques</h2>
          <span>{filteredNotes.length} note{filteredNotes.length > 1 ? 's' : ''}</span>
        </div>
        <div className={styles.filtersGrid}>
          <label className={styles.filterField}>
            Annee universitaire
            <select
              value={selectedYearId}
              onChange={(event) => setSelectedYearId(event.target.value)}
              className={styles.filterSelect}
            >
              {academicYears.map((year) => (
                <option key={year.id_annee} value={year.id_annee}>
                  {year.libelle}{year.est_active ? ' - active' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            Filiere
            <select
              value={selectedFiliereId}
              onChange={(event) => {
                setSelectedFiliereId(event.target.value);
                const next = yearContextInscriptions.find((inscription: any) => String(getInscriptionFiliereId(inscription)) === event.target.value);
                setSelectedNiveauId(next ? String(getInscriptionNiveauId(next) || '') : '');
                setSelectedSemester('');
              }}
              className={styles.filterSelect}
            >
              {!filiereOptions.length && <option value="">Aucune filiere liee</option>}
              {filiereOptions.map((inscription: any) => (
                <option key={getInscriptionFiliereId(inscription)} value={getInscriptionFiliereId(inscription)}>
                  {inscription.filiere?.nom || inscription.filiere?.code || 'Filiere'}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            Niveau
            <select
              value={selectedNiveauId}
              onChange={(event) => {
                setSelectedNiveauId(event.target.value);
                setSelectedSemester('');
              }}
              className={styles.filterSelect}
            >
              {!niveauOptions.length && <option value="">Aucun niveau lie</option>}
              {niveauOptions.map((inscription: any) => (
                <option key={getInscriptionNiveauId(inscription)} value={getInscriptionNiveauId(inscription)}>
                  {inscription.niveau?.nom || inscription.niveau?.code || 'Niveau'}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            Semestre
            <select
              value={selectedSemester}
              onChange={(event) => setSelectedSemester(event.target.value)}
              className={styles.filterSelect}
            >
              <option value="">Tous les semestres</option>
              {availableSemesters.map((semestre) => (
                <option key={semestre} value={semestre}>{semestre}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <div className={styles.summaryGrid}>
        <div className={styles.mainGpaCard}>
          <div className={styles.gpaInfo}>
            <h2 className={styles.cardLabel}>Moyenne actuelle</h2>
            <div className={styles.gpaValue}>
              <span className={styles.primaryGpa}>{average.toFixed(2)}</span>
              <span className={styles.gpaScale}>/ 20.00</span>
            </div>
          </div>

          <div className={styles.statsRow}>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Evaluations</span>
              <span className={styles.statValue}>{modulesList.length}</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statLabel}>Mention</span>
              <span className={styles.statValue} style={{ color: mention.color }}>{mention.label}</span>
            </div>
          </div>
          <div className={styles.glassEffect}></div>
        </div>

        <div className={styles.termStatsCard}>
          <div className={styles.termHeader}>
            <h3 className={styles.cardLabel}>Recapitulatif</h3>
            <div className={styles.termGpaRow}>
              <span className={styles.termLabel}>Modules valides</span>
              <span className={styles.termValue}>{modulesList.filter((module: any) => Number(module.average || 0) >= validationThreshold).length}</span>
            </div>
          </div>
          <p className="text-sm text-slate-500 mt-6">Le releve officiel est delivre en papier par la scolarite.</p>
        </div>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <h2 className={styles.tableTitle}>Details des notes par module</h2>
        </div>

        <div className={styles.tableWrapper}>
          <table className={styles.gradesTable}>
            <thead>
              <tr>
                <th className={styles.expandCol}></th>
                <th>Nom du module</th>
                <th>Semestre</th>
                <th className={styles.textRight}>Note</th>
              </tr>
            </thead>
            <tbody>
              {modulesList.length > 0 ? (
                modulesList.map((module: any) => {
                  const isExpanded = expandedModules.includes(module.id);
                  const moduleAvg = module.average;

                  return (
                    <React.Fragment key={module.id}>
                      <tr className={`${styles.tableRow} ${isExpanded ? styles.tableRowExpanded : ''}`} onClick={() => toggleModule(module.id)}>
                        <td className={styles.expandCol}>
                          <button className={styles.expandBtn}>{isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}</button>
                        </td>
                        <td>
                          <div className={styles.moduleName}>{module.name}</div>
                          <div className={styles.moduleId}>{module.code || `ID: ${module.id}`} - {module.elements.length} element(s)</div>
                        </td>
                        <td>{module.semester}</td>
                        <td className={styles.textRight}>
                          {moduleAvg === null ? (
                            <span className={styles.gradeBadge}>-</span>
                          ) : (
                            <span className={styles.gradeBadge} style={{ backgroundColor: moduleAvg >= validationThreshold ? '#e8f5e9' : '#ffebee', color: moduleAvg >= validationThreshold ? '#1b5e20' : '#c62828' }}>
                              {moduleAvg.toFixed(2)} / 20
                            </span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className={styles.elementsRow}>
                          <td></td>
                          <td colSpan={3}>
                            <div className={styles.elementsContainer}>
                              <h4 className={styles.elementsTitle}>Elements du module :</h4>
                              <table className={styles.elementsTable}>
                                <thead>
                                  <tr>
                                    <th>Element</th>
                                    <th>Composition de la note</th>
                                    <th className={styles.textRight}>Avant ratt.</th>
                                    <th className={styles.textRight}>Apres ratt.</th>
                                    <th className={styles.textRight}>Note finale</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {module.elements.map((element: any) => (
                                    <tr key={element.id}>
                                      <td>
                                        <div className={styles.elementName}>{element.name}</div>
                                        <div className={styles.moduleId}>{element.code || '-'}</div>
                                      </td>
                                      <td>
                                        <div className={styles.controlsList}>
                                          {element.grades.map((grade: any) => (
                                            <span key={grade.id_note} className={styles.controlPill}>
                                              {controlKeyOf(grade)}: {grade.valeur === null || grade.valeur === undefined ? '-' : Number(grade.valeur).toFixed(2)}
                                            </span>
                                          ))}
                                          {element.dispensed && (
                                            <span className={styles.controlPill}>Dispensé</span>
                                          )}
                                        </div>
                                      </td>
                                      <td className={styles.textRight}>
                                        <span className={styles.elementGrade}>
                                          {element.dispensed ? 'Dispensé' : element.initialAverage === null ? '-' : `${Number(element.initialAverage).toFixed(2)} / 20`}
                                        </span>
                                      </td>
                                      <td className={styles.textRight}>
                                        <span className={styles.elementGrade}>
                                          {element.dispensed ? 'Dispensé' : element.retakeAverage === null ? '-' : `${Number(element.retakeAverage).toFixed(2)} / 20`}
                                        </span>
                                      </td>
                                      <td className={styles.textRight}>
                                        <span className={styles.elementGrade}>
                                          {element.dispensed ? 'Dispensé' : element.average === null ? '-' : `${Number(element.average).toFixed(2)} / 20`}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr><td colSpan={4} className={styles.emptyTable}>Aucun résultat publié pour ce périmètre. Les notes restent visibles après approbation du directeur pédagogique.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Grades;
