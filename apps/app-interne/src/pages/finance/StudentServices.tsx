import React, { useEffect, useMemo, useState } from 'react';
import { Bus, CalendarDays, Check, Home, Loader2, Pencil, Save, Search, Users, WalletCards, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';

const DEFAULT_SERVICE_PRICE = 3000;
const DEFAULT_DOUBLE_MONTHLY = 750;
const DEFAULT_SINGLE_MONTHLY = 1500;
const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;
const servicePeriods = [
  { value: '1_MOIS', label: 'Mensuel', detail: '1 mois', months: 1 },
  { value: '3_MOIS', label: 'Trimestriel', detail: '3 mois', months: 3 },
  { value: '6_MOIS', label: 'Semestriel', detail: '6 mois', months: 6 },
  { value: 'ANNEE', label: 'Annuel', detail: '12 mois', months: 12 },
] as const;
const logementTypes = [
  { value: 'DOUBLE', label: 'Chambre double' },
  { value: 'INDIVIDUELLE', label: 'Chambre individuelle' },
] as const;

const getPeriod = (value?: string) => servicePeriods.find(period => period.value === value) || servicePeriods[0];
const getLogementLabel = (value?: string) => logementTypes.find(type => type.value === value)?.label || 'Chambre double';
const getLogementTarif = (type: string | undefined, tarifs: any) => (
  type === 'INDIVIDUELLE'
    ? Number(tarifs.logement_individuelle || DEFAULT_SINGLE_MONTHLY * 12)
    : Number(tarifs.logement_double || tarifs.internat || DEFAULT_DOUBLE_MONTHLY * 12)
);
const getMonthlyLogementTarif = (type: string | undefined, tarifs: any) => getLogementTarif(type, tarifs) / 12;
const toDateInputValue = (value?: string | null) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString().slice(0, 10) : date.toISOString().slice(0, 10);
};
const formatDate = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('fr-FR');
};
const addMonthsToDate = (value: string, months: number) => {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1 + months, day);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR');
};
const formatName = (firstName?: string, lastName?: string) => (
  `${firstName || ''} ${lastName || ''}`.trim().toLocaleLowerCase('fr-FR')
    .replace(/(^|[\s'-])\p{L}/gu, letter => letter.toLocaleUpperCase('fr-FR')) || 'Étudiant'
);

const StudentServicesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<number, any>>({});
  const [editingStudentId, setEditingStudentId] = useState<number | null>(null);
  const [savingStudentId, setSavingStudentId] = useState<number | null>(null);
  const [canEditPrices, setCanEditPrices] = useState(false);
  const [tarifDraft, setTarifDraft] = useState({
    montant_transport: DEFAULT_SERVICE_PRICE,
    montant_logement_double: DEFAULT_DOUBLE_MONTHLY,
    montant_logement_individuelle: DEFAULT_SINGLE_MONTHLY,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['finance-student-services'],
    queryFn: () => api.getStudentServices(),
  });
  const students = data?.data || [];
  const tarifs = data?.tarifs || {
    transport: DEFAULT_SERVICE_PRICE,
    internat: DEFAULT_DOUBLE_MONTHLY * 12,
    logement_double: DEFAULT_DOUBLE_MONTHLY * 12,
    logement_individuelle: DEFAULT_SINGLE_MONTHLY * 12,
  };

  useEffect(() => {
    setTarifDraft({
      montant_transport: Number(tarifs.transport || DEFAULT_SERVICE_PRICE),
      montant_logement_double: Number(tarifs.logement_double || tarifs.internat || DEFAULT_DOUBLE_MONTHLY * 12) / 12,
      montant_logement_individuelle: Number(tarifs.logement_individuelle || DEFAULT_SINGLE_MONTHLY * 12) / 12,
    });
  }, [tarifs.transport, tarifs.internat, tarifs.logement_double, tarifs.logement_individuelle]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('fr-FR');
    return students.filter((student: any) => (
      `${student.prenom || ''} ${student.nom || ''} ${student.code_apogee || ''} ${student.filiere || ''}`
        .toLocaleLowerCase('fr-FR').includes(term)
    ));
  }, [students, search]);

  const buildDraft = (student: any) => ({
    transport_actif: Boolean(student.transport_actif),
    internat_actif: Boolean(student.internat_actif),
    type_logement: student.type_logement || 'DOUBLE',
    periode_paiement_services: student.periode_paiement_services || '1_MOIS',
    date_debut_service: toDateInputValue(student.date_debut_service),
    statut_paiement: student.statut_paiement || 'A_PAYER',
  });
  const getDraft = (student: any) => drafts[student.id_etudiant] || buildDraft(student);
  const updateDraft = (student: any, patch: any) => {
    setDrafts(previous => ({ ...previous, [student.id_etudiant]: { ...getDraft(student), ...patch } }));
  };
  const startEditing = (student: any) => {
    setDrafts(previous => ({ ...previous, [student.id_etudiant]: buildDraft(student) }));
    setEditingStudentId(student.id_etudiant);
  };
  const cancelEditing = (studentId: number) => {
    setDrafts(previous => {
      const next = { ...previous };
      delete next[studentId];
      return next;
    });
    setEditingStudentId(null);
  };

  const saveServices = async (student: any) => {
    const draft = getDraft(student);
    try {
      setSavingStudentId(student.id_etudiant);
      await api.updateStudentService(student.id_etudiant, {
        transport_actif: Boolean(draft.transport_actif),
        internat_actif: Boolean(draft.internat_actif),
        montant_transport: draft.transport_actif ? Number(tarifs.transport || DEFAULT_SERVICE_PRICE) : 0,
        montant_internat: draft.internat_actif ? getLogementTarif(draft.type_logement, tarifs) : 0,
        type_logement: draft.type_logement || 'DOUBLE',
        periode_paiement_services: draft.periode_paiement_services || '1_MOIS',
        date_debut_service: draft.date_debut_service || toDateInputValue(null),
        statut_paiement: draft.transport_actif || draft.internat_actif ? draft.statut_paiement || 'A_PAYER' : 'PAYE',
      });
      cancelEditing(student.id_etudiant);
      await queryClient.invalidateQueries({ queryKey: ['finance-student-services'] });
    } catch {
      alert("Erreur lors de l'enregistrement des services.");
    } finally {
      setSavingStudentId(null);
    }
  };

  const saveTarifs = async () => {
    try {
      await api.updateStudentServiceTarifs({
        montant_transport: Number(tarifDraft.montant_transport || 0),
        montant_logement_double: Number(tarifDraft.montant_logement_double || 0),
        montant_logement_individuelle: Number(tarifDraft.montant_logement_individuelle || 0),
      });
      setCanEditPrices(false);
      setDrafts({});
      await queryClient.invalidateQueries({ queryKey: ['finance-student-services'] });
    } catch {
      alert("Erreur lors de l'enregistrement des tarifs.");
    }
  };

  const totals = useMemo(() => ({
    students: students.length,
    transport: students.filter((student: any) => student.transport_actif).length,
    internat: students.filter((student: any) => student.internat_actif).length,
    amount: students.reduce((sum: number, student: any) => (
      student.statut_paiement === 'PAYE' ? sum : sum + Number(student.montant_total_services || 0)
    ), 0),
  }), [students]);

  if (isLoading) return <div className="flex flex-col items-center p-12 text-slate-400"><Loader2 className="mb-3 animate-spin" /><p>Chargement des services étudiants...</p></div>;
  if (isError) return <div className="rounded-lg border border-red-100 bg-red-50 p-8 text-red-700">Erreur de chargement des services étudiants.</div>;

  return (
    <div className="space-y-5 pb-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Gestion financière</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Services des étudiants</h1>
        <p className="mt-1 text-sm text-slate-500">Suivez les services attribués, les échéances et les montants à recouvrer.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicateurs des services étudiants">
        <KpiCard label="Total étudiants" value={String(totals.students)} meta="Étudiants suivis" icon={<Users size={20} />} iconClass="bg-slate-100 text-slate-700" />
        <KpiCard label="Services transport" value={String(totals.transport)} meta="Abonnements actifs" icon={<Bus size={20} />} iconClass="bg-blue-50 text-blue-700" />
        <KpiCard label="Services logement" value={String(totals.internat)} meta="Chambres attribuées" icon={<Home size={20} />} iconClass="bg-violet-50 text-violet-700" />
        <KpiCard label="Total à recouvrer" value={money(totals.amount)} meta="Échéances en attente" icon={<WalletCards size={20} />} iconClass="bg-blue-900 text-white" valueClass="text-blue-800" />
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative w-full max-w-2xl">
            <span className="sr-only">Rechercher un étudiant</span>
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher par nom, filière ou code Apogée..." className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100" />
          </label>
          <button onClick={() => setCanEditPrices(value => !value)} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><Pencil size={15} /> {canEditPrices ? 'Fermer les tarifs' : 'Modifier les prix'}</button>
        </div>
        {canEditPrices && <PriceEditor values={tarifDraft} onChange={setTarifDraft} onSave={saveTarifs} />}
      </section>

      <section aria-label="Liste des étudiants">
        <div className="hidden grid-cols-[1.25fr_2.6fr_1.45fr_.75fr_.9fr] gap-6 px-6 pb-2 text-xs font-semibold uppercase text-slate-400 lg:grid">
          <span>Profil étudiant</span><span>Services attribués</span><span>Calendrier & échéances</span><span>Solde</span><span>Actions</span>
        </div>
        <div className="space-y-3">
          {filtered.map((student: any) => {
            const isEditing = editingStudentId === student.id_etudiant;
            const draft = getDraft(student);
            const period = getPeriod(isEditing ? draft.periode_paiement_services : student.periode_paiement_services);
            const transportAmount = Number(tarifs.transport || DEFAULT_SERVICE_PRICE);
            const logementType = isEditing ? draft.type_logement : student.type_logement;
            const annualTotal = (draft.transport_actif ? transportAmount : 0) + (draft.internat_actif ? getLogementTarif(draft.type_logement, tarifs) : 0);
            const dueAmount = isEditing ? annualTotal * period.months / 12 : (student.statut_paiement === 'PAYE' ? 0 : Number(student.montant_total_services || 0));
            const nextDate = isEditing ? addMonthsToDate(draft.date_debut_service, period.months) : formatDate(student.date_prochain_paiement_service);
            const endDate = isEditing ? addMonthsToDate(draft.date_debut_service, 12 - period.months) : formatDate(student.date_fin_paiement_service);
            const status = isEditing ? draft.statut_paiement : student.statut_paiement;

            return (
              <article key={student.id_etudiant} className={`overflow-hidden rounded-lg border bg-white shadow-sm transition ${isEditing ? 'border-blue-300 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-300'}`}>
                <div className="grid gap-6 p-6 lg:grid-cols-[1.25fr_2.6fr_1.45fr_.75fr_.9fr] lg:items-center">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-950">{formatName(student.prenom, student.nom)}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{student.filiere || 'Filière non renseignée'}{student.niveau ? ` - ${student.niveau}` : ''}</p>
                    {student.code_apogee && <p className="mt-1 text-xs text-slate-400">Apogée {student.code_apogee}</p>}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!isEditing && student.transport_actif && <ServiceBadge icon={<Bus size={14} />} className="bg-blue-50 text-blue-800">Transport · {money(transportAmount)} / an</ServiceBadge>}
                    {!isEditing && student.internat_actif && <ServiceBadge icon={<Home size={14} />} className="bg-violet-50 text-violet-800">Logement ({getLogementLabel(logementType).replace('Chambre ', '')}) · {money(getMonthlyLogementTarif(logementType, tarifs))} / mois</ServiceBadge>}
                    {!isEditing && !student.transport_actif && !student.internat_actif && <span className="rounded-md bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">Aucun service attribué</span>}
                    {isEditing && <ServiceEditor student={student} draft={draft} updateDraft={updateDraft} tarifs={tarifs} />}
                  </div>

                  <div>
                    {isEditing ? (
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                        <label className="text-xs font-semibold text-slate-500">Fréquence<select value={draft.periode_paiement_services} onChange={event => updateDraft(student, { periode_paiement_services: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700">{servicePeriods.map(item => <option key={item.value} value={item.value}>{item.label} ({item.detail})</option>)}</select></label>
                        <label className="text-xs font-semibold text-slate-500">Début du service<input type="date" value={draft.date_debut_service} onChange={event => updateDraft(student, { date_debut_service: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs text-slate-700" /></label>
                      </div>
                    ) : <><p className="text-sm font-semibold text-slate-800">{period.label} <span className="font-normal text-slate-400">({period.detail})</span></p><p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700"><CalendarDays size={14} className="text-blue-600" /> Prochain : {nextDate}</p></>}
                    <p className="mt-2 text-xs text-slate-400">Fin : {endDate}</p>
                  </div>

                  <div><p className={`text-lg font-bold ${dueAmount === 0 ? 'text-emerald-600' : 'text-slate-950'}`}>{money(dueAmount)}</p><p className="mt-1 text-xs text-slate-400">Échéance actuelle</p></div>

                  <div className="flex flex-col items-start gap-2 lg:items-stretch">
                    <PaymentStatus status={status} />
                    {!isEditing ? <button onClick={() => startEditing(student)} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><Pencil size={14} /> Gérer</button> : <>
                      <div className="flex gap-2 lg:flex-col xl:flex-row">
                        <button onClick={() => cancelEditing(student.id_etudiant)} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><X size={14} /> Annuler</button>
                        <button onClick={() => saveServices(student)} disabled={savingStudentId === student.id_etudiant} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-blue-900 px-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{savingStudentId === student.id_etudiant ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Enregistrer</button>
                      </div>
                      <select value={draft.statut_paiement} onChange={event => updateDraft(student, { statut_paiement: event.target.value })} className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"><option value="A_PAYER">À payer</option><option value="PAYE">Payé</option></select>
                    </>}
                  </div>
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && <div className="rounded-lg border border-dashed border-slate-300 bg-white px-5 py-12 text-center text-sm text-slate-500">Aucun étudiant ne correspond à votre recherche.</div>}
        </div>
      </section>
    </div>
  );
};

const KpiCard = ({ label, value, meta, icon, iconClass, valueClass = 'text-slate-950' }: any) => (
  <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase text-slate-500">{label}</p><p className={`mt-2 text-2xl font-bold ${valueClass}`}>{value}</p></div><span className={`grid h-10 w-10 place-items-center rounded-lg ${iconClass}`}>{icon}</span></div>
    <p className="mt-3 text-xs text-slate-400">{meta}</p>
  </article>
);

const ServiceBadge = ({ icon, className, children }: any) => <span className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold ${className}`}>{icon}{children}</span>;

const PaymentStatus = ({ status }: { status: string }) => (
  <span className={`inline-flex w-fit items-center gap-2 text-xs font-semibold ${status === 'PAYE' ? 'text-emerald-700' : 'text-orange-700'}`}><span className={`h-2 w-2 rounded-full ${status === 'PAYE' ? 'bg-emerald-500' : 'bg-orange-500'}`} />{status === 'PAYE' ? 'Payé' : 'À payer'}</span>
);

const ServiceEditor = ({ student, draft, updateDraft, tarifs }: any) => (
  <div className="grid w-full gap-3 sm:grid-cols-2">
    <label className={`flex min-h-[116px] cursor-pointer flex-col rounded-lg border p-4 transition ${draft.transport_actif ? 'border-blue-300 bg-blue-50 text-blue-900' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
      <span className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={draft.transport_actif} onChange={event => updateDraft(student, { transport_actif: event.target.checked })} /><Bus size={15} /> Transport</span>
      <span className="mt-auto block text-base font-bold text-slate-950">{money(Number(tarifs.transport || DEFAULT_SERVICE_PRICE))} <small className="text-xs font-medium text-slate-500">/ an</small></span>
      <span className="mt-1 text-xs font-normal text-slate-500">Tarif annuel du service</span>
    </label>
    <div className={`min-h-[116px] rounded-lg border p-4 transition ${draft.internat_actif ? 'border-violet-300 bg-violet-50' : 'border-slate-200 bg-slate-50'}`}>
      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-violet-800"><input type="checkbox" checked={draft.internat_actif} onChange={event => updateDraft(student, { internat_actif: event.target.checked })} /><Home size={15} /> Logement</label>
      <select value={draft.type_logement} onChange={event => updateDraft(student, { type_logement: event.target.value })} disabled={!draft.internat_actif} className="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 disabled:bg-slate-100">{logementTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}</select>
      <p className="mt-2 text-base font-bold text-slate-950">{money(getMonthlyLogementTarif(draft.type_logement, tarifs))} <span className="text-xs font-medium text-slate-500">/ mois</span></p>
    </div>
  </div>
);

const PriceEditor = ({ values, onChange, onSave }: any) => (
  <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 md:grid-cols-[1fr_1fr_1fr_auto]">
    {[['Tarif transport / an', 'montant_transport'], ['Chambre double / mois', 'montant_logement_double'], ['Chambre individuelle / mois', 'montant_logement_individuelle']].map(([label, key]) => (
      <label key={key} className="text-xs font-semibold text-slate-500">{label}<input type="number" min={0} step="0.01" value={values[key]} onChange={event => onChange((previous: any) => ({ ...previous, [key]: Number(event.target.value) }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-blue-500" /></label>
    ))}
    <button onClick={onSave} className="self-end inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 text-sm font-semibold text-white hover:bg-blue-800"><Save size={15} /> Enregistrer</button>
  </div>
);

export default StudentServicesPage;
