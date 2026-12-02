import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Download, ExternalLink, FileText, Loader2, Search, X, XCircle } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { jsPDF } from 'jspdf';
import { api, resolveApiFileUrl } from '../../lib/api';
import { downloadFinanceInvoicePdf } from '../../lib/financeInvoicePdf';

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;

const statusStyles: Record<string, string> = {
  EN_ATTENTE: 'bg-amber-50 text-amber-700 border-amber-100',
  VALIDE: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  REFUSE: 'bg-red-50 text-red-700 border-red-100',
};

const isServicePayment = (payment: any) => {
  const type = String(payment?.type_paiement || '').toUpperCase();
  return type.includes('INTERNAT') || type.includes('TRANSPORT') || String(payment?.reference || '').toUpperCase().startsWith('SERVICE-');
};

const PaymentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [cashDossier, setCashDossier] = useState<any | null>(null);
  const [reviewPayment, setReviewPayment] = useState<any | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['finance-dossiers'],
    queryFn: () => api.getFinanceDossiers(),
  });

  const dossiers = data?.data || [];

  const studentReceipts = useMemo(() => {
    return dossiers
      .flatMap((dossier: any) => (dossier.paiements || [])
        .filter((payment: any) => !payment.annule && payment.recu_url && payment.mode_paiement === 'VIREMENT')
        .map((payment: any) => ({ ...payment, dossier })))
      .sort((a: any, b: any) => new Date(b.date_paiement).getTime() - new Date(a.date_paiement).getTime());
  }, [dossiers]);

  const filteredReceipts = useMemo(() => {
    const term = search.toLowerCase();
    return studentReceipts.filter((payment: any) => {
      const person = payment.dossier?.etudiant?.personne || {};
      const name = `${person.prenom || ''} ${person.nom || ''}`.toLowerCase();
      const code = payment.dossier?.etudiant?.code_apogee?.toLowerCase?.() || '';
      const reference = payment.reference?.toLowerCase?.() || '';
      return name.includes(term) || code.includes(term) || reference.includes(term);
    });
  }, [studentReceipts, search]);

  const filteredDossiers = useMemo(() => {
    const term = search.toLowerCase();
    return dossiers.filter((dossier: any) => {
      const person = dossier.etudiant?.personne || {};
      const name = `${person.prenom || ''} ${person.nom || ''}`.toLowerCase();
      const code = dossier.etudiant?.code_apogee?.toLowerCase?.() || '';
      return name.includes(term) || code.includes(term);
    });
  }, [dossiers, search]);

  const getPaidValidated = (dossier: any) => {
    return (dossier?.paiements || [])
      .filter((p: any) => !p.annule && !isServicePayment(p) && (p.statut_validation || 'VALIDE') === 'VALIDE')
      .reduce((sum: number, p: any) => sum + Number(p.montant), 0);
  };

  const getNetTotal = (dossier: any) => Number(dossier?.montant_scolarite_net ?? dossier?.montant_net ?? dossier?.montant_total_a_payer ?? dossier?.montant_total ?? 0);

  const getBalance = (dossier: any) => Math.max(0, getNetTotal(dossier) - getPaidValidated(dossier));

  const counters = useMemo(() => {
    const waiting = studentReceipts.filter((p: any) => p.statut_validation === 'EN_ATTENTE').length;
    const validated = studentReceipts.filter((p: any) => (p.statut_validation || 'VALIDE') === 'VALIDE').length;
    const refused = studentReceipts.filter((p: any) => p.statut_validation === 'REFUSE').length;
    return { waiting, validated, refused, total: studentReceipts.length };
  }, [studentReceipts]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['finance-dossiers'] });

  const downloadInvoice = async (payment: any, dossier: any, invoice?: any) => {
    const servicePayment = isServicePayment({ ...payment, type_paiement: invoice?.type_paiement || payment?.type_paiement });
    const paidValidated = (dossier?.paiements || [])
      .filter((p: any) => !p.annule && !isServicePayment(p) && (p.statut_validation || 'VALIDE') === 'VALIDE' && p.id_paiement !== payment.id_paiement)
      .reduce((sum: number, p: any) => sum + Number(p.montant), 0) + Number(payment.montant || 0);
    const total = getNetTotal(dossier);
    const balance = Math.max(0, total - paidValidated);
    await downloadFinanceInvoicePdf({ invoice, dossier, payment, balance: servicePayment ? undefined : balance });
  };

  const createInvoiceAndDownload = async (payment: any, dossier: any, mode: 'CASH' | 'VIREMENT') => {
    const invoice = await api.createFinanceInvoice({
      dossier_id: dossier.id_dossier,
      paiement_id: payment.id_paiement,
      montant: Number(payment.montant),
      type_paiement: payment.type_paiement || 'Scolarité',
      mode_reglement: mode,
      reference: payment.reference,
      statut: 'EMISE',
    });
    await downloadInvoice(payment, dossier, invoice);
    return invoice;
  };

  const submitTransferReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reviewPayment) return;

    const formData = new FormData(event.currentTarget);
    const amount = Number(formData.get('montant'));
    if (!amount || amount <= 0) {
      alert('Montant valide requis.');
      return;
    }

    try {
      const updated = await api.validateFinancePayment(reviewPayment.id_paiement, { statut: 'VALIDE', montant: amount });
      await createInvoiceAndDownload({ ...reviewPayment, ...updated, montant: amount, statut_validation: 'VALIDE' }, reviewPayment.dossier, 'VIREMENT');
      setReviewPayment(null);
      refresh();
    } catch {
      alert("Erreur lors de la validation du reçu.");
    }
  };

  const rejectTransfer = async () => {
    if (!reviewPayment) return;
    try {
      await api.validateFinancePayment(reviewPayment.id_paiement, { statut: 'REFUSE', montant: Number(reviewPayment.montant) });
      setReviewPayment(null);
      refresh();
    } catch {
      alert("Erreur lors du refus du reçu.");
    }
  };

  const downloadReceipt = (payment: any) => {
    const dossier = payment.dossier || {};
    const student = dossier.etudiant?.personne || {};
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`Reçu étudiant #${payment.id_paiement}`, 14, 18);
    doc.setFontSize(11);
    doc.text(`Étudiant: ${student.prenom || ''} ${student.nom || ''}`, 14, 34);
    doc.text(`Mode: ${payment.mode_paiement}`, 14, 44);
    doc.text(`Reference: ${payment.reference || '-'}`, 14, 54);
    doc.text(`Montant valide/declare: ${money(Number(payment.montant))}`, 14, 64);
    doc.text(`Statut: ${payment.statut_validation || 'VALIDE'}`, 14, 74);
    doc.save(`recu_etudiant_${payment.id_paiement}.pdf`);
  };

  const submitCashPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cashDossier) return;

    const formData = new FormData(event.currentTarget);
    const amount = Number(formData.get('montant'));
    if (!amount || amount <= 0) {
      alert('Montant encaissé valide requis.');
      return;
    }

    const payload = {
      dossier_id: cashDossier.id_dossier,
      montant: amount,
      mode_paiement: 'CASH',
      reference: (formData.get('reference') as string) || `CASH-${Date.now()}`,
    };

    let createdPayment: any | null = null;
    try {
      createdPayment = await api.createPayment(payload);
      await createInvoiceAndDownload({ ...createdPayment, ...payload, statut_validation: 'VALIDE' }, cashDossier, 'CASH');
      setCashDossier(null);
      refresh();
    } catch (error) {
      if (createdPayment?.id_paiement) {
        await api.deletePayment(createdPayment.id_paiement).catch(() => undefined);
        refresh();
      }
      alert(error instanceof Error ? error.message : "Erreur lors de l'encaissement espèces.");
    }
  };

  if (isLoading) {
    return <div className="p-12 flex flex-col items-center text-gray-400"><Loader2 className="animate-spin mb-3" /><p>Chargement des reçus étudiants...</p></div>;
  }

  if (isError) {
    return <div className="p-8 bg-red-50 border border-red-100 text-red-700 rounded-xl">Erreur de chargement des reçus étudiants.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Paiements & Reçus Étudiants</h1>
          <p className="text-sm text-gray-500 mt-1">Réception et validation des virements envoyés depuis les dashboards étudiants</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Reçus reçus', counters.total, 'text-slate-900'],
          ['En attente', counters.waiting, 'text-amber-700'],
          ['Validés', counters.validated, 'text-emerald-700'],
          ['Refusés', counters.refused, 'text-red-700'],
        ].map(([label, value, color]) => (
          <div key={label} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase text-gray-400">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-72 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher par étudiant ou référence..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <FileText size={18} className="text-indigo-600" />
          <h2 className="font-bold text-gray-900">Reçus envoyés par les étudiants</h2>
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['Étudiant', 'Filière', 'Montant déclaré', 'Référence', 'Date', 'Statut', 'Reçu', 'Actions'].map(h => (
                <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-400 uppercase ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredReceipts.map((payment: any) => {
              const dossier = payment.dossier || {};
              const person = dossier.etudiant?.personne || {};
              const inscription = dossier.etudiant?.inscriptions?.[0];
              const status = payment.statut_validation || 'VALIDE';

              return (
                <tr key={payment.id_paiement} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-gray-900">{person.prenom} {person.nom}</p>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{inscription?.filiere?.nom || '-'}</td>
                  <td className="px-5 py-3 font-semibold text-gray-900">{money(Number(payment.montant))}</td>
                  <td className="px-5 py-3 text-gray-600">{payment.reference || '-'}</td>
                  <td className="px-5 py-3 text-gray-600">{new Date(payment.date_paiement).toLocaleDateString('fr-FR')}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full border text-xs font-semibold ${statusStyles[status] || statusStyles.VALIDE}`}>
                      {status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <a href={resolveApiFileUrl(payment.recu_url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                      Ouvrir <ExternalLink size={14} />
                    </a>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => downloadReceipt(payment)} className="p-2 rounded-lg text-slate-700 bg-slate-50" title="Télécharger le reçu envoyé">
                        <Download size={16} />
                      </button>
                      {status === 'VALIDE' && (
                        <button onClick={() => downloadInvoice(payment, payment.dossier)} className="px-3 py-2 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50" title="Générer la facture de confirmation">
                          Facture
                        </button>
                      )}
                      {status === 'EN_ATTENTE' && (
                        <>
                          <button onClick={() => setReviewPayment(payment)} className="px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50" title="Examiner et confirmer le montant">
                            Examiner
                          </button>
                          <button onClick={() => setReviewPayment(payment)} className="p-2 rounded-lg text-red-700 bg-red-50" title="Ouvrir pour refuser">
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredReceipts.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-gray-400">
                  Aucun reçu étudiant soumis pour le moment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Paiements en espèces</h2>
          <p className="text-xs text-gray-500 mt-1">Sélectionnez l'étudiant, saisissez le montant reçu, puis générez la facture.</p>
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['Etudiant', 'Filiere', 'Scolarite totale', 'Taux bourse', 'Scolarite a payer', 'Paye valide', 'Reste scolarite', 'Actions'].map(h => (
                <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredDossiers.map((dossier: any) => {
              const person = dossier.etudiant?.personne || {};
              const inscription = dossier.etudiant?.inscriptions?.[0];
              const paidValidated = getPaidValidated(dossier);
              const total = getNetTotal(dossier);
              const balance = getBalance(dossier);

              return (
                <tr key={dossier.id_dossier} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-gray-900">{person.prenom} {person.nom}</p>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{inscription?.filiere?.nom || '-'}</td>
                  <td className="px-5 py-3 font-semibold text-gray-900">{money(Number(dossier.montant_scolarite_total || dossier.montant_total || 0))}</td>
                  <td className="px-5 py-3 text-emerald-700 font-semibold">{Number(dossier.bourse?.taux || 0)}%</td>
                  <td className="px-5 py-3 font-semibold text-gray-900">{money(total)}</td>
                  <td className="px-5 py-3 text-emerald-700 font-semibold">{money(paidValidated)}</td>
                  <td className="px-5 py-3 text-amber-700 font-semibold">{money(balance)}</td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => setCashDossier(dossier)}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      <CreditCard size={14} /> Espèces
                    </button>
                  </td>
                </tr>
              );
            })}
            {filteredDossiers.length === 0 && (
              <tr><td colSpan={8} className="px-5 py-10 text-center text-gray-400">Aucun étudiant trouvé.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      {cashDossier && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setCashDossier(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg" onClick={event => event.stopPropagation()}>
            <form onSubmit={submitCashPayment}>
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-gray-900">Encaissement espèces</h2>
                  <p className="text-sm text-gray-500">{cashDossier.etudiant?.personne?.prenom} {cashDossier.etudiant?.personne?.nom}</p>
                </div>
                <button type="button" onClick={() => setCashDossier(null)} className="p-2 text-gray-400 hover:text-gray-700"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-4">
                <label className="block text-sm font-medium text-gray-700">
                  Montant reçu de l'étudiant
                  <input name="montant" required type="number" min={1} step="0.01" className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Référence caisse
                  <input name="reference" placeholder="Optionnel" className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </label>
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm text-slate-600">
                  Reste à payer actuel: <strong>{money(getBalance(cashDossier))}</strong>. Le montant encaissé sera enregistré comme paiement confirmé, soustrait du reste à payer, puis une facture sera créée pour la traçabilité.
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-2">
                <button type="button" onClick={() => setCashDossier(null)} className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700">Annuler</button>
                <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700">
                  <CreditCard size={16} /> Confirmer et générer facture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reviewPayment && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setReviewPayment(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl" onClick={event => event.stopPropagation()}>
            <form onSubmit={submitTransferReview}>
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-gray-900">Examen du virement</h2>
                  <p className="text-sm text-gray-500">
                    {reviewPayment.dossier?.etudiant?.personne?.prenom} {reviewPayment.dossier?.etudiant?.personne?.nom}
                  </p>
                </div>
                <button type="button" onClick={() => setReviewPayment(null)} className="p-2 text-gray-400 hover:text-gray-700"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs text-slate-400 font-semibold uppercase">Montant déclaré</p>
                    <p className="font-bold text-slate-900 mt-1">{money(Number(reviewPayment.montant))}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs text-slate-400 font-semibold uppercase">Référence</p>
                    <p className="font-bold text-slate-900 mt-1">{reviewPayment.reference || '-'}</p>
                  </div>
                </div>
                <a href={resolveApiFileUrl(reviewPayment.recu_url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-indigo-600 text-sm font-semibold">
                  Ouvrir la preuve de virement <ExternalLink size={15} />
                </a>
                <label className="block text-sm font-medium text-gray-700">
                  Montant confirmé par l'agent finance
                  <input name="montant" required type="number" min={1} step="0.01" defaultValue={Number(reviewPayment.montant)} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                </label>
                <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-sm text-indigo-700">
                  Après validation, le paiement sera confirmé, le reste à payer sera recalculé, et une facture sera créée/générée pour l'étudiant et l'agent finance.
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-100 flex justify-between gap-2">
                <button type="button" onClick={rejectTransfer} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-700 font-semibold hover:bg-red-100">
                  <XCircle size={16} /> Refuser
                </button>
                <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700">
                  <CheckCircle2 size={16} /> Confirmer et générer facture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;
