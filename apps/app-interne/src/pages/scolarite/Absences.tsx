import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarX, Filter, Loader2, Search, UserCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';

const formatDate = (value?: string) => (value ? new Date(value).toLocaleDateString('fr-FR') : '-');
const formationTypes = [
  { value: 'PREPA', label: 'Classe preparatoire' },
  { value: 'LICENCE', label: 'Licence' },
  { value: 'MASTER', label: 'Master' },
  { value: 'CYCLE_INGENIEUR', label: 'Cycle ingenieur' },
];

const AbsencesPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [absences, setAbsences] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [niveaux, setNiveaux] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedYearId, setSelectedYearId] = useState('');
  const [selectedFormationType, setSelectedFormationType] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;
  const agentSchoolName = user?.ecole?.nom || 'Ma Scolarite';

  useEffect(() => {
    const loadFilters = async () => {
      const [filiereData, niveauData, yearsData] = await Promise.all([
        api.getFilieres({ ecoleId: agentSchoolId }).catch(() => []),
        api.getNiveauxEtude().catch(() => []),
        api.getAnneesUniversitaires().catch(() => ({ data: [] })),
      ]);
      const years = Array.isArray(yearsData) ? yearsData : (yearsData.data || []);
      setFilieres(Array.isArray(filiereData) ? filiereData : (filiereData.data || []));
      setNiveaux(Array.isArray(niveauData) ? niveauData : (niveauData.data || []));
      setAcademicYears(years);
      const detectedId = detectAcademicYear(years);
      setSelectedYearId(detectedId ? String(detectedId) : '');
    };
    loadFilters();
  }, [agentSchoolId]);

  useEffect(() => {
    const loadSections = async () => {
      const params: any = {};
      if (selectedFiliere) params.filiereId = Number(selectedFiliere);
      if (selectedNiveau) params.niveauId = Number(selectedNiveau);
      if (selectedYearId) params.anneeId = Number(selectedYearId);
      const data = await api.getSections(params).catch(() => []);
      setSections(Array.isArray(data) ? data : (data.data || []));
    };
    loadSections();
  }, [selectedFiliere, selectedNiveau, selectedYearId]);

  const fetchAbsences = async () => {
    try {
      setLoading(true);
      const data = await api.getAbsences({
        limit: 500,
        ...(agentSchoolId ? { ecoleId: Number(agentSchoolId) } : {}),
        ...(agentCampusId ? { campusId: Number(agentCampusId) } : {}),
        ...(selectedYearId ? { anneeId: Number(selectedYearId) } : {}),
        ...(selectedFormationType ? { formationType: selectedFormationType } : {}),
        ...(selectedFiliere ? { filiereId: Number(selectedFiliere) } : {}),
        ...(selectedNiveau ? { niveauId: Number(selectedNiveau) } : {}),
        ...(selectedSection ? { sectionId: Number(selectedSection) } : {}),
      });
      setAbsences(Array.isArray(data) ? data : (data.data || []));
    } catch (error) {
      console.error('Failed to fetch absences:', error);
      setAbsences([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAbsences();
  }, [agentSchoolId, agentCampusId, selectedYearId, selectedFormationType, selectedFiliere, selectedNiveau, selectedSection]);

  const updateJustification = async (absence: any, nextValue: boolean) => {
    if (isHistoricalYear) return;
    const id = Number(absence.id_absence);
    if (!Number.isFinite(id)) return;

    const actionLabel = nextValue ? 'justifier cette absence' : 'remettre cette absence en non justifiee';
    if (!window.confirm(`Voulez-vous ${actionLabel} ?`)) return;

    try {
      setUpdatingId(id);
      const updated = await api.updateAbsence(id, {
        est_justifiee: nextValue,
        motif: absence.motif || (nextValue ? 'Justifiee par la scolarite' : 'Absence non justifiee'),
      });
      setAbsences((current) =>
        current.map((item) =>
          Number(item.id_absence) === id
            ? {
                ...item,
                ...updated,
                etudiant: item.etudiant,
                element: item.element,
                seance: item.seance,
                module_absence_limit: item.module_absence_limit,
                module_absence_count: item.module_absence_count,
                module_absence_remaining: item.module_absence_remaining,
                module_absence_at_limit: item.module_absence_at_limit,
                module_absence_exceeded: item.module_absence_exceeded,
              }
            : item,
        ),
      );
    } catch (error: any) {
      console.error('Failed to update absence justification:', error);
      alert(error?.message || "Impossible de mettre a jour la justification de l'absence.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredAbsences = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return absences;
    return absences.filter((absence) => {
      const person = absence.etudiant?.personne || {};
      const inscription = absence.etudiant?.inscriptions?.[0] || {};
      const haystack = [
        person.prenom,
        person.nom,
        absence.etudiant?.code_apogee,
        inscription.filiere?.nom,
        inscription.niveau?.nom,
        absence.element?.nom,
      ].join(' ').toLowerCase();
      return haystack.includes(term);
    });
  }, [absences, search]);

  const unjustifiedCount = absences.filter((absence) => !absence.est_justifiee).length;
  const exceededCount = absences.filter((absence) => absence.module_absence_exceeded).length;
  const selectedYear = academicYears.find((year) => String(year.id_annee) === selectedYearId);
  const isHistoricalYear = selectedYear ? !selectedYear.est_active : false;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gestion des Absences</h1>
          <p className="text-sm text-slate-500 mt-1">
            Consultez les absences saisies par les professeurs pour {agentSchoolName}.
          </p>
        </div>
        <button onClick={fetchAbsences} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
          <Filter size={16} /> Actualiser
        </button>
      </header>

      {isHistoricalYear && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          Historique en lecture seule pour l'annee {selectedYear?.libelle}.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Absences</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{absences.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Non justifiees</p>
          <p className="mt-2 text-3xl font-bold text-amber-700">{unjustifiedCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase text-slate-400">Seuils depasses</p>
          <p className="mt-2 text-3xl font-bold text-red-700">{exceededCount}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-3 xl:grid-cols-[1.4fr_0.9fr_1fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher etudiant, module..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select value={selectedYearId} onChange={(event) => setSelectedYearId(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {academicYears.map((year) => <option key={year.id_annee} value={year.id_annee}>{year.libelle}{year.est_active ? ' - active' : ''}</option>)}
          </select>
          <select value={selectedFormationType} onChange={(event) => { setSelectedFormationType(event.target.value); setSelectedFiliere(''); setSelectedSection(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">Tous les types</option>
            {formationTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          <select value={selectedFiliere} onChange={(event) => { setSelectedFiliere(event.target.value); setSelectedSection(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">Toutes les filieres</option>
            {filieres
              .filter((filiere) => !selectedFormationType || filiere.type === selectedFormationType)
              .map((filiere) => <option key={filiere.id_filiere} value={filiere.id_filiere}>{filiere.nom}</option>)}
          </select>
          <select value={selectedNiveau} onChange={(event) => { setSelectedNiveau(event.target.value); setSelectedSection(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">Tous les niveaux</option>
            {niveaux.map((niveau) => <option key={niveau.id_niveau} value={niveau.id_niveau}>{niveau.nom}</option>)}
          </select>
          <select value={selectedSection} onChange={(event) => setSelectedSection(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">Toutes les sections</option>
            {sections.map((section) => <option key={section.id_section} value={section.id_section}>Section {section.numero}</option>)}
          </select>
        </div>
      </div>

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3 text-left">Etudiant</th>
              <th className="px-5 py-3 text-left">Filiere / Niveau / Section</th>
              <th className="px-5 py-3 text-left">Element</th>
              <th className="px-5 py-3 text-left">Seuil module</th>
              <th className="px-5 py-3 text-left">Professeur</th>
              <th className="px-5 py-3 text-left">Date</th>
              <th className="px-5 py-3 text-left">Statut</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="px-5 py-10 text-center text-slate-400"><Loader2 className="mx-auto mb-2 animate-spin" /> Chargement...</td></tr>
            ) : filteredAbsences.length ? (
              filteredAbsences.map((absence) => {
                const person = absence.etudiant?.personne || {};
                const inscription = absence.etudiant?.inscriptions?.[0] || {};
                const profPerson = absence.seance?.affectation?.prof?.personne || {};
                const maxAbsences = absence.module_absence_limit;
                const count = absence.module_absence_count ?? 0;
                return (
                  <tr key={absence.id_absence} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{person.prenom} {person.nom}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      <p>{inscription.filiere?.nom || '-'}</p>
                      <p className="text-xs text-slate-400">{inscription.niveau?.nom || '-'} - Section {inscription.groupe?.section?.numero || '-'}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">
                      <p>{absence.element?.nom || '-'}</p>
                      <p className="text-xs text-slate-400">{absence.element?.module?.nom || '-'}</p>
                    </td>
                    <td className="px-5 py-3">
                      {typeof maxAbsences === 'number' ? (
                        <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                          absence.module_absence_exceeded
                            ? 'bg-red-50 text-red-700'
                            : absence.module_absence_at_limit
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {count} / {maxAbsences}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">Non configure</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{profPerson.prenom || profPerson.nom ? `${profPerson.prenom || ''} ${profPerson.nom || ''}`.trim() : '-'}</td>
                    <td className="px-5 py-3 text-slate-600">{formatDate(absence.date_absence)}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${absence.est_justifiee ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {absence.est_justifiee ? <UserCheck size={13} /> : <AlertCircle size={13} />}
                        {absence.est_justifiee ? 'Justifiee' : 'Non justifiee'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        disabled={isHistoricalYear || updatingId === Number(absence.id_absence)}
                        onClick={() => updateJustification(absence, !absence.est_justifiee)}
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                          absence.est_justifiee
                            ? 'border border-amber-200 bg-white text-amber-700 hover:bg-amber-50'
                            : 'border border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700'
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        {updatingId === Number(absence.id_absence) && <Loader2 size={13} className="animate-spin" />}
                        {absence.est_justifiee ? 'Remettre non justifiee' : 'Justifier'}
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr><td colSpan={8} className="px-5 py-12 text-center text-slate-400"><CalendarX className="mx-auto mb-2" /> Aucune absence trouvee.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export default AbsencesPage;
