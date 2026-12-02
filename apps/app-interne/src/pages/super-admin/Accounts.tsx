import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Eye, FileText, Loader2, Phone, Save, Search, Trash2, UserPlus, X } from 'lucide-react';
import { api, resolveApiFileUrl } from '../../lib/api';

const emptyForm = {
  role: 'PROFESSEUR',
  email: '',
  password: '',
  nom: '',
  prenom: '',
  telephone: '',
  campus_id: '',
  ecole_id: '',
  service_id: '',
  universite_id: '',
  status: 'ACTIF',
};

const creatableRoles = [
  ['SUPER_ADMIN', 'Super admin'],
  ['PRESIDENT', 'Président'],
  ['AGENT_FINANCE', 'Finance'],
  ['AGENT_SCOLARITE', 'Scolarité'],
  ['PROFESSEUR', 'Professeur'],
  ['ETUDIANT', 'Étudiant'],
];

const filterRoles = [
  ['TOUS', 'Tous les rôles'],
  ['CANDIDAT', 'Candidats'],
  ['ETUDIANT', 'Étudiants'],
  ['PROFESSEUR', 'Professeurs'],
  ['DIRECTEUR_PEDAGOGIQUE', 'Directeurs pédagogiques'],
  ['AGENT_SCOLARITE', 'Scolarité'],
  ['AGENT_FINANCE', 'Finance'],
  ['PRESIDENT', 'Présidents'],
  ['SUPER_ADMIN', 'Super admins'],
];

const candidateRequiredFields = [
  ['nom', 'Nom'],
  ['prenom', 'Prénom'],
  ['email', 'Email'],
  ['phone', 'Téléphone'],
  ['birthDate', 'Date de naissance'],
  ['nationality', 'Nationalité'],
  ['gender', 'Sexe'],
  ['address', 'Adresse'],
  ['documentType', 'Type de document'],
  ['identityDocumentNumber', 'N° document'],
  ['cne', 'CNE / Massar'],
  ['diplomaType', 'Dernier diplôme'],
  ['noteRegionale', 'Note régionale'],
  ['noteNationale', 'Note nationale'],
  ['programChoices', 'Voeux de formation'],
];

const documentFields = [
  ['cniDocumentUrl', "Document d'identité"],
  ['profilePhotoUrl', 'Photo de profil'],
  ['rsuDocumentUrl', 'Document RSU'],
  ['financialJustificationUrl', 'Justificatif financier'],
  ['diplomeBacUrl', 'Diplôme Bac'],
  ['releveNotesBacUrl', 'Relevé Bac'],
  ['diplomeBac2Url', 'Diplôme Bac+2'],
  ['releveNotesBac2Url', 'Relevé Bac+2'],
  ['diplomeBac3Url', 'Diplôme Bac+3'],
  ['releveNotesBac3Url', 'Relevé Bac+3'],
];

