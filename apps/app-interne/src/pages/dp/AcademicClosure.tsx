import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';

type ClosureRow = {
  id_closure: number;
  annee_id: number;
  ecole_id?: number | null;
  formation_type?: string | null;
  filiere_id?: number | null;
  niveau_id?: number | null;
  target_type: 'SEMESTRE' | 'ANNEE' | 'ECOLE';
  semestre?: string | null;
  statut: 'EN_COURS' | 'CLOTURE';
  note?: string | null;
  closed_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  annee_libelle?: string | null;
  ecole_nom?: string | null;
  filiere_nom?: string | null;
  filiere_code?: string | null;
  niveau_nom?: string | null;
  niveau_code?: string | null;
};

type ClosureSimulation = {
  total: number;
  autoValidated: number;
  pending: number;
  preserved: number;
  promoted: number;
  graduated: number;
  repeated?: number;
  modules: number;
  targetYear?: { id_annee: number; libelle: string } | null;
  targetNiveau?: { id_niveau: number; code?: string; nom: string } | null;
  rows: Array<{
    etudiant_id: number;
    nom?: string | null;
    prenom?: string | null;
    code_apogee?: string | null;
    status: string;
    decision: string;
    moyenne_annuelle: number;
    failed_modules_count: number;
    total_modules: number;
    est_compense: boolean;
    reason?: string | null;
    preserved?: boolean;
  }>;
};

type ClosureDashboardRow = {
  key: string;
  formationType: string;
  formationLabel: string;
  filiere: any;
  niveau: any;
  requiredSemesters: string[];
  closedSemesters: string[];
  annualClosure?: ClosureRow;
  lastClosure?: ClosureRow;
};

type FormationType = 'PREPA' | 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR';

const FORMATION_LABELS: Record<FormationType, string> = {
  PREPA: 'Classes preparatoires',
  LICENCE: 'Licence',
  MASTER: 'Master',
  CYCLE_INGENIEUR: 'Ingenierie',
};

const FORMATION_ORDER: FormationType[] = ['PREPA', 'CYCLE_INGENIEUR', 'LICENCE', 'MASTER'];

const durationByType: Record<string, number> = {
  PREPA: 2,
  LICENCE: 3,
  MASTER: 2,
  CYCLE_INGENIEUR: 3,
};

const normalizeText = (value?: string | null) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const getLevelNumber = (niveau: any) => {
  const source = `${niveau?.code || ''} ${niveau?.nom || ''}`;
  const match = source.match(/\d+/);
  return match ? Number(match[0]) : null;
};

