import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, ChevronDown, ChevronRight, Layers, Loader2, Save, Search, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

type CapacitySection = {
  id_section: number;
  numero: number;
  capacite_max: number | null;
  inscrits: number;
  places_restantes: number | null;
};

type CapacityLevel = {
  niveau: { id_niveau: number; code: string; nom: string };
  capacite_max: number | null;
  capacite_sections: number;
  inscrits: number;
  places_restantes: number | null;
  repartition_complete: boolean;
  sections: CapacitySection[];
};

type FiliereCapacity = {
  id_filiere: number;
  nom: string;
  code: string;
  type: string;
  capacite_max: number | null;
  capacite_niveaux: number;
  capacite_sections: number;
  inscrits: number;
  places_restantes: number | null;
  taux_remplissage: number | null;
  departement?: { nom?: string; code?: string };
  niveaux: CapacityLevel[];
};

const FiliereCapacities: React.FC = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<FiliereCapacity[]>([]);
  const [activeYear, setActiveYear] = useState('');
  const [activeYearId, setActiveYearId] = useState<number | null>(null);
  const [levelDrafts, setLevelDrafts] = useState<Record<string, string>>({});
  const [sectionCapacityDrafts, setSectionCapacityDrafts] = useState<Record<number, string>>({});
  const [newSectionDrafts, setNewSectionDrafts] = useState<Record<string, { numero: string; capacite_max: string }>>({});
  const [savingLevelKey, setSavingLevelKey] = useState<string | null>(null);
  const [savingSectionId, setSavingSectionId] = useState<number | null>(null);
  const [deletingSectionId, setDeletingSectionId] = useState<number | null>(null);
  const [creatingSectionKey, setCreatingSectionKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [expandedFiliereId, setExpandedFiliereId] = useState<number | null>(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    fetchCapacities();
  }, [user?.ecole_id]);

  const fetchCapacities = async () => {
    const preserveScroll = hasLoadedRef.current;
    const scrollTop = preserveScroll ? window.scrollY : 0;
    try {
      if (!preserveScroll) setLoading(true);
      setError('');
      const response = await api.getFiliereCapacities({
        ...(user?.ecole_id ? { ecoleId: user.ecole_id } : {}),
      });
      const nextRows = response.data || [];
      setRows(nextRows);
      setExpandedFiliereId((current) =>
        current && nextRows.some((filiere: FiliereCapacity) => filiere.id_filiere === current) ? current : null,
      );
      setActiveYear(response.activeYear?.libelle || '');
      setActiveYearId(response.activeYear?.id_annee || null);
      setLevelDrafts(
        Object.fromEntries(
          nextRows.flatMap((filiere: FiliereCapacity) =>
            filiere.niveaux.map((level) => [levelKey(filiere.id_filiere, level.niveau.id_niveau), level.capacite_max?.toString() || '']),
          ),
        ),
      );
      setSectionCapacityDrafts(
        Object.fromEntries(
          nextRows.flatMap((filiere: FiliereCapacity) =>
            filiere.niveaux.flatMap((level) =>
              level.sections.map((section) => [section.id_section, section.capacite_max?.toString() || '']),
            ),
          ),
        ),
      );
      setNewSectionDrafts((prev) => ({
        ...Object.fromEntries(
          nextRows.flatMap((filiere: FiliereCapacity) =>
            filiere.niveaux.map((level) => {
              const key = levelKey(filiere.id_filiere, level.niveau.id_niveau);
              return [key, prev[key] || { numero: nextSectionNumber(level).toString(), capacite_max: '' }];
            }),
          ),
        ),
      }));
    } catch (err) {
      console.error('Failed to fetch capacities:', err);
      setError("Impossible de charger les capacites des niveaux.");
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
      if (preserveScroll) {
        window.requestAnimationFrame(() => window.scrollTo({ top: scrollTop, behavior: 'auto' }));
      }
    }
  };

  const filteredRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return rows;
    return rows.filter((row) =>
      [row.nom, row.code, row.type, row.departement?.nom]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalized)),
    );
  }, [rows, query]);

  const toggleFiliere = (filiereId: number) => {
    setExpandedFiliereId((current) => (current === filiereId ? null : filiereId));
  };

  const saveLevelCapacity = async (filiere: FiliereCapacity, level: CapacityLevel) => {
    if (!activeYearId) {
      alert("Aucune annee universitaire active n'est disponible.");
      return;
    }

    const key = levelKey(filiere.id_filiere, level.niveau.id_niveau);
    const value = Number(levelDrafts[key]);
    if (!Number.isInteger(value) || value < 1) {
      alert('Veuillez saisir une capacite de niveau positive.');
      return;
    }

    if (value < level.capacite_sections) {
      alert(`La capacite du niveau ne peut pas etre inferieure au total des sections (${level.capacite_sections}).`);
      return;
    }

    if (value < level.inscrits) {
      alert(`La capacite du niveau ne peut pas etre inferieure aux places deja reservees (${level.inscrits}).`);
      return;
    }

    try {
      setSavingLevelKey(key);
      await api.updateNiveauCapacity(filiere.id_filiere, level.niveau.id_niveau, {
        annee_id: activeYearId,
        capacite_max: value,
      });
      await fetchCapacities();
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'enregistrement de la capacite du niveau.");
    } finally {
      setSavingLevelKey(null);
    }
  };

  const saveSectionCapacity = async (level: CapacityLevel, section: CapacitySection) => {
    const value = Number(sectionCapacityDrafts[section.id_section]);
    const otherSectionsTotal = level.sections
      .filter((item) => item.id_section !== section.id_section)
      .reduce((sum, item) => sum + (item.capacite_max || 0), 0);

    if (!Number.isInteger(value) || value < 1) {
      alert('Veuillez saisir une capacite de section positive.');
      return;
    }

    if (value < section.inscrits) {
      alert(`La capacite de la section ne peut pas etre inferieure aux etudiants deja affectes (${section.inscrits}).`);
      return;
    }

    const placesToTransfer = level.capacite_max
      ? Math.max(otherSectionsTotal + value - level.capacite_max, 0)
      : 0;
    if (placesToTransfer > 0 && !window.confirm(
      `${placesToTransfer} place(s) seront retirees automatiquement des autres sections disponibles. Continuer ?`,
    )) {
      return;
    }

    try {
      setSavingSectionId(section.id_section);
      await api.updateSection(section.id_section, { capacite_max: value });
      await fetchCapacities();
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'enregistrement de la capacite de section.");
    } finally {
      setSavingSectionId(null);
    }
  };

  const deleteSection = async (section: CapacitySection) => {
    if (section.inscrits > 0) {
      alert(`La section contient ${section.inscrits} etudiant(s). Reaffectez-les avant de la supprimer.`);
      return;
    }
    if (!window.confirm(`Supprimer definitivement la Section ${section.numero} ?`)) return;

    try {
      setDeletingSectionId(section.id_section);
      await api.deleteSection(section.id_section);
      await fetchCapacities();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la suppression de la section.');
    } finally {
      setDeletingSectionId(null);
    }
  };

  const createSection = async (filiere: FiliereCapacity, level: CapacityLevel) => {
    if (!activeYearId) {
      alert("Aucune annee universitaire active n'est disponible.");
      return;
    }

    const key = levelKey(filiere.id_filiere, level.niveau.id_niveau);
    const draft = newSectionDrafts[key] || { numero: '', capacite_max: '' };
    const numero = Number(draft.numero);
    const capacity = Number(draft.capacite_max);

    if (!level.capacite_max) {
      alert("Veuillez d'abord definir la capacite maximale du niveau.");
      return;
    }

    if (!Number.isInteger(numero) || numero < 1 || !Number.isInteger(capacity) || capacity < 1) {
      alert('Veuillez saisir un numero et une capacite de section valides.');
      return;
    }

    if (level.capacite_sections + capacity > level.capacite_max) {
      alert(`Le total des sections (${level.capacite_sections + capacity}) depasse la capacite du niveau (${level.capacite_max}).`);
      return;
    }

    try {
      setCreatingSectionKey(key);
      await api.createSection({
        filiere_id: filiere.id_filiere,
        annee_id: activeYearId,
        niveau_id: level.niveau.id_niveau,
        numero,
        capacite_max: capacity,
      });
      setNewSectionDrafts((prev) => ({ ...prev, [key]: { numero: (nextSectionNumber(level) + 1).toString(), capacite_max: '' } }));
      await fetchCapacities();
    } catch (err: any) {
      alert(err.message || "Erreur lors de la creation de la section.");
    } finally {
      setCreatingSectionKey(null);
    }
  };

  const updateSectionDraft = (key: string, field: 'numero' | 'capacite_max', value: string) => {
    setNewSectionDrafts((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || { numero: '1', capacite_max: '' }), [field]: value },
    }));
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center text-gray-500">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-indigo-600" />
        <p>Chargement des capacites...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Capacites et sections</h1>
          <p className="mt-1 text-sm text-gray-500">
            Capacite definie par niveau, puis repartie dans les sections/classes{activeYear ? ` - ${activeYear}` : ''}.
          </p>
        </div>
        <button
          onClick={fetchCapacities}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:bg-gray-50"
        >
          <BarChart3 size={16} /> Actualiser
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm font-semibold text-red-700">
          <AlertTriangle size={18} /> {error}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
        <Search size={18} className="text-gray-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher une filiere, un code ou un departement"
          className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
        />
      </div>

      <div className="space-y-4">
        {filteredRows.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-400 shadow-sm">Aucune filiere trouvee.</div>
        ) : (
          filteredRows.map((filiere) => (
            <section key={filiere.id_filiere} className="rounded-xl border border-gray-100 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => toggleFiliere(filiere.id_filiere)}
                className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-gray-50 ${
                  expandedFiliereId === filiere.id_filiere ? 'border-b border-gray-100' : ''
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900">{filiere.nom}</h2>
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">{filiere.code}</span>
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">{formatType(filiere.type)}</span>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {filiere.departement?.nom || '-'} · {filiere.niveaux.length} niveaux · {filiere.inscrits} / {filiere.capacite_max ?? '-'} etudiants affectes
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-50 text-gray-500">
                  {expandedFiliereId === filiere.id_filiere ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </span>
              </button>

              {expandedFiliereId === filiere.id_filiere && (
              <div>
                <div className="divide-y divide-gray-100">
                {filiere.niveaux.map((level) => {
                  const key = levelKey(filiere.id_filiere, level.niveau.id_niveau);
                  const remainingToAllocate = level.capacite_max === null ? null : level.capacite_max - level.capacite_sections;

                  return (
                    <div key={key} className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {level.niveau.code} - {level.niveau.nom}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            Sections: {level.capacite_sections}/{level.capacite_max || '-'} places reparties · Etudiants: {level.inscrits}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            value={levelDrafts[key] ?? ''}
                            onChange={(event) => setLevelDrafts((prev) => ({ ...prev, [key]: event.target.value }))}
                            className="w-28 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                            placeholder="Capacite"
                          />
                          <button
                            disabled={savingLevelKey === key}
                            onClick={() => saveLevelCapacity(filiere, level)}
                            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {savingLevelKey === key ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                            Niveau
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
                        <div className="mb-3 flex flex-wrap gap-2 text-xs">
                          <span className={`rounded-full px-2 py-1 font-semibold ${level.repartition_complete ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {level.repartition_complete ? 'Repartition complete' : `Reste a repartir: ${remainingToAllocate ?? '-'}`}
                          </span>
                          <span className="rounded-full bg-white px-2 py-1 font-semibold text-gray-500">
                            Places restantes aux etudiants: {level.places_restantes ?? '-'}
                          </span>
                        </div>

                        <div className="grid gap-2 md:grid-cols-[100px_130px_auto]">
                          <input
                            type="number"
                            min={1}
                            value={newSectionDrafts[key]?.numero || nextSectionNumber(level).toString()}
                            onChange={(event) => updateSectionDraft(key, 'numero', event.target.value)}
                            className="rounded-md border border-gray-200 bg-white px-2 py-2 text-xs font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100"
                            placeholder="Section"
                          />
                          <input
                            type="number"
                            min={1}
                            value={newSectionDrafts[key]?.capacite_max || ''}
                            onChange={(event) => updateSectionDraft(key, 'capacite_max', event.target.value)}
                            className="rounded-md border border-gray-200 bg-white px-2 py-2 text-xs font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-indigo-100"
                            placeholder="Capacite classe"
                          />
                          <button
                            disabled={creatingSectionKey === key}
                            onClick={() => createSection(filiere, level)}
                            className="inline-flex items-center justify-center gap-1 rounded-md bg-white px-3 py-2 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {creatingSectionKey === key ? <Loader2 className="animate-spin" size={12} /> : <Layers size={12} />}
                            Ajouter section
                          </button>
                        </div>

                        <div className="mt-3 space-y-2">
                          {level.sections.length === 0 ? (
                            <p className="rounded-lg border border-gray-100 bg-white px-3 py-2 text-xs text-gray-400">Aucune section configuree pour ce niveau.</p>
                          ) : (
                            level.sections.map((section) => (
                              <div key={section.id_section} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2 text-xs text-gray-500">
                                <span className="font-semibold text-gray-700">Section {section.numero}</span>
                                <span>{section.inscrits} inscrits</span>
                                <span>Restantes: {section.places_restantes ?? '-'}</span>
                                <label className="ml-auto flex items-center gap-1 font-semibold text-gray-600">
                                  Capacite classe
                                  <input
                                    type="number"
                                    min={1}
                                    value={sectionCapacityDrafts[section.id_section] ?? ''}
                                    onChange={(event) => setSectionCapacityDrafts((prev) => ({ ...prev, [section.id_section]: event.target.value }))}
                                    className="w-20 rounded-md border border-gray-200 px-2 py-1 text-xs font-semibold text-gray-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                                    placeholder="-"
                                  />
                                </label>
                                <button
                                  disabled={savingSectionId === section.id_section || deletingSectionId === section.id_section}
                                  onClick={() => saveSectionCapacity(level, section)}
                                  className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {savingSectionId === section.id_section ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />}
                                  OK
                                </button>
                                <button
                                  type="button"
                                  disabled={savingSectionId === section.id_section || deletingSectionId === section.id_section}
                                  onClick={() => deleteSection(section)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-red-100 bg-white text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                                  title={`Supprimer la Section ${section.numero}`}
                                  aria-label={`Supprimer la Section ${section.numero}`}
                                >
                                  {deletingSectionId === section.id_section ? <Loader2 className="animate-spin" size={13} /> : <Trash2 size={13} />}
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
              )}
            </section>
          ))
        )}
      </div>
    </div>
  );
};





const levelKey = (filiereId: number, niveauId: number) => `${filiereId}:${niveauId}`;
const nextSectionNumber = (level: CapacityLevel) => level.sections.reduce((max, section) => Math.max(max, section.numero || 0), 0) + 1;

const formatType = (type: string) => {
  switch (type) {
    case 'CYCLE_INGENIEUR':
      return 'Cycle ingenieur';
    case 'LICENCE':
      return 'Licence';
    case 'MASTER':
      return 'Master';
    case 'PREPA':
      return 'Prepa';
    default:
      return type;
  }
};

export default FiliereCapacities;