const AccountsPage: React.FC = () => {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('TOUS');
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [campuses, setCampuses] = useState<any[]>([]);
  const [ecoles, setEcoles] = useState<any[]>([]);
  const [filieres, setFilieres] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const res = await api.getAccounts({
        search,
        limit: 100,
        ...(roleFilter !== 'TOUS' ? { role: roleFilter } : {}),
      });
      setAccounts(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts().catch((error) => console.error('Failed to load accounts:', error));
  }, [roleFilter]);

  useEffect(() => {
    Promise.all([
      api.getCampus().catch(() => ({ data: [] })),
      api.getEcoles().catch(() => ({ data: [] })),
      api.getFilieres({ limit: 500 }).catch(() => ({ data: [] })),
    ]).then(([campusRes, ecoleRes, filiereRes]) => {
      setCampuses(Array.isArray(campusRes) ? campusRes : (campusRes.data || []));
      setEcoles(Array.isArray(ecoleRes) ? ecoleRes : (ecoleRes.data || []));
      setFilieres(Array.isArray(filiereRes) ? filiereRes : (filiereRes.data || []));
    });
  }, []);

  const campusById = useMemo(() => new Map(campuses.map((campus) => [Number(campus.id_campus), campus])), [campuses]);
  const ecoleById = useMemo(() => new Map(ecoles.map((ecole) => [Number(ecole.id_ecole), ecole])), [ecoles]);
  const filiereById = useMemo(() => new Map(filieres.map((filiere) => [Number(filiere.id_filiere), filiere])), [filieres]);

  const campusName = (id: any) => {
    const campus = campusById.get(Number(id));
    return campus ? [campus.nom, campus.ville].filter(Boolean).join(' - ') : displayValue(id);
  };

  const ecoleName = (id: any) => ecoleById.get(Number(id))?.nom || displayValue(id);
  const filiereName = (id: any) => filiereById.get(Number(id))?.nom || displayValue(id);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const payload = Object.fromEntries(
        Object.entries(form)
          .filter(([, value]) => value !== '')
          .map(([key, value]) => {
            if (['campus_id', 'ecole_id', 'service_id', 'universite_id'].includes(key)) {
              return [key, Number(value)];
            }
            return [key, value];
          }),
      );

      if (editingId) {
        await api.updateAccount(editingId, {
          email: form.email,
          password: form.password || undefined,
          nom: form.nom,
          prenom: form.prenom,
          telephone: form.telephone,
          status: form.status,
          campus_id: form.campus_id ? Number(form.campus_id) : undefined,
          ecole_id: form.ecole_id ? Number(form.ecole_id) : undefined,
          service_id: form.service_id ? Number(form.service_id) : undefined,
          universite_id: form.universite_id ? Number(form.universite_id) : undefined,
        });
        setMessage('Compte mis à jour.');
      } else {
        await api.createAccount(payload);
        setMessage('Compte créé.');
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadAccounts();
    } catch (error: any) {
      setMessage(error.message || 'Action impossible.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (account: any) => {
    setSelectedAccount(null);
    setEditingId(account.id_compte);
    setForm({
      ...emptyForm,
      role: account.roles?.[0] || account.role_principal,
      email: account.email,
      password: '',
      nom: account.personne?.nom || '',
      prenom: account.personne?.prenom || '',
      telephone: account.personne?.telephone || '',
      status: account.status,
      campus_id: account.scope_ids?.campus_id || '',
      ecole_id: account.scope_ids?.ecole_id || '',
      service_id: account.scope_ids?.service_id || '',
      universite_id: account.scope_ids?.universite_id || '',
    });
  };

  const deleteAccount = async (account: any) => {
    const label = `${account.personne?.prenom || ''} ${account.personne?.nom || ''}`.trim() || account.email;
    if (!confirm(`Voulez-vous vraiment supprimer définitivement ${label} de l'application ?`)) return;

    setDeletingId(account.id_compte);
    setMessage('');
    try {
      await api.deleteAccount(account.id_compte);
      setSelectedAccount(null);
      if (editingId === account.id_compte) {
        setEditingId(null);
        setForm(emptyForm);
      }
      setMessage('Utilisateur supprimé.');
      await loadAccounts();
    } catch (error: any) {
      setMessage(error.message || "Impossible de supprimer l'utilisateur.");
    } finally {
      setDeletingId(null);
    }
  };

  const displayedAccounts = useMemo(() => accounts, [accounts]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Comptes utilisateurs</h1>
        <p className="mt-1 text-sm text-slate-500">Consulter les comptes, filtrer par rôle et vérifier les informations saisies par les candidats.</p>
      </div>

      <form onSubmit={submit} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <UserPlus size={20} className="text-blue-700" />
          <h2 className="font-semibold text-slate-900">{editingId ? 'Modifier le compte' : 'Créer un compte'}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">
            Rôle
            <select disabled={!!editingId} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {creatableRoles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Email
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Mot de passe
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" type="password" required={!editingId} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editingId ? 'Laisser vide pour garder' : ''} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Nom
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Prénom
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" required value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Téléphone
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
          </label>
          {form.role !== 'SUPER_ADMIN' && form.role !== 'PRESIDENT' && (
            <label className="text-sm font-medium text-slate-700">
              Campus
              <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" value={form.campus_id} onChange={(e) => setForm({ ...form, campus_id: e.target.value })}>
                <option value="">Auto si vide</option>
                {campuses.map((campus) => (
                  <option key={campus.id_campus} value={campus.id_campus}>{campus.nom} - {campus.ville}</option>
                ))}
              </select>
            </label>
          )}
          {['AGENT_SCOLARITE', 'PROFESSEUR'].includes(form.role) && (
            <label className="text-sm font-medium text-slate-700">
              École
              <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" value={form.ecole_id} onChange={(e) => setForm({ ...form, ecole_id: e.target.value })}>
                <option value="">Auto si vide</option>
                {ecoles.map((ecole) => (
                  <option key={ecole.id_ecole} value={ecole.id_ecole}>{ecole.nom}</option>
                ))}
              </select>
            </label>
          )}
          {form.role === 'PRESIDENT' && (
            <label className="text-sm font-medium text-slate-700">
              Université ID
              <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" type="number" value={form.universite_id} onChange={(e) => setForm({ ...form, universite_id: e.target.value })} placeholder="Auto si vide" />
            </label>
          )}
          {editingId && (
            <label className="text-sm font-medium text-slate-700">
              Statut
              <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" value={form.status || 'ACTIF'} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="ACTIF">Actif</option>
                <option value="INACTIF">Inactif</option>
                <option value="SUSPENDU">Suspendu</option>
              </select>
            </label>
          )}
        </div>
        <div className="mt-5 flex items-center gap-3">
          <button disabled={saving} className="inline-flex items-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
            {saving ? <Loader2 size={17} className="mr-2 animate-spin" /> : <Save size={17} className="mr-2" />}
            {editingId ? 'Enregistrer' : 'Créer le compte'}
          </button>
          {editingId && (
            <button type="button" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600" onClick={() => { setEditingId(null); setForm(emptyForm); }}>
              Annuler
            </button>
          )}
          {message && <span className="text-sm text-slate-600">{message}</span>}
        </div>
      </form>

      <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="font-semibold text-slate-900">Liste des comptes</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select className="rounded-lg border border-slate-200 px-3 py-2 text-sm" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              {filterRoles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm sm:w-72" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Recherche nom, email, téléphone..." />
            </div>
            <button className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold" onClick={() => loadAccounts()}>Filtrer</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center p-10 text-slate-400"><Loader2 className="animate-spin" /></div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Utilisateur</th>
                  <th className="px-5 py-3">Rôles</th>
                  <th className="px-5 py-3">Téléphone</th>
                  <th className="px-5 py-3">Scope / dossier</th>
                  <th className="px-5 py-3">Statut</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedAccounts.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Aucun compte trouvé</td></tr>
                ) : displayedAccounts.map((account) => (
                  <tr key={account.id_compte} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{account.personne?.prenom} {account.personne?.nom}</p>
                      <p className="text-xs text-slate-500">{account.email}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{account.roles?.join(', ') || account.role_principal}</td>
                    <td className="px-5 py-3 text-slate-500">{account.personne?.telephone || '-'}</td>
                    <td className="px-5 py-3 text-slate-500">
                      {account.candidat ? candidateStatus(account) : account.scope}
                    </td>
                    <td className="px-5 py-3"><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">{account.status}</span></td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                      <button className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100" onClick={() => setSelectedAccount(account)}>
                        <Eye size={14} /> Détails
                      </button>
                      <button
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                        disabled={deletingId === account.id_compte}
                        onClick={() => deleteAccount(account)}
                      >
                        {deletingId === account.id_compte ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        Supprimer
                      </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedAccount && (
        <AccountDetailsModal
          account={selectedAccount}
          onClose={() => setSelectedAccount(null)}
          onEdit={edit}
          campusName={campusName}
          ecoleName={ecoleName}
          filiereName={filiereName}
        />
      )}
    </div>
  );
};

const AccountDetailsModal = ({
  account,
  onClose,
  onEdit,
  campusName,
  ecoleName,
  filiereName,
}: {
  account: any;
  onClose: () => void;
  onEdit: (account: any) => void;
  campusName: (id: any) => React.ReactNode;
  ecoleName: (id: any) => React.ReactNode;
  filiereName: (id: any) => React.ReactNode;
}) => {
  const isCandidate = account.roles?.includes('CANDIDAT');
  const draft = account.admission_draft?.formData || {};
  const missing = isCandidate ? missingCandidateFields(account) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Détails du compte</h2>
            <p className="text-sm text-slate-500">{account.personne?.prenom} {account.personne?.nom} · {account.email}</p>
          </div>
          <div className="flex items-center gap-2">
            {!isCandidate && (
              <button onClick={() => onEdit(account)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <Edit3 size={15} /> Modifier
              </button>
            )}
            <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700"><X size={20} /></button>
          </div>
        </div>

        <div className="max-h-[calc(90vh-76px)] space-y-5 overflow-y-auto bg-slate-50/70 p-6">
          <Section title="Informations générales">
            <div className="grid gap-3 md:grid-cols-4">
              <Info label="Nom complet" value={`${account.personne?.prenom || ''} ${account.personne?.nom || ''}`.trim() || '-'} />
              <Info label="Email" value={account.email} />
              <Info label="Téléphone" value={<PhoneLink phone={account.personne?.telephone || draft.phone} />} />
              <Info label="Rôles" value={account.roles?.join(', ') || account.role_principal} />
              <Info label="Statut" value={account.status} />
              <Info label="Scope" value={account.scope || '-'} />
              <Info label="Créé le" value={formatDateTime(account.date_creation)} />
              <Info label="Dernière connexion" value={formatDateTime(account.derniere_connexion)} />
            </div>
          </Section>

          {isCandidate && (
            <>
              <Section title="Suivi candidat">
                <div className="grid gap-3 md:grid-cols-4">
                  <Info label="Code candidat" value={account.candidat?.code_candidat || '-'} />
                  <Info label="Dossier" value={candidateStatus(account)} />
                  <Info label="Étape brouillon" value={account.admission_draft ? `Étape ${account.admission_draft.currentStep}` : 'Aucun brouillon'} />
                  <Info label="Dernière saisie" value={formatDateTime(account.admission_draft?.updatedAt)} />
                </div>
                {missing.length > 0 && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    <div className="mb-2 flex items-center gap-2 font-semibold">
                      <AlertTriangle size={16} /> Informations à compléter
                    </div>
                    <p>{missing.join(', ')}</p>
                  </div>
                )}
              </Section>

              <Section title="Données saisies par le candidat">
                <div className="grid gap-3 md:grid-cols-4">
                  <Info label="Nom" value={displayValue(draft.nom || account.personne?.nom)} />
                  <Info label="Prénom" value={displayValue(draft.prenom || account.personne?.prenom)} />
                  <Info label="Email" value={displayValue(draft.email || account.email)} />
                  <Info label="Téléphone" value={<PhoneLink phone={draft.phone || account.personne?.telephone} />} />
                  <Info label="Date naissance" value={displayValue(draft.birthDate)} />
                  <Info label="Nationalité" value={displayValue(draft.nationality)} />
                  <Info label="Sexe" value={displayValue(draft.gender)} />
                  <Info label="Adresse" value={displayValue(draft.address)} wide />
                  <Info label="Type document" value={displayValue(draft.documentType)} />
                  <Info label="N° document" value={displayValue(draft.identityDocumentNumber)} />
                  <Info label="CNE / Massar" value={displayValue(draft.cne)} />
                  <Info label="Bourse" value={draft.scholarshipRequested ? 'Demandée' : 'Non demandée'} />
                </div>
              </Section>

              <Section title="Formation, notes et voeux">
                <div className="grid gap-3 md:grid-cols-4">
                  <Info label="Diplôme" value={displayValue(draft.diplomaType)} />
                  <Info label="Type Bac" value={displayValue(draft.bacType || draft.bacTypeOther)} />
                  <Info label="Bac+2" value={displayValue([draft.bac2DiplomaType, draft.bac2Field].filter(Boolean).join(' - '))} />
                  <Info label="Bac+3" value={displayValue([draft.bac3DiplomaType, draft.bac3Field].filter(Boolean).join(' - '))} />
                  <Info label="Note régionale" value={score(draft.noteRegionale)} />
                  <Info label="Note nationale" value={score(draft.noteNationale)} />
                  <Info label="Moyenne Bac" value={score(draft.noteBacTotal)} />
                  <Info label="Notes S1-S6" value={semesterScores(draft)} wide />
                </div>
                <div className="mt-4 overflow-x-auto rounded-xl border border-slate-100 bg-white">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-400">
                      <tr>
                        <th className="px-4 py-3 text-left">Ordre</th>
                        <th className="px-4 py-3 text-left">Type</th>
                        <th className="px-4 py-3 text-left">Campus</th>
                        <th className="px-4 py-3 text-left">École</th>
                        <th className="px-4 py-3 text-left">Formation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(draft.programChoices || []).length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Aucun voeu saisi</td></tr>
                      ) : draft.programChoices.map((choice: any, index: number) => (
                        <tr key={`${choice.formationId || 'empty'}-${index}`}>
                          <td className="px-4 py-3 font-semibold text-blue-700">Voeu {index + 1}</td>
                          <td className="px-4 py-3">{displayValue(choice.programType)}</td>
                          <td className="px-4 py-3">{campusName(choice.campusId)}</td>
                          <td className="px-4 py-3">{ecoleName(choice.schoolId)}</td>
                          <td className="px-4 py-3 font-medium text-slate-700">{filiereName(choice.formationId)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Section>

              <Section title="Documents sauvegardés">
                <div className="grid gap-3 md:grid-cols-3">
                  {documentFields.map(([key, label]) => <DocumentInfo key={key} label={label} url={draft[key]} />)}
                </div>
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
    <h3 className="mb-4 font-semibold text-slate-900">{title}</h3>
    {children}
  </section>
);

const Info = ({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) => (
  <div className={`rounded-xl border border-slate-100 bg-slate-50 p-3 ${wide ? 'md:col-span-2' : ''}`}>
    <p className="text-xs font-semibold uppercase text-slate-400">{label}</p>
    <div className="mt-1 break-words text-sm font-semibold text-slate-900">{value}</div>
  </div>
);

const PhoneLink = ({ phone }: { phone?: string }) => {
  if (!phone) return <>-</>;
  return <a className="text-blue-700 hover:underline" href={`tel:${phone}`}>{phone}</a>;
};

const DocumentInfo = ({ label, url }: { label: string; url?: string }) => {
  const href = resolveApiFileUrl(url);
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm font-semibold text-blue-700 hover:bg-blue-100">
      <FileText size={16} /> {label}
    </a>
  ) : (
    <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm text-slate-400">
      <FileText size={16} /> {label} absent
    </div>
  );
};

const candidateStatus = (account: any) => {
  const dossier = account.candidat?.latest_dossier;
  if (!dossier) return 'Dossier non soumis';
  return `Dossier #${dossier.id_dossier} - ${dossier.statut}`;
};

const missingCandidateFields = (account: any) => {
  const draft = account.admission_draft?.formData || {};
  return candidateRequiredFields
    .filter(([key]) => {
      const value = key === 'email'
        ? draft.email || account.email
        : key === 'phone'
          ? draft.phone || account.personne?.telephone
          : draft[key];
      return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
    })
    .map(([, label]) => label);
};

const displayValue = (value: any) => {
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  return String(value);
};

const score = (value: any) => value === null || value === undefined || value === '' ? '-' : `${value}/20`;

const semesterScores = (draft: any) =>
  ['notesS1', 'notesS2', 'notesS3', 'notesS4', 'notesS5', 'notesS6']
    .map((key, index) => `S${index + 1}: ${draft[key] || '-'}`)
    .join(' · ');

const formatDateTime = (value?: string) =>
  value ? new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '-';

export default AccountsPage;
