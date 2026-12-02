import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Eye, Loader2, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

const semesters = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
const toArray = (value: any) => (Array.isArray(value) ? value : (value?.data || []));

const teacherName = (entry: any) => {
  const person = entry.prof?.personne || {};
  return [person.prenom, person.nom].filter(Boolean).join(' ') || '-';
};

const formatDate = (value?: string) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('fr-FR');
};

const CahiersTextesView: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [activeYear, setActiveYear] = useState<any | null>(null);
  const [search, setSearch] = useState('');
  const [filiereId, setFiliereId] = useState('');
  const [semestre, setSemestre] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;
    setSearch('');
    setFiliereId('');
    setSemestre('');

    const bootstrap = async () => {
      try {
        setLoading(true);
        const [yearsRes, filieresRes] = await Promise.all([
          api.getAnneesUniversitaires(),
          api.getFilieres({ limit: 500, ...(ecoleId ? { ecoleId } : {}) }),
        ]);
        if (!mounted) return;

        const years = toArray(yearsRes);
        const year = years.find((item: any) => item.est_active) || years[0] || null;
        setActiveYear(year);
        setFilieres(toArray(filieresRes));

        const cahiers = await api.getCahiersTextes({
          ...(ecoleId ? { ecoleId } : {}),
          ...(year?.id_annee ? { anneeId: year.id_annee } : {}),
        });
        if (mounted) setEntries(toArray(cahiers));
      } catch (err) {
        console.error('Failed to fetch cahiers de textes:', err);
        if (mounted) setEntries([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [ecoleId]);

  const resetFilters = () => {
    setSearch('');
    setFiliereId('');
    setSemestre('');
  };

  useEffect(() => {
    let mounted = true;

    const fetchEntries = async () => {
      if (!activeYear) return;
      try {
        setLoading(true);
        const cahiers = await api.getCahiersTextes({
          ...(ecoleId ? { ecoleId } : {}),
          anneeId: activeYear.id_annee,
          ...(filiereId ? { filiereId: Number(filiereId) } : {}),
          ...(semestre ? { semestre } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        });
        if (mounted) setEntries(toArray(cahiers));
      } catch (err) {
        console.error('Failed to fetch filtered cahiers:', err);
        if (mounted) setEntries([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    const timeout = window.setTimeout(fetchEntries, 250);
    return () => {
      mounted = false;
      window.clearTimeout(timeout);
    };
  }, [activeYear, ecoleId, filiereId, semestre, search]);

  const stats = useMemo(() => {
    return {
      total: entries.length,
      profs: new Set(entries.map((entry) => entry.prof_id)).size,
      filieres: new Set(entries.map((entry) => entry.filiere_id)).size,
    };
  }, [entries]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Cahiers de textes</h1>
        <p className="text-sm text-gray-500 mt-1">
          Suivi des seances renseignees par les professeurs pour {user?.ecole?.nom || 'votre ecole'}.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Seances renseignees" value={stats.total} />
        <StatCard label="Professeurs actifs" value={stats.profs} />
        <StatCard label="Filieres couvertes" value={stats.filieres} />
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher prof, module, element..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={filiereId}
          onChange={(event) => setFiliereId(event.target.value)}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Toutes les filieres</option>
          {filieres.map((filiere) => (
            <option key={filiere.id_filiere} value={filiere.id_filiere}>{filiere.nom}</option>
          ))}
        </select>
        <select
          value={semestre}
          onChange={(event) => setSemestre(event.target.value)}
          className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Tous les semestres</option>
          {semesters.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        {(search || filiereId || semestre) && (
          <button
            type="button"
            onClick={resetFilters}
            className="px-3 py-2 text-sm font-medium text-indigo-600 border border-indigo-100 rounded-lg hover:bg-indigo-50"
          >
            Reinitialiser
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {['Date', 'Professeur', 'Filiere', 'Semestre', 'Module / Element', 'Duree', 'Activites', ''].map((header) => (
                <th key={header} className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-gray-400">
                  <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
                  Chargement des cahiers de textes...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-gray-400 text-sm">Aucune seance trouvee.</td>
              </tr>
            ) : entries.map((entry) => (
              <tr key={entry.id_cahier} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(entry.date_seance)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                      {teacherName(entry).charAt(0)}
                    </div>
                    <span className="font-medium text-gray-900 whitespace-nowrap">{teacherName(entry)}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{entry.filiere?.nom || '-'}</td>
                <td className="px-4 py-3 text-gray-600">{entry.semestre}</td>
                <td className="px-4 py-3 text-gray-700">
                  <span className="font-medium">{entry.element?.module?.nom || '-'}</span>
                  <p className="text-xs text-gray-400">{entry.element?.nom || '-'}</p>
                </td>
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{entry.heure_debut} - {entry.heure_fin}</td>
                <td className="px-4 py-3 text-gray-500 max-w-[260px]">
                  <p className="truncate" title={entry.activites}>{entry.activites}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title="Voir detail"
                    onClick={() => setSelectedEntry(entry)}
                  >
                    <Eye size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={() => setSelectedEntry(null)}>
          <div className="bg-white rounded-xl shadow-xl border border-gray-100 max-w-2xl w-full p-6 space-y-4" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Detail du cahier de texte</h2>
                <p className="text-sm text-gray-500">{teacherName(selectedEntry)} - {formatDate(selectedEntry.date_seance)}</p>
              </div>
              <button className="text-gray-400 hover:text-gray-700" onClick={() => setSelectedEntry(null)}>Fermer</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <Info label="Filiere" value={selectedEntry.filiere?.nom} />
              <Info label="Semestre" value={selectedEntry.semestre} />
              <Info label="Module" value={selectedEntry.element?.module?.nom} />
              <Info label="Element" value={selectedEntry.element?.nom} />
              <Info label="Niveau" value={selectedEntry.niveau?.nom} />
              <Info label="Section / Groupe" value={[selectedEntry.section?.numero ? `Section ${selectedEntry.section.numero}` : '', selectedEntry.groupe?.numero ? `Groupe ${selectedEntry.groupe.numero}` : ''].filter(Boolean).join(' - ') || '-'} />
            </div>
            <div className="border-t border-gray-100 pt-4 space-y-3">
              <TextBlock label="Activites de la seance" value={selectedEntry.activites} />
              <TextBlock label="Objectifs pedagogiques" value={selectedEntry.objectifs} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value }: { label: string; value: number }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center gap-3">
    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
      <BookOpen size={20} />
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  </div>
);

const Info = ({ label, value }: { label: string; value?: string }) => (
  <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
    <p className="text-xs font-semibold uppercase text-gray-400">{label}</p>
    <p className="font-medium text-gray-900 mt-1">{value || '-'}</p>
  </div>
);

const TextBlock = ({ label, value }: { label: string; value?: string }) => (
  <div>
    <p className="text-xs font-semibold uppercase text-gray-400 mb-1">{label}</p>
    <p className="text-sm text-gray-700 whitespace-pre-wrap">{value || '-'}</p>
  </div>
);

export default CahiersTextesView;