const niveauMatchesFormation = (niveau: any, formationType: string) => {
  if (!formationType) return true;

  const label = normalizeText(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const levelNumber = getLevelNumber(niveau);
  const keywordMap: Record<string, string[]> = {
    PREPA: ['prepa', 'preparatoire', 'classe preparatoire'],
    LICENCE: ['licence'],
    MASTER: ['master'],
    CYCLE_INGENIEUR: ['ingenieur', 'engineering'],
  };
  const keywords = keywordMap[formationType] || [];
  const hasFormationKeyword = keywords.some((keyword) => label.includes(keyword));

  if (hasFormationKeyword) return true;

  const mentionsOtherFormation = ['prepa', 'preparatoire', 'licence', 'master', 'ingenieur'].some((keyword) =>
    label.includes(keyword),
  );
  if (mentionsOtherFormation) return false;

  const duration = durationByType[formationType] || 3;
  return levelNumber ? levelNumber <= duration : true;
};

const semestersForLevel = (niveau: any, formationType: string) => {
  const levelNumber = getLevelNumber(niveau);
  const duration = durationByType[formationType] || 3;
  const safeLevel = levelNumber && levelNumber <= duration ? levelNumber : null;
  if (!safeLevel) return [];
  return [`S${safeLevel * 2 - 1}`, `S${safeLevel * 2}`];
};

const getFiliereLevelRows = (filiere: any, fallbackNiveaux: any[], formationType: string): any[] => {
  const rows = Array.isArray(filiere?.niveaux) ? filiere.niveaux : [];
  const normalizedRows = rows
    .map((row: any) => ({
      ...row,
      niveau: row?.niveau || row,
    }))
    .filter((row: any) => row.niveau?.id_niveau && niveauMatchesFormation(row.niveau, formationType));

  if (normalizedRows.length) {
    return normalizedRows;
  }

  return fallbackNiveaux
    .filter((niveau) => niveauMatchesFormation(niveau, formationType))
    .map((niveau) => ({ niveau, capacite_max: null, inscrits: 0, sections: [] }));
};

const AcademicClosurePage: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = Number(user?.ecole_id || user?.ecole?.id_ecole || user?.ecole?.id || 0) || undefined;
  const schoolName = user?.ecole?.nom || 'Direction pedagogique';

  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState('');
  const [years, setYears] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [niveaux, setNiveaux] = useState<any[]>([]);
  const [closures, setClosures] = useState<ClosureRow[]>([]);
  const [closureHistory, setClosureHistory] = useState<ClosureRow[]>([]);
  const [selectedYearId, setSelectedYearId] = useState<number | null>(null);
  const [selectedFormationType, setSelectedFormationType] = useState('');
  const [selectedFiliereId, setSelectedFiliereId] = useState('');
  const [selectedNiveauId, setSelectedNiveauId] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [simulation, setSimulation] = useState<ClosureSimulation | null>(null);
  const [simulationScopeKey, setSimulationScopeKey] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [yearsResponse, filieresResponse, niveauxResponse, historyResponse] = await Promise.all([
        api.getAnneesUniversitaires(),
        api.getFilieres(ecoleId ? { ecoleId } : undefined),
        api.getNiveauxEtude(),
        api.getAcademicClosures(ecoleId ? { ecoleId } : undefined).catch((err: any) => {
          console.warn('Academic closure history unavailable:', err);
          return { data: [] };
        }),
      ]);

      const yearList = Array.isArray(yearsResponse) ? yearsResponse : (yearsResponse.data || []);
      const filiereList = Array.isArray(filieresResponse) ? filieresResponse : (filieresResponse.data || []);
      const niveauList = Array.isArray(niveauxResponse) ? niveauxResponse : (niveauxResponse.data || []);
      const activeYear = yearList.find((year: any) => year.est_active);
      const detectedYearId = activeYear?.id_annee || detectAcademicYear(yearList) || yearList[0]?.id_annee || null;

      setYears(yearList);
      setFilieres(filiereList);
      setNiveaux(niveauList);
      setClosureHistory(historyResponse.data || []);
      setSelectedYearId((current) => current || detectedYearId);
    } catch (err: any) {
      setError(err?.message || "Erreur lors du chargement de la cloture academique.");
    } finally {
      setLoading(false);
    }
  };

  const formationOptions = useMemo(() => {
    const found = new Set(filieres.map((filiere) => filiere.type).filter(Boolean));
    return FORMATION_ORDER.filter((type) => found.has(type));
  }, [filieres]);

  const filteredFilieres = useMemo(
    () => filieres.filter((filiere) => !selectedFormationType || filiere.type === selectedFormationType),
    [filieres, selectedFormationType],
  );

  const filteredNiveaux = useMemo(
    () => niveaux.filter((niveau) => niveauMatchesFormation(niveau, selectedFormationType)),
    [niveaux, selectedFormationType],
  );

  const selectedYear = years.find((year) => Number(year.id_annee) === Number(selectedYearId));
  const selectedFiliere = filteredFilieres.find((filiere) => String(filiere.id_filiere) === selectedFiliereId);
  const availableNiveauRows = useMemo(
    () => selectedFiliere ? getFiliereLevelRows(selectedFiliere, filteredNiveaux, selectedFormationType) : [],
    [selectedFiliere, filteredNiveaux, selectedFormationType],
  );
  const availableNiveaux = useMemo<any[]>(
    () => availableNiveauRows.map((row: any) => row.niveau).filter(Boolean),
    [availableNiveauRows],
  );
  const selectedNiveau = availableNiveaux.find((niveau) => String(niveau.id_niveau) === selectedNiveauId);
  const scopeReady = Boolean(selectedYearId && selectedFormationType && selectedFiliereId && selectedNiveau);
  const requiredSemesters = scopeReady ? semestersForLevel(selectedNiveau, selectedFormationType) : [];

  const loadClosures = async () => {
    if (!scopeReady || !selectedYearId) {
      setClosures([]);
      return;
    }

    try {
      setError('');
      const response = await api.getAcademicClosures({
        anneeId: selectedYearId,
        ecoleId,
        formationType: selectedFormationType,
        filiereId: Number(selectedFiliereId),
        niveauId: Number(selectedNiveauId),
      });
      setClosures(response.data || []);
    } catch (err: any) {
      setError(err?.message || "Erreur lors du chargement des statuts de cloture.");
    }
  };

  const loadClosureHistory = async () => {
    try {
      const response = await api.getAcademicClosures(ecoleId ? { ecoleId } : undefined);
      setClosureHistory(response.data || []);
    } catch (err) {
      console.warn('Academic closure history refresh unavailable:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, [ecoleId]);

  useEffect(() => {
    if (!selectedFormationType && formationOptions.length === 1) {
      setSelectedFormationType(formationOptions[0]);
    }
  }, [formationOptions, selectedFormationType]);

  useEffect(() => {
    if (selectedFiliereId && !filteredFilieres.some((filiere) => String(filiere.id_filiere) === selectedFiliereId)) {
      setSelectedFiliereId('');
    }
  }, [filteredFilieres, selectedFiliereId]);

  useEffect(() => {
    if (selectedNiveauId && !availableNiveaux.some((niveau) => String(niveau.id_niveau) === selectedNiveauId)) {
      setSelectedNiveauId('');
    }
  }, [availableNiveaux, selectedNiveauId]);

  useEffect(() => {
    loadClosures();
    setSimulation(null);
    setSimulationScopeKey('');
  }, [selectedYearId, selectedFormationType, selectedFiliereId, selectedNiveauId]);

  const scopePayload = () => ({
    annee_id: selectedYearId!,
    ecole_id: ecoleId,
    formation_type: selectedFormationType,
    filiere_id: Number(selectedFiliereId),
    niveau_id: Number(selectedNiveauId),
  });

  const currentScopeKey = () => [
    selectedYearId || '',
    selectedFormationType,
    selectedFiliereId,
    selectedNiveauId,
    requiredSemesters.join(','),
  ].join('|');

  const closureBySemester = useMemo(() => {
    const map = new Map<string, ClosureRow>();
    closures
      .filter((item) => item.target_type === 'SEMESTRE')
      .forEach((item) => {
        if (item.semestre) map.set(item.semestre, item);
      });
    return map;
  }, [closures]);

  const yearClosure = closures.find((item) => item.target_type === 'ANNEE');
  const closedSemesters = requiredSemesters.filter((semestre) => closureBySemester.get(semestre)?.statut === 'CLOTURE');
  const allSemestersClosed = closedSemesters.length === requiredSemesters.length && requiredSemesters.length > 0;
  const closureDashboard = useMemo(() => {
    const yearId = Number(selectedYearId || 0);
    const rows: ClosureDashboardRow[] = [];
    if (!yearId) {
      return { rows, total: 0, closed: 0, opened: 0, closedSemestersCount: 0, totalSemestersCount: 0 };
    }

    const rowsByScope = new Map<string, ClosureRow[]>();
    closureHistory
      .filter((item) => Number(item.annee_id) === yearId && item.filiere_id && item.niveau_id)
      .forEach((item) => {
        const key = `${item.formation_type || ''}|${item.filiere_id}|${item.niveau_id}`;
        rowsByScope.set(key, [...(rowsByScope.get(key) || []), item]);
      });

    filieres
      .filter((filiere) => !selectedFormationType || filiere.type === selectedFormationType)
      .forEach((filiere) => {
        const formationType = String(filiere.type || '');
        getFiliereLevelRows(filiere, niveaux, formationType)
          .forEach((levelRow) => {
            const niveau = levelRow.niveau;
            const key = `${formationType}|${filiere.id_filiere}|${niveau.id_niveau}`;
            const scopeRows = rowsByScope.get(key) || [];
            const required = semestersForLevel(niveau, formationType);
            const closed = required.filter((semestre) =>
              scopeRows.some((item) => item.target_type === 'SEMESTRE' && item.semestre === semestre && item.statut === 'CLOTURE'),
            );
            const annualClosure = scopeRows.find((item) => item.target_type === 'ANNEE' && item.statut === 'CLOTURE');
            const lastClosure = [...scopeRows]
              .sort((a, b) => new Date(b.closed_at || b.updated_at || b.created_at || 0).getTime() - new Date(a.closed_at || a.updated_at || a.created_at || 0).getTime())[0];

            rows.push({
              key,
              formationType,
              formationLabel: FORMATION_LABELS[formationType as FormationType] || formationType || '-',
              filiere,
              niveau,
              requiredSemesters: required,
              closedSemesters: closed,
              annualClosure,
              lastClosure,
            });
          });
      });

    const totalSemestersCount = rows.reduce((sum, row) => sum + row.requiredSemesters.length, 0);
    const closedSemestersCount = rows.reduce((sum, row) => sum + row.closedSemesters.length, 0);
    const closed = rows.filter((row) => row.annualClosure?.statut === 'CLOTURE').length;
    return {
      rows,
      total: rows.length,
      closed,
      opened: rows.length - closed,
      closedSemestersCount,
      totalSemestersCount,
    };
  }, [closureHistory, filieres, niveaux, selectedFormationType, selectedYearId]);

  const runAction = async (key: string, action: () => Promise<any>, successMessage: string) => {
    if (!scopeReady) {
      setError("Selectionnez le type de formation, la filiere et le niveau avant de cloturer.");
      return;
    }

    try {
      setSavingKey(key);
      setMessage('');
      setError('');
      await action();
      setMessage(successMessage);
      setNote('');
      await Promise.all([loadClosures(), loadClosureHistory()]);
    } catch (err: any) {
      setError(err?.message || "Operation impossible.");
    } finally {
      setSavingKey('');
    }
  };

  const closeSemester = (semestre: string) => runAction(
    `close-${semestre}`,
    () => api.closeAcademicSemester({ ...scopePayload(), semestre, note }),
    `${semestre} cloture avec succes pour ${selectedFiliere?.nom || 'la filiere'}.`,
  );

  const reopenSemester = (semestre: string) => runAction(
    `reopen-${semestre}`,
    () => api.reopenAcademicClosure({
      ...scopePayload(),
      target_type: 'SEMESTRE',
      semestre,
      note: note || 'Reouverture par la direction',
    }),
    `${semestre} reouvert.`,
  );

  const simulateYear = () => runAction(
    'simulate-year',
    async () => {
      const response = await api.simulateAcademicYearClosure({ ...scopePayload(), required_semesters: requiredSemesters, note });
      setSimulation(response.simulation);
      setSimulationScopeKey(currentScopeKey());
      return response;
    },
    "Simulation de cloture generee. Verifiez le rapport avant confirmation.",
  );

  const closeYear = () => {
    if (!simulationIsCurrent) {
      setError('Lancez une simulation de cloture avant de confirmer.');
      return;
    }
    return runAction(
      'close-year',
      () => api.closeAcademicYear({ ...scopePayload(), required_semesters: requiredSemesters, note }),
      "Niveau cloture pour l'annee universitaire.",
    );
  };

  const syncClosedYear = () => runAction(
    'sync-year',
    () => api.closeAcademicYear({ ...scopePayload(), required_semesters: requiredSemesters, note: note || 'Synchronisation de la progression annuelle' }),
    "Progression annuelle synchronisee vers l'annee suivante.",
  );

  const reopenYear = () => runAction(
    'reopen-year',
    () => api.reopenAcademicClosure({
      ...scopePayload(),
      target_type: 'ANNEE',
      note: note || 'Reouverture par la direction',
    }),
    "Cloture annuelle reouverte pour ce niveau.",
  );

  const simulationIsCurrent = Boolean(simulation && simulationScopeKey === currentScopeKey());

  const decisionLabel = (decision: string) => {
    if (decision === 'PROMOTE') return 'Passe au niveau suivant';
    if (decision === 'GRADUATE') return 'Diplome';
    if (decision === 'REPEAT') return 'Redouble';
    return 'A deliberer';
  };

  const statusClass = (status: string) => {
    if (status === 'AUTO_VALIDE' || status === 'VALIDE_JURY') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    if (status === 'A_DELIBERER') return 'bg-amber-50 text-amber-700 border-amber-100';
    return 'bg-rose-50 text-rose-700 border-rose-100';
  };

  const scopeFilterSection = (
    <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <GraduationCap size={18} className="text-indigo-600" />
        <h2 className="font-bold text-gray-900">Perimetre de cloture</h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-semibold text-gray-700">
          Type de formation
          <select
            value={selectedFormationType}
            onChange={(event) => {
              setSelectedFormationType(event.target.value);
              setSelectedFiliereId('');
              setSelectedNiveauId('');
              setClosures([]);
            }}
            className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">Choisir un type</option>
            {formationOptions.map((type) => (
              <option key={type} value={type}>{FORMATION_LABELS[type]}</option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-semibold text-gray-700">
          Filiere
          <select
            value={selectedFiliereId}
            onChange={(event) => {
              setSelectedFiliereId(event.target.value);
              setSelectedNiveauId('');
              setClosures([]);
            }}
            disabled={!selectedFormationType}
            className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm disabled:bg-gray-50"
          >
            <option value="">Choisir une filiere</option>
            {filteredFilieres.map((filiere) => (
              <option key={filiere.id_filiere} value={filiere.id_filiere}>{filiere.nom}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5 rounded-xl border border-gray-100 bg-slate-50 p-4">
        <h3 className="font-bold text-gray-900">Niveaux de la filiere</h3>

        {!selectedFormationType || !selectedFiliereId ? (
          <div className="mt-4 rounded-lg border border-dashed border-gray-200 bg-white px-4 py-6 text-center text-sm font-semibold text-gray-400">
            Selectionnez d'abord un type de formation et une filiere.
          </div>
        ) : availableNiveauRows.length === 0 ? (
          <div className="mt-4 rounded-lg border border-amber-100 bg-amber-50 px-4 py-6 text-center text-sm font-semibold text-amber-700">
            Aucun niveau trouve pour cette filiere.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {availableNiveauRows.map((levelRow: any) => {
              const niveau = levelRow.niveau;
              const isSelected = String(niveau.id_niveau) === selectedNiveauId;

              return (
                <button
                  key={niveau.id_niveau}
                  type="button"
                  onClick={() => {
                    setSelectedNiveauId(String(niveau.id_niveau));
                    setClosures([]);
                    setSimulation(null);
                    setSimulationScopeKey('');
                  }}
                  className={`rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                      : 'border-gray-100 bg-white hover:border-indigo-200 hover:bg-indigo-50/40'
                  }`}
                >
                  <p className="font-bold text-gray-900">{niveau.nom}</p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center text-gray-400">
        <Loader2 className="animate-spin mb-3" />
        <p>Chargement de la cloture academique...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cloture Academique</h1>
          <p className="text-sm text-gray-500 mt-1">
            Cloture par type de formation, filiere et niveau pour {schoolName}.
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm">
          <p className="text-xs font-semibold uppercase text-gray-400">Annee courante</p>
          <p className="font-bold text-gray-800">{selectedYear?.libelle || '-'}</p>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {scopeFilterSection}

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-gray-900">
              <CalendarCheck size={18} className="text-indigo-600" /> Vue detaillee par filiere
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Suivi des filieres de {schoolName} pour l'annee selectionnee.
            </p>
          </div>
          <label className="text-sm font-semibold text-gray-700">
            Annee de suivi
            <select
              value={selectedYearId || ''}
              onChange={(event) => {
                setSelectedYearId(event.target.value ? Number(event.target.value) : null);
                setClosures([]);
                setSimulation(null);
                setSimulationScopeKey('');
              }}
              className="ml-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
            >
              {years.map((year) => (
                <option key={year.id_annee} value={year.id_annee}>{year.libelle}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 p-5 md:grid-cols-4">
          <Metric label="Perimetres" value={closureDashboard.total} />
          <Metric label="Clotures" value={closureDashboard.closed} tone="emerald" />
          <Metric label="Non clotures" value={closureDashboard.opened} tone="amber" />
          <Metric label="Semestres" value={closureDashboard.closedSemestersCount} suffix={`/${closureDashboard.totalSemestersCount}`} tone="indigo" />
        </div>

        <div className="overflow-x-auto border-t border-gray-100">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-400">
              <tr>
                <th className="px-5 py-3">Filiere</th>
                <th className="px-5 py-3">Formation</th>
                <th className="px-5 py-3">Niveau</th>
                <th className="px-5 py-3">Semestres</th>
                <th className="px-5 py-3">Statut annuel</th>
                <th className="px-5 py-3">Derniere action</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {!closureDashboard.rows.length ? (
                <tr><td colSpan={7} className="px-5 py-8 text-center text-gray-500">Aucune filiere trouvee pour cette annee.</td></tr>
              ) : closureDashboard.rows.map((row) => {
                const isClosed = row.annualClosure?.statut === 'CLOTURE';
                const selected = String(row.filiere.id_filiere) === selectedFiliereId && String(row.niveau.id_niveau) === selectedNiveauId;
                return (
                  <tr key={row.key} className={`${selected ? 'bg-indigo-50/60' : 'hover:bg-gray-50'}`}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{row.filiere.nom}</p>
                      <p className="text-xs text-gray-500">{row.filiere.code || '-'}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-700">{row.formationLabel}</td>
                    <td className="px-5 py-3 font-semibold text-gray-800">{row.niveau.nom}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${row.closedSemesters.length === row.requiredSemesters.length && row.requiredSemesters.length ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {row.closedSemesters.length}/{row.requiredSemesters.length || 0}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${isClosed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {isClosed ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                        {isClosed ? 'Cloturee' : 'Non cloturee'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {row.lastClosure?.closed_at ? new Date(row.lastClosure.closed_at).toLocaleString('fr-FR') : '-'}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFormationType(row.formationType);
                          setSelectedFiliereId(String(row.filiere.id_filiere));
                          setSelectedNiveauId(String(row.niveau.id_niveau));
                          setSimulation(null);
                          setSimulationScopeKey('');
                        }}
                        className="inline-flex items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        Ouvrir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {scopeReady ? (
        <>
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-gray-400">Annee</p>
          <p className="mt-1 text-xl font-bold text-gray-900">{selectedYear?.libelle || '-'}</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-gray-400">Formation</p>
          <p className="mt-1 text-xl font-bold text-gray-900">
            {selectedFormationType ? FORMATION_LABELS[selectedFormationType as FormationType] : '-'}
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-gray-400">Semestres clotures</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{closedSemesters.length}/{requiredSemesters.length || 0}</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-gray-400">Statut du niveau</p>
          <p className={`mt-1 text-xl font-bold ${yearClosure?.statut === 'CLOTURE' ? 'text-emerald-700' : 'text-amber-700'}`}>
            {yearClosure?.statut === 'CLOTURE' ? 'Cloture' : 'En cours'}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="flex items-center gap-2 font-bold text-gray-900">
            <CalendarCheck size={18} className="text-indigo-600" /> Etape 1 - Cloture des semestres du niveau
          </h2>
        </div>
        {!scopeReady ? (
          <div className="p-8 text-center text-sm font-semibold text-gray-400">
            Selectionnez un type de formation, une filiere et un niveau pour afficher les semestres.
          </div>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2">
            {requiredSemesters.map((semestre) => {
              const closure = closureBySemester.get(semestre);
              const isClosed = closure?.statut === 'CLOTURE';
              const key = isClosed ? `reopen-${semestre}` : `close-${semestre}`;
              return (
                <div key={semestre} className="rounded-xl border border-gray-100 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-gray-900">{semestre}</p>
                      <p className="text-xs text-gray-500">
                        {isClosed
                          ? `Cloture le ${closure?.closed_at ? new Date(closure.closed_at).toLocaleDateString('fr-FR') : '-'}`
                          : `${selectedNiveau?.nom || 'Niveau'} - ${selectedFiliere?.nom || 'Filiere'}`}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${isClosed ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {isClosed ? 'Cloture' : 'En cours'}
                    </span>
                  </div>
                  <button
                    onClick={() => isClosed ? reopenSemester(semestre) : closeSemester(semestre)}
                    disabled={savingKey === key || yearClosure?.statut === 'CLOTURE'}
                    className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${isClosed ? 'border border-gray-200 bg-white text-gray-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  >
                    {savingKey === key ? <Loader2 size={16} className="animate-spin" /> : isClosed ? <RotateCcw size={16} /> : <Lock size={16} />}
                    {isClosed ? 'Reouvrir' : 'Cloturer'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="flex items-center gap-2 font-bold text-gray-900">
            <ShieldCheck size={18} className="text-indigo-600" /> Etape 2 - Cloture annuelle du niveau
          </h2>
        </div>
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            <div className={`rounded-xl border p-4 ${allSemestersClosed ? 'border-emerald-100 bg-emerald-50' : 'border-amber-100 bg-amber-50'}`}>
              <div className="flex items-start gap-3">
                {allSemestersClosed ? <CheckCircle2 className="mt-0.5 text-emerald-700" size={20} /> : <AlertCircle className="mt-0.5 text-amber-700" size={20} />}
                <div>
                  <p className={`font-bold ${allSemestersClosed ? 'text-emerald-800' : 'text-amber-800'}`}>
                    {allSemestersClosed ? 'Tous les semestres du niveau sont clotures.' : 'La cloture annuelle attend les semestres du niveau.'}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    Scope: {selectedFormationType ? FORMATION_LABELS[selectedFormationType as FormationType] : '-'} - {selectedFiliere?.nom || '-'} - {selectedNiveau?.nom || '-'}.
                  </p>
                </div>
              </div>
            </div>
            <label className="block text-sm font-semibold text-gray-700">
              Note interne de cloture
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={4}
                placeholder="Ex: PV de deliberation valide, notes controlees, absences consolidees..."
                className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>
          </div>

          <div className="rounded-xl border border-gray-100 bg-slate-50 p-4">
            <p className="text-sm font-bold text-gray-900">Action sur le niveau</p>
            <p className="mt-2 text-sm text-gray-600">
              La cloture annuelle s'applique uniquement apres simulation et verification du rapport de progression.
            </p>
            {yearClosure?.statut === 'CLOTURE' ? (
              <div className="mt-5 space-y-3">
                <button
                  onClick={syncClosedYear}
                  disabled={!allSemestersClosed || savingKey === 'sync-year'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingKey === 'sync-year' ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                  Synchroniser l'annee suivante
                </button>
                <button
                  onClick={reopenYear}
                  disabled={savingKey === 'reopen-year'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50"
                >
                  {savingKey === 'reopen-year' ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                  Reouvrir ce niveau
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <button
                  onClick={simulateYear}
                  disabled={!allSemestersClosed || savingKey === 'simulate-year'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingKey === 'simulate-year' ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
                  Simuler la cloture
                </button>
                <button
                  onClick={closeYear}
                  disabled={!allSemestersClosed || !simulationIsCurrent || savingKey === 'close-year'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingKey === 'close-year' ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
                  Confirmer la cloture
                </button>
                {!simulationIsCurrent ? (
                  <p className="text-xs font-medium text-amber-700">
                    Lancez une simulation pour ce perimetre avant confirmation.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </section>

      {simulationIsCurrent && simulation ? (
        <section className="rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="flex items-center gap-2 font-bold text-gray-900">
              <ShieldCheck size={18} className="text-indigo-600" /> Rapport de simulation
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Aucun changement n'est applique tant que la cloture n'est pas confirmee.
            </p>
          </div>
          <div className="grid gap-3 p-5 md:grid-cols-5">
            <Metric label="Total" value={simulation.total} />
            <Metric label="Valides auto" value={simulation.autoValidated} tone="emerald" />
            <Metric label="A deliberer" value={simulation.pending} tone="amber" />
            <Metric label="Promus" value={simulation.promoted} tone="indigo" />
            <Metric label="Diplomes" value={simulation.graduated} tone="emerald" />
          </div>
          <div className="max-h-[420px] overflow-auto border-t border-gray-100">
            <table className="w-full min-w-[980px] text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-400">
                <tr>
                  <th className="px-5 py-3">Etudiant</th>
                  <th className="px-5 py-3">Moyenne</th>
                  <th className="px-5 py-3">Modules non valides</th>
                  <th className="px-5 py-3">Statut</th>
                  <th className="px-5 py-3">Routage prevu</th>
                  <th className="px-5 py-3">Motif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {simulation.rows.map((row) => (
                  <tr key={row.etudiant_id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{`${row.prenom || ''} ${row.nom || ''}`.trim() || `Etudiant #${row.etudiant_id}`}</p>
                    </td>
                    <td className="px-5 py-3 font-semibold text-gray-800">{Number(row.moyenne_annuelle || 0).toFixed(2)}</td>
                    <td className="px-5 py-3 text-gray-600">{row.failed_modules_count}/{row.total_modules}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${statusClass(row.status)}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-semibold text-gray-700">{decisionLabel(row.decision)}</td>
                    <td className="px-5 py-3 text-xs text-gray-500">{row.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
        </>
      ) : null}



    </div>
  );
};

const Metric = ({ label, value, suffix = '', tone = 'gray' }: { label: string; value: number; suffix?: string; tone?: 'gray' | 'emerald' | 'amber' | 'indigo' }) => {
  const tones: Record<string, string> = {
    gray: 'text-gray-900 bg-gray-50 border-gray-100',
    emerald: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    amber: 'text-amber-700 bg-amber-50 border-amber-100',
    indigo: 'text-indigo-700 bg-indigo-50 border-indigo-100',
  };
  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <p className="text-xs font-bold uppercase opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}{suffix}</p>
    </div>
  );
};

export default AcademicClosurePage;
