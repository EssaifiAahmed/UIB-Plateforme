import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Eye, Loader2, Mail, Phone, Plus, Save, X, BookOpen, Trash2, Calendar } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { detectAcademicYear } from '../../lib/academicYear';

const statutBadge: Record<string, string> = {
  PERMANENT: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
  VACATAIRE: 'bg-amber-50 text-amber-700 border border-amber-100',
};

const initialForm = {
  nom: '',
  prenom: '',
  email: '',
  password: '',
  cin: '',
  telephone: '',
  statut: 'PERMANENT',
  type_contrat: 'CDI',
  date_recrutement: '',
};

type TypeSeance = 'CM' | 'TD' | 'TP';
const TYPE_SEANCE_OPTIONS: TypeSeance[] = ['CM', 'TD', 'TP'];

const getDurationForFiliereType = (type?: string) => {
  switch (type) {
    case 'PREPA':
    case 'MASTER':
      return 2;
    case 'LICENCE':
    case 'CYCLE_INGENIEUR':
      return 3;
    default:
      return 6;
  }
};

const getLevelOrder = (level: any) => {
  const source = `${level?.code || ''} ${level?.nom || ''}`.toLowerCase();
  const directMatch = source.match(/(?:an|annee|année|n|niveau)\s*([1-6])/i);
  if (directMatch) return Number(directMatch[1]);
  const codeMatch = source.match(/\b(?:l|m|ci|p)?\s*([1-6])\b/i);
  if (codeMatch) return Number(codeMatch[1]);
  if (source.includes('prem')) return 1;
  if (source.includes('deux')) return 2;
  if (source.includes('trois') || source.includes('3')) return 3;
  return Number.MAX_SAFE_INTEGER;
};

const getSemestersForLevel = (level: any) => {
  const order = getLevelOrder(level);
  if (!Number.isFinite(order) || order === Number.MAX_SAFE_INTEGER) return [];
  return [`S${order * 2 - 1}`, `S${order * 2}`];
};

const normalizeAcademicText = (value?: string) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const niveauMatchesFiliereType = (niveau: any, type?: string) => {
  if (!type) return true;
  const label = normalizeAcademicText(`${niveau?.code || ''} ${niveau?.nom || ''}`);
  const keywordMap: Record<string, string[]> = {
    PREPA: ['prepa', 'preparatoire', 'classe preparatoire'],
    LICENCE: ['licence'],
    MASTER: ['master'],
    CYCLE_INGENIEUR: ['ingenieur', 'engineering'],
  };
  const hasCycleKeyword = (keywordMap[type] || []).some((keyword) => label.includes(keyword));
  if (hasCycleKeyword) return true;
  const mentionsOtherCycle = ['prepa', 'preparatoire', 'licence', 'master', 'ingenieur'].some((keyword) => label.includes(keyword));
  if (mentionsOtherCycle) return false;
  return getLevelOrder(niveau) <= getDurationForFiliereType(type);
};

const elementMatchesFiliereSemester = (element: any, filiereId: string, anneeId?: number | null, semestre?: string) => {
  if (!filiereId || !anneeId || !semestre) return false;
  const key = String(filiereId);
  const isAttachedToFiliere = (element.poids_filieres || []).some((weight: any) =>
    String(weight.filiere_id || weight.filiere?.id_filiere) === key
  );
  if (!isAttachedToFiliere) return false;

  return (element.module?.plans || []).some((plan: any) =>
    String(plan.filiere_id || plan.filiere?.id_filiere) === key &&
    Number(plan.annee_id) === Number(anneeId) &&
    String(plan.semestre || '').toUpperCase() === String(semestre).toUpperCase()
  );
};

const getFiliereSchoolId = (filiere: any) =>
  filiere?.departement?.ecole_id ||
  filiere?.departement?.ecole?.id_ecole ||
  filiere?.ecole_id ||
  filiere?.ecole?.id_ecole;

const getFiliereSchoolName = (filiere: any) =>
  filiere?.departement?.ecole?.nom ||
  filiere?.ecole?.nom ||
  'Ecole non precisee';

const getFiliereCampusName = (filiere: any) => {
  const campusRows = filiere?.departement?.ecole?.campus || filiere?.ecole?.campus || [];
  const firstCampus = Array.isArray(campusRows) ? campusRows[0]?.campus : campusRows?.campus;
  return firstCampus ? [firstCampus.nom, firstCampus.ville].filter(Boolean).join(' - ') : '';
};

const professorFiliereRowsForSchool = (prof: any, schoolId?: number) => {
  const rows = Array.isArray(prof?.filieres) ? prof.filieres : [];
  if (!schoolId) return rows;
  return rows.filter((row: any) => Number(getFiliereSchoolId(row.filiere)) === Number(schoolId));
};

