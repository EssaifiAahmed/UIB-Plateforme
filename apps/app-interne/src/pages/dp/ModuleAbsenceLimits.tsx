import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Loader2, Save, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';
import { useAuth } from '../../context/AuthContext';

type AbsenceLimitRow = {
  filiere_id: number;
  module_id: number;
  annee_id: number;
  semestre: string;
  max_absences: number;
  updated_at?: string | null;
  annee?: { id_annee: number; libelle?: string };
  filiere?: { id_filiere: number; nom?: string; code?: string; type?: string };
  module?: { id_module: number; nom?: string; code?: string };
};

const semesters = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];

const toArray = (value: any) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const rowKey = (row: AbsenceLimitRow) => `${row.filiere_id}-${row.module_id}-${row.annee_id}`;

const formatUpdatedAt = (value?: string | null) => {
  if (!value) return 'Jamais configure';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Configure';
  return date.toLocaleDateString('fr-FR');
};

const ModuleAbsenceLimits: React.FC = () => {
  const { user } = useAuth();
  const [annees, setAnnees] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [rows, setRows] = useState<AbsenceLimitRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [selectedYearId, setSelectedYearId] = useState('');
  const [selectedFiliereId, setSelectedFiliereId] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      setError('');
      try {
        const [anneesRes, filieresRes] = await Promise.all([
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
          api.getFilieres({ limit: 500, ...(user?.ecole_id ? { ecoleId: user.ecole_id } : {}) }).catch(() => ({ data: [] })),
        ]);
        const loadedYears = toArray(anneesRes);
        const activeYearId = detectAcademicYear(loadedYears) || loadedYears[0]?.id_annee || '';
        setAnnees(loadedYears);
        setFilieres(toArray(filieresRes));
        setSelectedYearId(activeYearId ? String(activeYearId) : '');
      } catch (err) {
        console.error('Failed to load absence limit filters:', err);
        setError("Impossible de charger les filtres des seuils d'absence.");
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [user?.ecole_id]);

  useEffect(() => {
    if (!selectedYearId) {
      setRows([]);
      setDrafts({});
      return;
    }

    fetchRows();
  }, [selectedYearId, selectedFiliereId, user?.ecole_id]);

  const buildRowsFromPlanEtudes = async () => {
    const targetFilieres = selectedFiliereId
      ? filieres.filter((filiere) => Number(filiere.id_filiere) === Number(selectedFiliereId))
      : filieres;

    const planGroups = await Promise.all(
      targetFilieres.map(async (filiere) => {
        const plans = await api.getPlanEtudes(Number(filiere.id_filiere), Number(selectedYearId)).catch(() => []);
        return toArray(plans).map((plan: any) => ({
          filiere_id: Number(filiere.id_filiere),
          module_id: Number(plan.module_id || plan.module?.id_module),
          annee_id: Number(selectedYearId),
          semestre: String(plan.semestre || ''),
          max_absences: 0,
          updated_at: null,
          annee: annees.find((annee) => Number(annee.id_annee) === Number(selectedYearId)),
          filiere,
          module: plan.module || {
            id_module: plan.module_id,
            nom: `Module ${plan.module_id}`,
            code: '',
          },
        }));
      }),
    );

    return planGroups.flat().filter((row) => Number.isFinite(row.module_id));
  };

  const fetchRows = async () => {
    try {
      setLoading(true);
      setError('');
      let nextRows: AbsenceLimitRow[] = [];
      try {
        const response = await api.getModuleAbsenceLimits({
          anneeId: Number(selectedYearId),
          ...(selectedFiliereId ? { filiereId: Number(selectedFiliereId) } : {}),
          ...(user?.ecole_id ? { ecoleId: user.ecole_id } : {}),
        });
        nextRows = toArray(response);
      } catch (err) {
        console.warn('Module absence limits endpoint unavailable, loading study plan fallback:', err);
        nextRows = await buildRowsFromPlanEtudes();
      }
      setRows(nextRows);
      setDrafts(Object.fromEntries(nextRows.map((row: AbsenceLimitRow) => [rowKey(row), String(row.max_absences ?? 0)])));
    } catch (err) {
      console.error('Failed to fetch module absence limits:', err);
      setError("Impossible de charger les seuils d'absence des modules.");
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSemester = !selectedSemester || String(row.semestre || '').toUpperCase() === selectedSemester;
      const haystack = [
        row.filiere?.nom,
        row.filiere?.code,
        row.filiere?.type,
        row.module?.nom,
        row.module?.code,
        row.semestre,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesSemester && (!normalized || haystack.includes(normalized));
    });
  }, [rows, selectedSemester, query]);

  const configuredRows = useMemo(
    () => rows.filter((row) => Number(row.max_absences || 0) > 0).length,
    [rows],
  );

  const averageLimit = useMemo(() => {
    if (!rows.length) return 0;
    const total = rows.reduce((sum, row) => sum + Number(row.max_absences || 0), 0);
    return Math.round((total / rows.length) * 10) / 10;
  }, [rows]);

  const saveRow = async (row: AbsenceLimitRow) => {
    const key = rowKey(row);
    const value = Number(drafts[key]);
    if (!Number.isInteger(value) || value < 0) {
      alert("Le nombre d'absences doit etre un entier positif.");
      return;
    }

    try {
      setSavingKey(key);
      setError('');
      const updated = await api.updateModuleAbsenceLimit({
        annee_id: row.annee_id,
        filiere_id: row.filiere_id,
        module_id: row.module_id,
        max_absences: value,
      });
      setRows((current) =>
        current.map((item) =>
          rowKey(item) === key
            ? { ...item, max_absences: updated.max_absences, updated_at: updated.updated_at || new Date().toISOString() }
            : item,
        ),
      );
    } catch (err: any) {
      console.error('Failed to save module absence limit:', err);
      alert(err?.message || "Erreur lors de l'enregistrement du seuil.");
    } finally {
      setSavingKey(null);
    }
  };

  if (loading && !rows.length && !annees.length) {
    return (
      <div className="min-h-screen bg-[#f7f9fc] p-8">
        <div className="flex items-center gap-3 text-[#4f6680]">
          <Loader2 className="animate-spin" size={20} />
          Chargement des seuils d'absence...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f9fc] p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#001f3f]">Seuils d'absences par module</h1>
          <p className="mt-2 text-[#4f6680]">
            Definissez le nombre maximal d'absences tolerees pour chaque module du plan d'etudes.
          </p>
        </div>
        <button
          onClick={fetchRows}
          className="rounded-lg border border-[#d7e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#001f3f] shadow-sm hover:bg-[#eef5ff]"
        >
          Actualiser
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      <div className="mb-6 rounded-xl border border-[#d7e2ee] bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#001f3f]">
          <SlidersHorizontal size={18} />
          Filtres pedagogiques
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-bold uppercase tracking-wide text-[#5b6f86]">
            Annee universitaire
            <select
              value={selectedYearId}
              onChange={(event) => setSelectedYearId(event.target.value)}
              className="mt-2 w-full rounded-lg border border-[#cddbeb] bg-white px-3 py-2 text-sm normal-case tracking-normal text-[#001f3f] outline-none focus:border-[#0066b3]"
            >
              {annees.map((annee) => (
                <option key={annee.id_annee} value={annee.id_annee}>
                  {annee.libelle || annee.annee || annee.id_annee}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-wide text-[#5b6f86]">
            Filiere
            <select
              value={selectedFiliereId}
              onChange={(event) => setSelectedFiliereId(event.target.value)}
              className="mt-2 w-full rounded-lg border border-[#cddbeb] bg-white px-3 py-2 text-sm normal-case tracking-normal text-[#001f3f] outline-none focus:border-[#0066b3]"
            >
              <option value="">Toutes les filieres</option>
              {filieres.map((filiere) => (
                <option key={filiere.id_filiere} value={filiere.id_filiere}>
                  {filiere.nom}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-wide text-[#5b6f86]">
            Semestre
            <select
              value={selectedSemester}
              onChange={(event) => setSelectedSemester(event.target.value)}
              className="mt-2 w-full rounded-lg border border-[#cddbeb] bg-white px-3 py-2 text-sm normal-case tracking-normal text-[#001f3f] outline-none focus:border-[#0066b3]"
            >
              <option value="">Tous les semestres</option>
              {semesters.map((semester) => (
                <option key={semester} value={semester}>
                  {semester}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-wide text-[#5b6f86]">
            Recherche
            <div className="relative mt-2">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8aa0b8]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Module, filiere..."
                className="w-full rounded-lg border border-[#cddbeb] bg-white py-2 pl-9 pr-3 text-sm normal-case tracking-normal text-[#001f3f] outline-none focus:border-[#0066b3]"
              />
            </div>
          </label>
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#d7e2ee] bg-white p-5 shadow-sm">
          <div className="text-3xl font-bold text-[#001f3f]">{rows.length}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wide text-[#4f6680]">Modules planifies</div>
        </div>
        <div className="rounded-xl border border-[#d7e2ee] bg-white p-5 shadow-sm">
          <div className="text-3xl font-bold text-[#008a5b]">{configuredRows}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wide text-[#4f6680]">Modules configures</div>
        </div>
        <div className="rounded-xl border border-[#d7e2ee] bg-white p-5 shadow-sm">
          <div className="text-3xl font-bold text-[#001f3f]">{averageLimit}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wide text-[#4f6680]">Seuil moyen</div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#d7e2ee] bg-white shadow-sm">
        <div className="border-b border-[#edf2f7] px-5 py-4">
          <h2 className="text-lg font-bold text-[#001f3f]">Configuration des modules</h2>
          <p className="text-sm text-[#4f6680]">{filteredRows.length} module(s) affiche(s)</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#f4f8fc] text-xs uppercase tracking-wide text-[#5b6f86]">
              <tr>
                <th className="px-5 py-3">Filiere</th>
                <th className="px-5 py-3">Semestre</th>
                <th className="px-5 py-3">Module</th>
                <th className="px-5 py-3">Absences max</th>
                <th className="px-5 py-3">Derniere maj</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f7]">
              {filteredRows.map((row) => {
                const key = rowKey(row);
                const isSaving = savingKey === key;
                return (
                  <tr key={key} className="hover:bg-[#fbfdff]">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#001f3f]">{row.filiere?.nom || '-'}</div>
                      <div className="text-xs text-[#5b6f86]">{row.filiere?.code || row.filiere?.type || '-'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-[#eaf2ff] px-3 py-1 text-xs font-bold text-[#0066b3]">
                        {row.semestre}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#001f3f]">{row.module?.nom || '-'}</div>
                      <div className="text-xs text-[#5b6f86]">{row.module?.code || '-'}</div>
                    </td>
                    <td className="px-5 py-4">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={drafts[key] ?? '0'}
                        onChange={(event) => setDrafts((current) => ({ ...current, [key]: event.target.value }))}
                        className="w-28 rounded-lg border border-[#cddbeb] px-3 py-2 text-center font-semibold text-[#001f3f] outline-none focus:border-[#0066b3]"
                      />
                    </td>
                    <td className="px-5 py-4 text-[#4f6680]">{formatUpdatedAt(row.updated_at)}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => saveRow(row)}
                        disabled={isSaving}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0066b3] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#005491] disabled:cursor-not-allowed disabled:bg-[#8aa0b8]"
                      >
                        {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                        Enregistrer
                      </button>
                    </td>
                  </tr>
                );
              })}

              {!filteredRows.length && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[#5b6f86]">
                    Aucun module planifie pour ce perimetre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ModuleAbsenceLimits;
