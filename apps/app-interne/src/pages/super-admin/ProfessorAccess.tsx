import React, { useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, Loader2, Save, Search, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';

const professorName = (prof: any) => {
  const person = prof?.personne || {};
  return [person.prenom, person.nom].filter(Boolean).join(' ') || 'Professeur';
};

const campusLabel = (campus: any) => [campus?.nom, campus?.ville].filter(Boolean).join(' - ');

const schoolCampuses = (ecole: any) => (ecole?.campus || []).map((item: any) => item.campus || item).filter(Boolean);

const normalizeText = (value: any) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

const campusKey = (campus: any) => {
  const label = normalizeText([campus?.nom, campus?.ville].filter(Boolean).join(' '));
  if (label.includes('mohammedia')) return 'mohammedia';
  if (label.includes('essaouira')) return 'essaouira';
  if (label.includes('sidi') && label.includes('bennour')) return 'sidi-bennour';
  return label;
};

const schoolKey = (ecole: any) => {
  const name = normalizeText(ecole?.nom);
  if (name.includes('sante')) return 'sante';
  if (name.includes('environnement')) return 'environnement';
  if (name.includes('informatique') || name.includes('sciences informatiques')) return 'informatique';
  return name;
};

const ALLOWED_CAMPUSES_BY_SCHOOL: Record<string, string[]> = {
  sante: ['mohammedia', 'essaouira', 'sidi-bennour'],
  environnement: ['mohammedia'],
  informatique: ['mohammedia'],
};

const isSchoolAllowedOnCampus = (ecole: any, campus: any) => {
  const allowed = ALLOWED_CAMPUSES_BY_SCHOOL[schoolKey(ecole)];
  if (!allowed) return true;
  return allowed.includes(campusKey(campus));
};

const allowedCampusesForSchool = (ecole: any) => schoolCampuses(ecole).filter((campus: any) => isSchoolAllowedOnCampus(ecole, campus));

const uniqueCampuses = (ecoles: any[]) => {
  const map = new Map<string, any>();
  ecoles.flatMap(schoolCampuses).forEach((campus: any) => {
    if (campus?.id_campus) map.set(String(campus.id_campus), campus);
  });
  return Array.from(map.values());
};

const linkedFiliereIds = (prof: any): Set<string> => new Set<string>(
  (prof?.filieres || [])
    .map((item: any) => item.filiere?.id_filiere || item.filiere_id || item.id_filiere)
    .filter(Boolean)
    .map((id: any) => String(id)),
);

const ProfessorAccessPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [professeurs, setProfesseurs] = useState<any[]>([]);
  const [ecoles, setEcoles] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [selectedProfId, setSelectedProfId] = useState<number | null>(null);
  const [primarySchoolId, setPrimarySchoolId] = useState('');
  const [primaryCampusId, setPrimaryCampusId] = useState('');
  const [primaryStatus, setPrimaryStatus] = useState<'PERMANENT' | 'VACATAIRE'>('PERMANENT');
  const [selectedFiliereIds, setSelectedFiliereIds] = useState<Set<string>>(new Set());

  const loadData = async () => {
    setLoading(true);
    try {
      const [profRes, ecoleRes, filiereRes] = await Promise.all([
        api.getProfesseurs({ limit: 500 }),
        api.getEcoles({ limit: 100 }),
        api.getFilieres({ limit: 500 }),
      ]);
      const profList = profRes.data || profRes || [];
      setProfesseurs(profList);
      setEcoles(ecoleRes.data || ecoleRes || []);
      setFilieres(filiereRes.data || filiereRes || []);
      if (!selectedProfId && profList[0]?.id_prof) {
        setSelectedProfId(profList[0].id_prof);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData().catch((error) => {
      console.error('Failed to load professor access:', error);
      setLoading(false);
    });
  }, []);

  const selectedProf = useMemo(
    () => professeurs.find((prof) => Number(prof.id_prof) === Number(selectedProfId)),
    [professeurs, selectedProfId],
  );

  useEffect(() => {
    if (!selectedProf) return;
    setPrimarySchoolId(String(selectedProf.ecole_id || selectedProf.ecole?.id_ecole || ''));
    setPrimaryCampusId(String(selectedProf.campus_id || selectedProf.campus?.id_campus || ''));
    setPrimaryStatus(selectedProf.statut === 'VACATAIRE' ? 'VACATAIRE' : 'PERMANENT');
    setSelectedFiliereIds(linkedFiliereIds(selectedProf));
    setMessage('');
  }, [selectedProf?.id_prof]);

  const filteredProfesseurs = useMemo(() => {
    const term = search.trim().toLowerCase();
    return professeurs.filter((prof) => {
      const person = prof.personne || {};
      const haystack = [person.prenom, person.nom, person.email_academique, prof.ecole?.nom].join(' ').toLowerCase();
      return !term || haystack.includes(term);
    });
  }, [professeurs, search]);

  const selectedSchool = ecoles.find((ecole) => String(ecole.id_ecole) === primarySchoolId);
  const campusOptions = uniqueCampuses(ecoles);
  const schoolOptions = useMemo(
    () => primaryCampusId
      ? ecoles.filter((ecole) => schoolCampuses(ecole).some((campus: any) => String(campus.id_campus) === primaryCampusId && isSchoolAllowedOnCampus(ecole, campus)))
      : ecoles,
    [ecoles, primaryCampusId],
  );
  const filieresBySchool = useMemo(() => {
    return ecoles.map((ecole) => ({
      ecole,
      filieres: filieres.filter((filiere) => String(filiere.departement?.ecole_id || filiere.departement?.ecole?.id_ecole) === String(ecole.id_ecole)),
    }));
  }, [ecoles, filieres]);

  const toggleFiliere = (id: number) => {
    setSelectedFiliereIds((current) => {
      const next = new Set(current);
      const key = String(id);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedProf?.id_prof || !primarySchoolId) {
      setMessage('Selectionnez un professeur et une ecole principale.');
      return;
    }
    if (primaryCampusId && selectedSchool) {
      const selectedCampus = campusOptions.find((campus: any) => String(campus.id_campus) === primaryCampusId);
      if (selectedCampus && !isSchoolAllowedOnCampus(selectedSchool, selectedCampus)) {
        setMessage("Cette ecole n'est pas autorisee sur le campus selectionne.");
        return;
      }
    }

    try {
      setSaving(true);
      setMessage('');
      const updated = await api.updateProfesseurAccess(selectedProf.id_prof, {
        ecole_id: Number(primarySchoolId),
        campus_id: primaryCampusId ? Number(primaryCampusId) : undefined,
        statut: primaryStatus,
        filiere_ids: Array.from(selectedFiliereIds).map(Number),
      });
      setProfesseurs((current) => current.map((prof) => Number(prof.id_prof) === Number(updated.id_prof) ? updated : prof));
      setMessage('Acces professeur mis a jour.');
    } catch (error: any) {
      setMessage(error.message || 'Mise a jour impossible.');
    } finally {
      setSaving(false);
    }
  };

  const schoolStatus = (ecole: any, checkedCount: number) => {
    if (String(ecole.id_ecole) === primarySchoolId) return primaryStatus;
    return checkedCount > 0 ? 'VACATAIRE' : 'Non autorisee';
  };

  if (loading) {
    return <div className="flex min-h-80 items-center justify-center text-slate-500"><Loader2 className="mr-2 animate-spin" /> Chargement des professeurs...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Professeurs & ecoles</h1>
          <p className="mt-1 text-sm text-slate-500">Le SuperAdmin definit l'ecole principale et les interventions autorisees dans les autres ecoles.</p>
        </div>
        <button onClick={handleSave} disabled={saving || !selectedProf} className="inline-flex items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
          {saving ? <Loader2 size={17} className="mr-2 animate-spin" /> : <Save size={17} className="mr-2" />}
          Enregistrer les autorisations
        </button>
      </div>

      {message && <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800">{message}</div>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500" placeholder="Rechercher professeur..." />
            </div>
          </div>
          <div className="max-h-[640px] overflow-y-auto p-2">
            {filteredProfesseurs.map((prof) => {
              const isActive = Number(prof.id_prof) === Number(selectedProfId);
              return (
                <button key={prof.id_prof} onClick={() => setSelectedProfId(prof.id_prof)} className={`mb-2 w-full rounded-lg border p-3 text-left transition ${isActive ? 'border-blue-300 bg-blue-50' : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <strong className="text-sm text-slate-900">{professorName(prof)}</strong>
                    {isActive && <CheckCircle2 size={16} className="text-blue-700" />}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{prof.personne?.email_academique || '-'}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-600">{prof.ecole?.nom || 'Ecole principale non definie'}</p>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="space-y-6">
          <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <ShieldCheck size={20} className="text-blue-700" />
              <h2 className="font-semibold text-slate-900">Ecole principale</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <label className="text-sm font-medium text-slate-700">
                Professeur
                <input disabled value={selectedProf ? professorName(selectedProf) : '-'} className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Campus principal
                <select value={primaryCampusId} onChange={(event) => {
                  const nextCampusId = event.target.value;
                  const nextCampus = campusOptions.find((campus: any) => String(campus.id_campus) === nextCampusId);
                  if (selectedSchool && nextCampus && !isSchoolAllowedOnCampus(selectedSchool, nextCampus)) {
                    setPrimarySchoolId('');
                  }
                  setPrimaryCampusId(nextCampusId);
                }} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                  <option value="">Aucun campus</option>
                  {campusOptions.map((campus: any) => <option key={campus.id_campus} value={campus.id_campus}>{campusLabel(campus)}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Ecole principale
                <select value={primarySchoolId} onChange={(event) => setPrimarySchoolId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                  <option value="">Selectionner...</option>
                  {schoolOptions.map((ecole) => <option key={ecole.id_ecole} value={ecole.id_ecole}>{ecole.nom}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Statut dans l'ecole principale
                <select value={primaryStatus} onChange={(event) => setPrimaryStatus(event.target.value as any)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                  <option value="PERMANENT">Permanent</option>
                  <option value="VACATAIRE">Vacataire</option>
                </select>
              </label>
            </div>
          </section>

          <section className="rounded-xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex items-center gap-2">
                <Building2 size={20} className="text-blue-700" />
                <h2 className="font-semibold text-slate-900">Filieres autorisees par ecole</h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">Les ecoles secondaires cochees seront affichees comme interventions vacataires.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
              {filieresBySchool.map(({ ecole, filieres: schoolFilieres }) => {
                const checkedCount = schoolFilieres.filter((filiere: any) => selectedFiliereIds.has(String(filiere.id_filiere))).length;
                return (
                  <div key={ecole.id_ecole} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-900">{ecole.nom}</h3>
                        <p className="text-xs text-slate-500">{allowedCampusesForSchool(ecole).map(campusLabel).filter(Boolean).join(', ') || 'Campus non associe'}</p>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-xs font-bold ${String(ecole.id_ecole) === primarySchoolId ? 'bg-emerald-50 text-emerald-700' : checkedCount ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                        {schoolStatus(ecole, checkedCount)}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {schoolFilieres.map((filiere: any) => (
                        <label key={filiere.id_filiere} className="flex items-start gap-3 rounded-lg bg-white p-3 text-sm shadow-sm">
                          <input type="checkbox" checked={selectedFiliereIds.has(String(filiere.id_filiere))} onChange={() => toggleFiliere(filiere.id_filiere)} className="mt-1" />
                          <span>
                            <strong className="text-slate-900">{filiere.nom}</strong>
                            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{String(filiere.type || '').replaceAll('_', ' ')}</span>
                            <p className="mt-1 text-xs text-slate-500">{filiere.departement?.nom || '-'}</p>
                          </span>
                        </label>
                      ))}
                      {!schoolFilieres.length && <p className="rounded-lg bg-white p-3 text-sm text-slate-400">Aucune filiere dans cette ecole.</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ProfessorAccessPage;