const groupProfessorFilieresBySchool = (prof: any) => {
  const rows = Array.isArray(prof?.filieres) ? prof.filieres : [];
  return rows.reduce((groups: Record<string, { school: string; campus: string; filieres: any[] }>, row: any) => {
    const filiere = row.filiere;
    if (!filiere) return groups;
    const schoolId = String(getFiliereSchoolId(filiere) || 'unknown');
    if (!groups[schoolId]) {
      groups[schoolId] = {
        school: getFiliereSchoolName(filiere),
        campus: getFiliereCampusName(filiere),
        filieres: [],
      };
    }
    groups[schoolId].filieres.push(filiere);
    return groups;
  }, {});
};

const ProfesseursManage: React.FC = () => {
  const { user } = useAuth();
  const ecoleId = user?.ecole_id;
  const campusId = user?.campus_id;

  const [showModal, setShowModal] = useState(false);
  const [selectedProf, setSelectedProf] = useState<any | null>(null);
  const [professeurs, setProfesseurs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [selectedFiliereIds, setSelectedFiliereIds] = useState<number[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [formError, setFormError] = useState('');
  const [activeAnneeId, setActiveAnneeId] = useState<number | null>(null);
  const [academicYears, setAcademicYears] = useState<any[]>([]);
  const [elements, setElements] = useState<any[]>([]);
  const [niveaux, setNiveaux] = useState<any[]>([]);

  const fetchProfs = async () => {
    setLoading(true);
    try {
      const [res, filieresRes, anneesRes, elementsRes, niveauxRes] = await Promise.all([
        api.getProfesseurs({
          limit: 100,
          ...(ecoleId ? { ecoleId } : {}),
          ...(campusId ? { campusId } : {}),
        }),
        api.getFilieres({ limit: 200, ...(ecoleId ? { ecoleId } : {}) }).catch(() => ({ data: [] })),
        api.getAnneesUniversitaires().catch(() => ({ data: [] })),
        api.getElements({ ...(ecoleId ? { ecoleId } : {}) }).catch(() => ({ data: [] })),
        api.getNiveauxEtude().catch(() => ({ data: [] })),
      ]);
      setProfesseurs(res.data || []);
      setFilieres(filieresRes.data || []);

      const rawAnnees = anneesRes?.data || [];
      setAcademicYears(rawAnnees);
      const detectedId = detectAcademicYear(rawAnnees);
      setActiveAnneeId(detectedId);

      setElements(elementsRes?.data || []);
      setNiveaux(Array.isArray(niveauxRes) ? niveauxRes : (niveauxRes?.data || []));
    } catch (err) {
      console.error('Failed to fetch data for ProfesseursManage:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfs();
  }, [ecoleId, campusId]);

  const openCreateModal = () => {
    setSelectedProf(null);
    setForm(initialForm);
    setSelectedFiliereIds([]);
    setFormError('');
    setShowModal(true);
  };

  const handleVoirPlus = (prof: any) => {
    setSelectedProf(prof);
    setFormError('');
    setShowModal(true);
  };

  const handleFormChange = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleCreateProf = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!ecoleId || !campusId) {
      setFormError("Votre compte directeur n'est pas associé à une école et un campus.");
      return;
    }

    if (!form.nom.trim() || !form.prenom.trim() || !form.email.trim() || !form.password.trim()) {
      setFormError('Veuillez renseigner le nom, le prénom, l’email et le mot de passe.');
      return;
    }

    if (selectedFiliereIds.length === 0) {
      setFormError('Veuillez sélectionner au moins une filière.');
      return;
    }

    if (form.password.length < 6) {
      setFormError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    try {
      setSaving(true);
      await api.createProfesseur({
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim(),
        password: form.password,
        cin: form.cin.trim() || undefined,
        telephone: form.telephone.trim() || undefined,
        statut: form.statut as 'PERMANENT' | 'VACATAIRE',
        type_contrat: form.type_contrat as 'CDI' | 'CDD_2_ANS' | 'CDD_4_ANS',
        date_recrutement: form.date_recrutement || undefined,
        ecole_id: ecoleId,
        campus_id: campusId,
        filiere_ids: selectedFiliereIds,
      });
      setShowModal(false);
      setForm(initialForm);
      setSelectedFiliereIds([]);
      await fetchProfs();
    } catch (err: any) {
      setFormError(err.message || 'Erreur lors de la création du professeur.');
    } finally {
      setSaving(false);
    }
  };

  const scopeLabel = useMemo(() => {
    const firstProf = professeurs.find((prof) => prof.ecole || prof.campus);
    const school = firstProf?.ecole?.nom || (ecoleId ? `École #${ecoleId}` : 'École non associée');
    const campus = firstProf?.campus
      ? [firstProf.campus.nom, firstProf.campus.ville].filter(Boolean).join(' - ')
      : (campusId ? `Campus #${campusId}` : 'Campus non associé');
    return `${school} · ${campus}`;
  }, [professeurs, ecoleId, campusId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Corps Professoral</h1>
          <p className="text-sm text-gray-500 mt-1">{professeurs.length} enseignants rattachés à {scopeLabel}</p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} /> Ajouter un professeur
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              {['Professeur', 'Département', 'École / Campus', 'Statut', 'Contrat', 'Vol. horaire', 'Actions'].map((h) => (
                <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8"><Loader2 className="animate-spin mx-auto text-indigo-600" /></td></tr>
            ) : professeurs.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-500">Aucun professeur trouvé.</td></tr>
            ) : professeurs.map((p) => {
              const nomComplet = p.personne ? `${p.personne.prenom} ${p.personne.nom}` : 'Sans nom';
              const premiereLettre = p.personne?.nom?.charAt(0) || p.personne?.prenom?.charAt(0) || '?';
              const titreLabel = p.titres && p.titres.length > 0 ? p.titres.map((t: any) => t.type_titre).join(', ') : 'Enseignant';
              const deptLabel = p.departements && p.departements.length > 0 ? p.departements.map((d: any) => d.departement?.nom).join(', ') : 'Aucun';
              const scopedFiliereRows = professorFiliereRowsForSchool(p, ecoleId);
              const filieresLabel = scopedFiliereRows.length > 0 ? scopedFiliereRows.map((row: any) => row.filiere?.code || row.filiere?.nom).filter(Boolean).join(', ') : 'Aucune dans cette ecole';
              const statutCss = statutBadge[p.statut] || 'bg-gray-100 text-gray-700';
              const statutLabel = p.statut === 'PERMANENT' ? 'Permanent' : p.statut === 'VACATAIRE' ? 'Vacataire' : p.statut;
              const volumeHoraire = p.charge_horaire_min || 0;

              return (
                <tr key={p.id_prof} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {premiereLettre}
                      </div>
                      <div>
                        <span className="font-medium text-gray-900">{nomComplet}</span>
                        {titreLabel && <span className="block text-xs text-gray-400">{titreLabel}</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-500">{deptLabel}</td>
                  <td className="px-5 py-3 text-gray-500">
                    <span className="block text-gray-700">{p.ecole?.nom || '-'}</span>
                    <span className="block text-xs text-gray-400">{p.campus ? [p.campus.nom, p.campus.ville].filter(Boolean).join(' - ') : '-'}</span>
                    <span className="mt-1 block text-xs font-semibold text-indigo-600">{filieresLabel}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statutCss}`}>
                      {statutLabel}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{p.type_contrat || 'CDI'}</td>
                  <td className="px-5 py-3 text-gray-600 font-medium">{volumeHoraire}h</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => handleVoirPlus(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Eye size={14} /> Voir plus
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            {selectedProf ? (
              <ProfDetails
                prof={selectedProf}
                activeAnneeId={activeAnneeId}
                academicYears={academicYears}
                elements={elements}
                filieres={filieres}
                niveaux={niveaux}
                ecoleId={ecoleId}
                onClose={() => setShowModal(false)}
              />
            ) : (
              <form onSubmit={handleCreateProf}>
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Ajouter un professeur</h2>
                    <p className="text-sm text-gray-500">Le professeur sera rattaché automatiquement à votre école et votre campus.</p>
                  </div>
                  <button type="button" onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:text-gray-700 rounded-lg">
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto max-h-[calc(90vh-220px)]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Nom" required value={form.nom} onChange={(value) => handleFormChange('nom', value)} />
                    <Field label="Prénom" required value={form.prenom} onChange={(value) => handleFormChange('prenom', value)} />
                    <Field label="Email de connexion" required type="email" value={form.email} onChange={(value) => handleFormChange('email', value)} />
                    <Field label="Mot de passe" required type="password" value={form.password} onChange={(value) => handleFormChange('password', value)} />
                    <Field label="CIN" value={form.cin} onChange={(value) => handleFormChange('cin', value)} />
                    <Field label="Téléphone" value={form.telephone} onChange={(value) => handleFormChange('telephone', value)} />

                    <SelectField
                      label="Statut"
                      value={form.statut}
                      onChange={(value) => handleFormChange('statut', value)}
                      options={[
                        { value: 'PERMANENT', label: 'Permanent' },
                        { value: 'VACATAIRE', label: 'Vacataire' },
                      ]}
                    />
                    <SelectField
                      label="Type de contrat"
                      value={form.type_contrat}
                      onChange={(value) => handleFormChange('type_contrat', value)}
                      options={[
                        { value: 'CDI', label: 'CDI' },
                        { value: 'CDD_2_ANS', label: 'CDD 2 ans' },
                        { value: 'CDD_4_ANS', label: 'CDD 4 ans' },
                      ]}
                    />
                    <Field label="Date de recrutement" type="date" value={form.date_recrutement} onChange={(value) => handleFormChange('date_recrutement', value)} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Filières enseignées *</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3">
                      {filieres.length === 0 ? (
                        <p className="md:col-span-2 text-sm text-gray-400">Aucune filière disponible pour votre école.</p>
                      ) : filieres.map((filiere) => {
                        const checked = selectedFiliereIds.includes(filiere.id_filiere);
                        return (
                          <label key={filiere.id_filiere} className={`flex items-start gap-2 rounded-lg border p-3 text-sm cursor-pointer transition-colors ${checked ? 'border-indigo-200 bg-white text-indigo-700' : 'border-gray-100 bg-white text-gray-600 hover:bg-gray-50'}`}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setSelectedFiliereIds((current) => e.target.checked
                                  ? [...current, filiere.id_filiere]
                                  : current.filter((id) => id !== filiere.id_filiere));
                              }}
                              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>
                              <span className="block font-semibold">{filiere.nom}</span>
                              <span className="block text-xs text-gray-400">{filiere.code}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {formError && (
                  <div className="px-6 py-2 border-t border-gray-100 bg-red-50/50">
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-white p-3 text-sm text-red-700 shadow-sm">
                      <AlertCircle size={17} className="mt-0.5 text-red-600 flex-shrink-0" />
                      <span>{formError}</span>
                    </div>
                  </div>
                )}

                <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
                  <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    Annuler
                  </button>
                  <button disabled={saving} type="submit" className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors">
                    {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    Enregistrer
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const ProfDetails = ({
  prof,
  activeAnneeId,
  academicYears,
  elements,
  filieres,
  niveaux,
  ecoleId,
  onClose,
}: {
  prof: any;
  activeAnneeId: number | null;
  academicYears: any[];
  elements: any[];
  filieres: any[];
  niveaux: any[];
  ecoleId?: number;
  onClose: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<'infos' | 'affectations'>('infos');
  const [selectedAnneeId, setSelectedAnneeId] = useState<number | null>(activeAnneeId);
  const [affectations, setAffectations] = useState<any[]>([]);
  const [loadingAffectations, setLoadingAffectations] = useState(false);
  const [affectationsError, setAffectationsError] = useState('');
  
  const [newModuleId, setNewModuleId] = useState<string>('');
  const [newElementId, setNewElementId] = useState<string>('');
  const [newFiliereId, setNewFiliereId] = useState<string>('');
  const [newNiveauId, setNewNiveauId] = useState<string>('');
  const [newSemestre, setNewSemestre] = useState<string>('');
  const [newSectionId, setNewSectionId] = useState<string>('');
  const [newGroupeId, setNewGroupeId] = useState<string>('');
  const [sections, setSections] = useState<any[]>([]);
  const [groupes, setGroupes] = useState<any[]>([]);

  const [typeSeances, setTypeSeances] = useState<TypeSeance[]>(['CM']);
  const [volumeHoraire, setVolumeHoraire] = useState<string>('');
  const [adding, setAdding] = useState(false);

  const loadAffectations = async () => {
    if (!prof.id_prof || !selectedAnneeId) return;
    setLoadingAffectations(true);
    setAffectationsError('');
    try {
      const res = await api.getAffectationsByProfAndAnnee(prof.id_prof, selectedAnneeId);
      setAffectations(res || []);
    } catch (err: any) {
      setAffectationsError(err.message || 'Erreur lors du chargement des affectations.');
    } finally {
      setLoadingAffectations(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'affectations') {
      loadAffectations();
    }
  }, [prof.id_prof, selectedAnneeId, activeTab]);

  useEffect(() => {
    setNewNiveauId('');
    setNewSemestre('');
    setNewSectionId('');
    setNewGroupeId('');
    setNewModuleId('');
    setNewElementId('');
    setVolumeHoraire('');
  }, [newFiliereId]);

  useEffect(() => {
    setNewSemestre('');
    setNewSectionId('');
    setNewGroupeId('');
    setNewModuleId('');
    setNewElementId('');
    setVolumeHoraire('');
  }, [newNiveauId]);

  useEffect(() => {
    setNewSectionId('');
    setNewGroupeId('');
    setNewModuleId('');
    setNewElementId('');
    setVolumeHoraire('');
  }, [newSemestre]);

  useEffect(() => {
    if (!newFiliereId || !newNiveauId || !selectedAnneeId) {
      setSections([]);
      return;
    }
    api.getSections({
      filiereId: Number(newFiliereId),
      niveauId: Number(newNiveauId),
      anneeId: selectedAnneeId,
    }).then((response) => setSections(response.data || [])).catch(() => setSections([]));
  }, [newFiliereId, newNiveauId, selectedAnneeId]);

  useEffect(() => {
    setNewGroupeId('');
    if (!newSectionId) {
      setGroupes([]);
      return;
    }
    api.getGroupes({ sectionId: Number(newSectionId) })
      .then((response) => setGroupes(response.data || []))
      .catch(() => setGroupes([]));
  }, [newSectionId]);

  useEffect(() => {
    setNewElementId('');
    setVolumeHoraire('');
  }, [newModuleId]);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cette affectation ?')) return;
    setAffectationsError('');
    try {
      await api.deleteAffectation(id);
      await loadAffectations();
    } catch (err: any) {
      setAffectationsError(err.message || 'Erreur lors de la suppression de l’affectation.');
    }
  };

  const getElementHoursForType = (elementId: string, type: TypeSeance) => {
    const found = elements.find((el) => el.id_element === Number(elementId));
    if (!found) return 0;

    const hoursByType: Record<TypeSeance, number> = {
      CM: found.heures_cm || 0,
      TD: found.heures_td || 0,
      TP: found.heures_tp || 0,
    };
    return hoursByType[type] || 0;
  };

  const getDefaultVolume = (elementId: string, types: TypeSeance[]) => {
    const found = elements.find((el) => el.id_element === Number(elementId));
    if (!found) return '';

    const selectedHours = types.reduce((sum, type) => sum + getElementHoursForType(elementId, type), 0);
    const sumHours = (found.heures_cm || 0) + (found.heures_td || 0) + (found.heures_tp || 0);
    return String(selectedHours || sumHours || 24);
  };

  const getVolumeForType = (elementId: string, type: TypeSeance, types: TypeSeance[], totalVolume: number) => {
    if (types.length <= 1) return totalVolume;

    const typeHours = getElementHoursForType(elementId, type);
    const selectedHours = types.reduce((sum, item) => sum + getElementHoursForType(elementId, item), 0);
    if (selectedHours > 0 && typeHours > 0) {
      return Math.max(1, Math.round((totalVolume * typeHours) / selectedHours));
    }

    return Math.max(1, Math.round(totalVolume / types.length));
  };

  const handleElementChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setNewElementId(val);
    if (val) {
      setVolumeHoraire(getDefaultVolume(val, typeSeances));
    } else {
      setVolumeHoraire('');
    }
  };

  const handleTypeSeanceToggle = (value: TypeSeance) => {
    const selectedGroup = groupes.find((group) => String(group.id_groupe) === newGroupeId);
    if (selectedGroup && value !== selectedGroup.type) return;
    const next = typeSeances.includes(value)
      ? typeSeances.filter((item) => item !== value)
      : [...typeSeances, value];
    const normalized = next.length ? next : [value];
    setTypeSeances(normalized);
    if (newElementId) {
      setVolumeHoraire(getDefaultVolume(newElementId, normalized));
    }
  };

  const handleAddAffectation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFiliereId || !newNiveauId || !newSemestre || !newModuleId || !newElementId || !typeSeances.length || !volumeHoraire || !selectedAnneeId) {
      setAffectationsError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    const duplicateTypes = typeSeances.filter((typeSeance) => visibleAffectations.some((aff) => {
      const affElementId = aff.element_id || aff.element?.id_element;
      const affFiliereId = aff.filiere_id || aff.filiere?.id_filiere;
      const affNiveauId = aff.niveau_id || aff.niveau?.id_niveau;

      return Number(affElementId) === Number(newElementId)
        && Number(affFiliereId) === Number(newFiliereId)
        && Number(affNiveauId) === Number(newNiveauId)
        && String(aff.type_seance || 'CM') === typeSeance;
    }));
    if (duplicateTypes.length > 0) {
      setAffectationsError(`Cette affectation existe deja et reste valable jusqu'a suppression: ${duplicateTypes.join(', ')}.`);
      return;
    }
    setAdding(true);
    setAffectationsError('');
    try {
      const totalVolume = Math.max(1, Number(volumeHoraire));
      await Promise.all(typeSeances.map((typeSeance) => (
        api.createAffectation({
          prof_id: prof.id_prof,
          element_id: Number(newElementId),
          annee_id: selectedAnneeId,
          filiere_id: Number(newFiliereId),
          niveau_id: Number(newNiveauId),
          ...(newSectionId ? { section_id: Number(newSectionId) } : {}),
          ...(newGroupeId ? { groupe_id: Number(newGroupeId) } : {}),
          type_seance: typeSeance,
          volume_horaire: getVolumeForType(newElementId, typeSeance, typeSeances, totalVolume),
        })
      )));
      setNewModuleId('');
      setNewElementId('');
      setTypeSeances(['CM']);
      setVolumeHoraire('');
      await loadAffectations();
    } catch (err: any) {
      setAffectationsError(err.message || "Erreur lors de l'ajout de l'affectation.");
    } finally {
      setAdding(false);
    }
  };

  const visibleAffectations = useMemo(() => {
    if (!ecoleId) return affectations;
    return affectations.filter((aff) => {
      const schoolId = getFiliereSchoolId(aff.filiere);
      return !schoolId || Number(schoolId) === Number(ecoleId);
    });
  }, [affectations, ecoleId]);

  const totalAffecte = useMemo(() => {
    return visibleAffectations.reduce((acc, curr) => acc + (curr.volume_horaire || 0), 0);
  }, [visibleAffectations]);

  const chargeMax = prof.charge_horaire_min || 0;
  const scopedProfessorFiliereRows = useMemo(() => professorFiliereRowsForSchool(prof, ecoleId), [prof, ecoleId]);
  const scopedProfessorFilieres = useMemo(
    () => scopedProfessorFiliereRows.map((row: any) => row.filiere).filter(Boolean),
    [scopedProfessorFiliereRows],
  );
  const schoolFilieres = useMemo(
    () => filieres.filter((filiere) => !ecoleId || Number(getFiliereSchoolId(filiere)) === Number(ecoleId)),
    [filieres, ecoleId],
  );
  const filieresForAffectation = schoolFilieres;
  const groupedProfessorFilieres = useMemo(() => Object.values(groupProfessorFilieresBySchool(prof)), [prof]);
  const scopedFiliereLabel = scopedProfessorFilieres.length > 0
    ? scopedProfessorFilieres.map((filiere: any) => filiere.nom || filiere.code).filter(Boolean).join(', ')
    : 'Aucune filiere affectee dans cette ecole';

  const selectedFiliere = filieresForAffectation.find((filiere: any) => String(filiere.id_filiere) === newFiliereId);
  const filteredNiveaux = selectedFiliere
    ? niveaux.filter((niveau) => niveauMatchesFiliereType(niveau, selectedFiliere.type))
    : [];
  const selectedNiveau = filteredNiveaux.find((niveau: any) => String(niveau.id_niveau) === newNiveauId);
  const semesterOptions = selectedNiveau ? getSemestersForLevel(selectedNiveau) : [];

  // Grouping elements by module for the selected filiere, level and semester.
  const elementsByModule = useMemo(() => {
    const groups: Record<number, { moduleId: number; moduleNom: string; moduleCode: string; elements: any[] }> = {};
    elements
      .filter((el) => elementMatchesFiliereSemester(el, newFiliereId, selectedAnneeId, newSemestre))
      .forEach((el) => {
        const mId = el.module_id;
        if (!groups[mId]) {
          groups[mId] = {
            moduleId: mId,
            moduleNom: el.module?.nom || 'Module inconnu',
            moduleCode: el.module?.code || '',
            elements: [],
          };
        }
        groups[mId].elements.push(el);
      });
    return Object.values(groups);
  }, [elements, newFiliereId, selectedAnneeId, newSemestre]);
  const selectedModuleElements = useMemo(() => {
    const selectedGroup = elementsByModule.find((group) => String(group.moduleId) === newModuleId);
    return selectedGroup?.elements || [];
  }, [elementsByModule, newModuleId]);

  return (
    <>
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl font-bold font-sans">
            {prof.personne?.nom?.charAt(0) || '?'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {prof.personne ? `${prof.personne.prenom} ${prof.personne.nom}` : 'Sans nom'}
            </h2>
            <p className="text-sm text-gray-500">
              {prof.titres && prof.titres.length > 0 ? prof.titres.map((t: any) => t.type_titre).join(', ') : 'Enseignant'}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 rounded-lg"><X size={20} /></button>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-gray-100">
        <button
          type="button"
          onClick={() => setActiveTab('infos')}
          className={`flex-1 py-3 text-center text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'infos'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Informations Générales
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('affectations')}
          className={`flex-1 py-3 text-center text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'affectations'
              ? 'border-indigo-600 text-indigo-600 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Affectations de Modules
        </button>
      </div>

      <div className="overflow-y-auto max-h-[calc(90vh-140px)]">
        {activeTab === 'infos' ? (
          <div className="p-6 space-y-4">
            <Detail label="CIN" value={prof.personne?.cin || '-'} />
            <Detail label="Statut" value={prof.statut || '-'} />
            <Detail label="Contrat" value={prof.type_contrat || 'CDI'} />
            <Detail label="École" value={prof.ecole?.nom || '-'} />
            <Detail label="Campus" value={prof.campus ? [prof.campus.nom, prof.campus.ville].filter(Boolean).join(' - ') : '-'} />
            <Detail label="Filières de cette école" value={scopedFiliereLabel} />
            {groupedProfessorFilieres.length > 0 && (
              <div className="grid grid-cols-[160px_1fr] gap-4 text-sm">
                <span className="text-gray-500">Filières par école</span>
                <div className="space-y-2 text-right">
                  {groupedProfessorFilieres.map((group: any) => (
                    <div key={`${group.school}-${group.campus}`} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                      <p className="font-semibold text-gray-800">{group.school}</p>
                      {group.campus && <p className="text-xs text-gray-400">{group.campus}</p>}
                      <p className="mt-1 text-xs text-indigo-700">
                        {group.filieres.map((filiere: any) => filiere.nom || filiere.code).filter(Boolean).join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Detail label="Département" value={prof.departements && prof.departements.length > 0 ? prof.departements.map((d: any) => d.departement?.nom).join(', ') : 'Aucun'} />
            <Detail label="Volume Horaire Maximum" value={`${prof.charge_horaire_min || 0}h`} />
            <div className="pt-4 border-t border-gray-100 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Mail size={16} className="text-gray-400" />
                <span className="text-gray-600">{prof.personne?.email_academique || 'Non spécifié'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone size={16} className="text-gray-400" />
                <span className="text-gray-600">{prof.personne?.telephone || 'Non spécifié'}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Year selector & Charge summary */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-indigo-50 bg-indigo-50/50">
              <div className="flex items-center gap-2 text-sm text-indigo-900 font-medium">
                <Calendar size={18} className="text-indigo-600" />
                <span>Année Universitaire <span className="text-xs text-indigo-500 font-normal">(auto)</span> :</span>
                <select
                  value={selectedAnneeId || ''}
                  disabled
                  className="rounded-lg border border-indigo-200 bg-gray-50 px-2 py-1 text-sm outline-none text-gray-700 cursor-not-allowed"
                >
                  {academicYears.map((y) => (
                    <option key={y.id_annee} value={y.id_annee}>
                      {y.libelle} {y.est_active ? '(Active)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-right">
                <span className="block text-xs text-gray-500">Charge horaire :</span>
                <span className="text-sm font-bold text-indigo-900">
                  {totalAffecte}h / {chargeMax ? `${chargeMax}h max` : 'Non limitée'}
                </span>
              </div>
            </div>

            {affectationsError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={17} className="mt-0.5" />
                <span>{affectationsError}</span>
              </div>
            )}

            {/* Affectations List */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider">Affectations actuelles</h3>
              {loadingAffectations ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="animate-spin text-indigo-600" size={24} />
                </div>
              ) : visibleAffectations.length === 0 ? (
                <p className="text-sm text-gray-400 italic text-center py-4 border border-dashed border-gray-100 rounded-xl bg-gray-50/30">
                  Aucune affectation de module enregistrée pour cette année.
                </p>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden bg-white">
                  {visibleAffectations.map((aff) => (
                    <div key={aff.id_affectation} className="p-3 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                      <div className="space-y-0.5">
                        <span className="block text-sm font-semibold text-gray-900">
                          {aff.element?.nom}
                        </span>
                        <span className="block text-xs text-gray-400">
                          Code: {aff.element?.code} | Seance: {aff.type_seance || 'CM'} | Volume: {aff.volume_horaire}h
                        </span>
                        <span className="block text-xs font-medium text-indigo-600">
                          {aff.filiere?.nom || 'Filiere non precisee'} - {aff.niveau?.nom || 'Niveau non precise'}
                        </span>
                        {(aff.section?.numero || aff.groupe?.numero) && (
                          <span className="block text-xs text-slate-500">
                            {[aff.section?.numero ? `Section ${aff.section.numero}` : '', aff.groupe?.numero ? `${aff.groupe.type || 'Groupe'} ${aff.groupe.numero}` : ''].filter(Boolean).join(' / ')}
                          </span>
                        )}
                      </div>
                      {(() => {
                        const affEcoleId = aff.filiere?.departement?.ecole?.id_ecole;
                        const canDelete = !ecoleId || !affEcoleId || affEcoleId === ecoleId;
                        return canDelete ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(aff.id_affectation)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        ) : null;
                      })()}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Affectation Form */}
            <form onSubmit={handleAddAffectation} className="pt-4 border-t border-gray-100 space-y-4">
              <h3 className="text-xs font-semibold uppercase text-gray-400 tracking-wider">Ajouter une affectation</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Filiere *</span>
                  <select
                    value={newFiliereId}
                    onChange={(e) => setNewFiliereId(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    required
                  >
                    <option value="">Selectionner une filiere...</option>
                    {filieresForAffectation.map((filiere: any) => (
                      <option key={filiere.id_filiere} value={filiere.id_filiere}>
                        {filiere.code ? `${filiere.code} - ${filiere.nom}` : filiere.nom}
                      </option>
                    ))}
                  </select>
                  {filieresForAffectation.length === 0 && (
                    <p className="text-xs text-amber-600">Aucune filiere disponible pour votre ecole.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Niveau *</span>
                  <select
                    value={newNiveauId}
                    onChange={(e) => setNewNiveauId(e.target.value)}
                    disabled={!newFiliereId}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
                    required
                  >
                    <option value="">Selectionner un niveau...</option>
                    {filteredNiveaux.map((niveau) => (
                      <option key={niveau.id_niveau} value={niveau.id_niveau}>
                        {niveau.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Semestre *</span>
                  <select
                    value={newSemestre}
                    onChange={(e) => setNewSemestre(e.target.value)}
                    disabled={!newFiliereId || !newNiveauId}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
                    required
                  >
                    <option value="">Selectionner un semestre...</option>
                    {semesterOptions.map((semestre) => (
                      <option key={semestre} value={semestre}>
                        {semestre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Module *</span>
                  <select
                    value={newModuleId}
                    onChange={(e) => setNewModuleId(e.target.value)}
                    disabled={!newFiliereId || !newNiveauId || !newSemestre}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
                    required
                  >
                    <option value="">Selectionner un module...</option>
                    {elementsByModule.map((group) => (
                      <option key={group.moduleId} value={group.moduleId}>
                        {group.moduleCode ? `${group.moduleCode} - ${group.moduleNom}` : group.moduleNom}
                      </option>
                    ))}
                  </select>
                  {newFiliereId && newNiveauId && newSemestre && elementsByModule.length === 0 && (
                    <p className="text-xs text-amber-600">Aucun module rattache a cette filiere pour ce semestre.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Section</span>
                  <select
                    value={newSectionId}
                    onChange={(e) => setNewSectionId(e.target.value)}
                    disabled={!newFiliereId || !newNiveauId}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
                  >
                    <option value="">Toute la promotion</option>
                    {sections.map((section: any) => <option key={section.id_section} value={section.id_section}>Section {section.numero}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Groupe TD / TP</span>
                  <select
                    value={newGroupeId}
                    onChange={(e) => {
                      const group = groupes.find((item) => String(item.id_groupe) === e.target.value);
                      setNewGroupeId(e.target.value);
                      if (group) setTypeSeances([group.type]);
                    }}
                    disabled={!newSectionId}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
                  >
                    <option value="">Toute la section</option>
                    {groupes.map((group: any) => <option key={group.id_groupe} value={group.id_groupe}>{group.type} {group.numero}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Élément de Module *</span>
                  <select
                    value={newElementId}
                    onChange={handleElementChange}
                    disabled={!newFiliereId || !newNiveauId || !newSemestre || !newModuleId}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-50"
                    required
                  >
                    <option value="">Sélectionner un élément...</option>
                    {selectedModuleElements.map((el) => (
                      <option key={el.id_element} value={el.id_element}>
                        {el.code} - {el.nom}
                      </option>
                    ))}
                  </select>
                  {newModuleId && selectedModuleElements.length === 0 && (
                    <p className="text-xs text-amber-600">Aucun element rattache a ce module.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Type de seance *</span>
                  <div className="grid grid-cols-3 gap-2">
                    {TYPE_SEANCE_OPTIONS.map((option) => {
                      const selected = typeSeances.includes(option);
                      const selectedGroup = groupes.find((group) => String(group.id_groupe) === newGroupeId);
                      const disabled = Boolean(selectedGroup && selectedGroup.type !== option);
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => handleTypeSeanceToggle(option)}
                          disabled={disabled}
                          className={`rounded-lg border px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            selected
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                              : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-200'
                          }`}
                          aria-pressed={selected}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase text-gray-500">Volume Horaire (heures) *</span>
                  <input
                    type="number"
                    value={volumeHoraire}
                    onChange={(e) => setVolumeHoraire(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={adding || !newFiliereId || !newNiveauId || !newModuleId || !newElementId || !volumeHoraire}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors"
                >
                  {adding ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />}
                  Affecter
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
};

const Detail = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 text-sm">
    <span className="text-gray-500">{label}</span>
    <span className="font-medium text-gray-900 text-right">{value}</span>
  </div>
);

const Field = ({
  label,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) => (
  <label className="space-y-1.5">
    <span className="text-xs font-semibold uppercase text-gray-500">{label}{required ? ' *' : ''}</span>
    <input
      required={required}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
    />
  </label>
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) => (
  <label className="space-y-1.5">
    <span className="text-xs font-semibold uppercase text-gray-500">{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  </label>
);

export default ProfesseursManage;
