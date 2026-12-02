import React, { useMemo } from 'react';
import { Download, FileText, Loader2, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { generateFinanceReportPdf } from '../../lib/financeReportPdf';

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;

const ReportsPage: React.FC = () => {
  const dossiersQuery = useQuery({ queryKey: ['finance-dossiers'], queryFn: () => api.getFinanceDossiers() });
  const boursesQuery = useQuery({ queryKey: ['scholarships-readonly'], queryFn: () => api.getScholarships() });
  const servicesQuery = useQuery({ queryKey: ['finance-student-services'], queryFn: () => api.getStudentServices() });

  const isLoading = dossiersQuery.isLoading || boursesQuery.isLoading || servicesQuery.isLoading;
  const isError = dossiersQuery.isError || boursesQuery.isError || servicesQuery.isError;

  const dossiers = dossiersQuery.data?.data || [];
  const bourses = (Array.isArray(boursesQuery.data) ? boursesQuery.data : boursesQuery.data?.data || []).filter((b: any) => b.decision === 'ATTRIBUEE');
  const services = servicesQuery.data?.data || [];

  const stats = useMemo(() => {
    const payments = dossiers.flatMap((d: any) => (d.paiements || []).map((p: any) => ({ ...p, dossier: d })));
    const validPayments = payments.filter((p: any) => !p.annule && (p.statut_validation || 'VALIDE') === 'VALIDE');
    const pendingTransfers = payments.filter((p: any) => !p.annule && p.mode_paiement === 'VIREMENT' && p.statut_validation === 'EN_ATTENTE');
    const tuitionDue = dossiers.reduce((sum: number, d: any) => sum + Number(d.montant_total_a_payer || d.montant_net || d.montant_total || 0), 0);
    const tuitionPaid = validPayments.reduce((sum: number, p: any) => sum + Number(p.montant || 0), 0);
    const scholarshipAmount = dossiers.reduce((sum: number, d: any) => sum + Number(d.montant_bourse || 0), 0);
    const serviceAmount = (service: any) => {
      const total = Number(service.montant_total_services);
      if (!Number.isNaN(total) && total > 0) return total;
      const periodMonths: Record<string, number> = { '1_MOIS': 1, '3_MOIS': 3, '6_MOIS': 6, ANNEE: 12 };
      const multiplier = periodMonths[service.periode_paiement_services] || 1;
      return (
        (service.transport_actif ? Number(service.montant_transport || 0) : 0)
        + (service.internat_actif ? Number(service.montant_internat || 0) : 0)
      ) * multiplier / 12;
    };
    const servicesTotal = services.reduce((sum: number, service: any) => sum + serviceAmount(service), 0);
    const servicesPaid = services.reduce((sum: number, service: any) => {
      return service.statut_paiement === 'PAYE' ? sum + serviceAmount(service) : sum;
    }, 0);
    const servicesPending = Math.max(0, servicesTotal - servicesPaid);
    const totalDue = tuitionDue;
    const totalPaid = tuitionPaid;
    return {
      payments,
      validPayments,
      pendingTransfers,
      tuitionDue,
      tuitionPaid,
      totalDue,
      totalPaid,
      remaining: Math.max(0, totalDue - totalPaid),
      recoveryRate: totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0,
      scholarshipAmount,
      servicesTotal,
      servicesPaid,
      servicesPending,
    };
  }, [dossiers, services]);

  const latestPayments = useMemo(() => {
    return stats.validPayments
      .sort((a: any, b: any) => new Date(b.date_paiement).getTime() - new Date(a.date_paiement).getTime())
      .slice(0, 8);
  }, [stats.validPayments]);

  const generatePDF = async (type: 'mensuel' | 'hebdomadaire') => {
    await generateFinanceReportPdf({
      type,
      filePrefix: 'rapport_financier',
      kpis: [
        { label: 'Dossiers financiers', value: String(dossiers.length), detail: 'Dossiers chargés depuis la base' },
        { label: 'Total à recouvrer', value: money(stats.totalDue), detail: 'Frais de scolarité' },
        { label: 'Total encaissé', value: money(stats.totalPaid), detail: 'Paiements validés' },
        { label: 'Reste à payer', value: money(stats.remaining), detail: 'Solde scolarité' },
        { label: 'Taux de recouvrement', value: `${stats.recoveryRate}%`, detail: 'Progression globale' },
        { label: 'Virements en attente', value: String(stats.pendingTransfers.length), detail: 'À traiter par la finance' },
        { label: 'Bourses attribuées', value: `${bourses.length}`, detail: money(stats.scholarshipAmount) },
        { label: 'Services étudiants', value: money(stats.servicesTotal), detail: `${money(stats.servicesPaid)} payés` },
        { label: 'Services en attente', value: money(stats.servicesPending), detail: 'Transport / logement' },
      ],
      payments: latestPayments.map((payment: any) => {
        const person = payment.dossier?.etudiant?.personne || {};
        return {
          date: payment.date_paiement ? new Date(payment.date_paiement).toLocaleDateString('fr-FR') : '-',
          student: `${person.prenom || ''} ${person.nom || ''}`.trim() || 'Étudiant',
          detail: `${payment.mode_paiement || '-'} - ${payment.reference || 'Sans référence'}`,
          amount: money(Number(payment.montant)),
          status: 'Confirmé',
        };
      }),
    });
  };

  if (isLoading) {
    return <div className="p-12 flex flex-col items-center text-gray-400"><Loader2 className="animate-spin mb-3" /><p>Chargement des rapports financiers...</p></div>;
  }

  if (isError) {
    return <div className="p-8 bg-red-50 border border-red-100 text-red-700 rounded-xl">Erreur de chargement des rapports financiers.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rapports Financiers</h1>
          <p className="text-sm text-gray-500 mt-1">Synthèse liée à la base: paiements, bourses, services étudiants et recouvrement.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => generatePDF('hebdomadaire')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            <Download size={16} /> Hebdo
          </button>
          <button onClick={() => generatePDF('mensuel')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
            <Download size={16} /> Mensuel
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <Wallet className="text-indigo-600 mb-3" size={22} />
          <p className="text-xs uppercase font-semibold text-gray-400">Montant encaissé</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{money(stats.totalPaid)}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <TrendingUp className="text-emerald-600 mb-3" size={22} />
          <p className="text-xs uppercase font-semibold text-gray-400">Recouvrement</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.recoveryRate}%</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <Receipt className="text-amber-600 mb-3" size={22} />
          <p className="text-xs uppercase font-semibold text-gray-400">Virements en attente</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.pendingTransfers.length}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <FileText className="text-blue-600 mb-3" size={22} />
          <p className="text-xs uppercase font-semibold text-gray-400">Services en attente</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{money(stats.servicesPending)}</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">Derniers paiements validés</h2>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Date', 'Étudiant', 'Mode', 'Montant'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {latestPayments.map((p: any) => {
                const person = p.dossier?.etudiant?.personne || {};
                return (
                  <tr key={p.id_paiement}>
                    <td className="px-5 py-3 text-gray-600">{new Date(p.date_paiement).toLocaleDateString('fr-FR')}</td>
                    <td className="px-5 py-3 font-semibold text-gray-900">{person.prenom} {person.nom}</td>
                    <td className="px-5 py-3 text-gray-600">{p.mode_paiement}</td>
                    <td className="px-5 py-3 font-bold text-emerald-700">{money(Number(p.montant))}</td>
                  </tr>
                );
              })}
              {latestPayments.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-gray-400">Aucun paiement validé.</td></tr>}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900">Services étudiants payants</h2>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Étudiant', 'Transport', 'Logement', 'Total'].map(h => <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {services.filter((s: any) => Number(s.montant_total_services || 0) > 0).map((s: any) => (
                <tr key={s.id_etudiant}>
                  <td className="px-5 py-3 font-semibold text-gray-900">{s.prenom} {s.nom}</td>
                  <td className="px-5 py-3 text-gray-600">{s.transport_actif ? money(s.montant_transport) : '-'}</td>
                  <td className="px-5 py-3 text-gray-600">{s.internat_actif ? money(s.montant_internat) : '-'}</td>
                  <td className="px-5 py-3 font-bold text-indigo-700">{money(s.montant_total_services)}</td>
                </tr>
              ))}
              {services.filter((s: any) => Number(s.montant_total_services || 0) > 0).length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-gray-400">Aucun service payant attribué.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};

export default ReportsPage;
