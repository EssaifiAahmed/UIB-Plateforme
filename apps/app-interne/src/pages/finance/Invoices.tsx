import React, { useMemo, useState } from 'react';
import { Download, Loader2, RefreshCw, Search } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { downloadFinanceInvoicePdf } from '../../lib/financeInvoicePdf';

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;

const statusStyles: Record<string, string> = {
  EMISE: 'bg-blue-50 text-blue-700 border-blue-100',
  PAYEE: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  ANNULEE: 'bg-red-50 text-red-700 border-red-100',
};

const InvoicesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['finance-invoices'],
    queryFn: () => api.getFinanceInvoices(),
  });

  const invoices = Array.isArray(data) ? data : data?.data || [];

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return invoices.filter((invoice: any) => {
      const student = `${invoice.prenom || ''} ${invoice.nom || ''}`.toLowerCase();
      return (
        student.includes(term) ||
        String(invoice.code_apogee || '').toLowerCase().includes(term) ||
        String(invoice.numero_facture || '').toLowerCase().includes(term) ||
        String(invoice.reference || '').toLowerCase().includes(term)
      );
    });
  }, [invoices, search]);

  const totals = useMemo(() => ({
    total: filtered.length,
    amount: filtered.reduce((sum: number, invoice: any) => sum + Number(invoice.montant || 0), 0),
    paid: filtered.filter((invoice: any) => invoice.statut === 'PAYEE').length,
    cancelled: filtered.filter((invoice: any) => invoice.statut === 'ANNULEE').length,
  }), [filtered]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['finance-invoices'] });

  if (isLoading) {
    return <div className="p-12 flex flex-col items-center text-gray-400"><Loader2 className="animate-spin mb-3" /><p>Chargement des factures...</p></div>;
  }

  if (isError) {
    return <div className="p-8 bg-red-50 border border-red-100 text-red-700 rounded-xl">Erreur de chargement des factures.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Factures</h1>
          <p className="text-sm text-gray-500 mt-1">Consultation, telechargement et suivi des factures finance generees.</p>
        </div>
        <button onClick={refresh} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50">
          <RefreshCw size={16} /> Actualiser
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Factures</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{totals.total}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Montant</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1">{money(totals.amount)}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Payees</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{totals.paid}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Annulees</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{totals.cancelled}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-72 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher facture, etudiant, reference..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['Facture', 'Etudiant', 'Filiere', 'Date', 'Mode', 'Montant', 'Statut', 'Actions'].map(h => (
                <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-400 uppercase ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map((invoice: any) => (
              <tr key={invoice.id_facture} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <p className="font-semibold text-gray-900">{invoice.numero_facture || `Facture #${invoice.id_facture}`}</p>
                  <p className="text-xs text-gray-500">{invoice.reference || '-'}</p>
                </td>
                <td className="px-5 py-3">
                  <p className="font-semibold text-gray-900">{invoice.prenom} {invoice.nom}</p>
                </td>
                <td className="px-5 py-3 text-gray-600">{invoice.filiere || '-'}</td>
                <td className="px-5 py-3 text-gray-600">{invoice.date_facture ? new Date(invoice.date_facture).toLocaleDateString('fr-FR') : '-'}</td>
                <td className="px-5 py-3 text-gray-600">{invoice.mode_reglement || '-'}</td>
                <td className="px-5 py-3 font-bold text-gray-900">{money(invoice.montant)}</td>
                <td className="px-5 py-3">
                  <span className={`px-2 py-0.5 rounded-full border text-xs font-semibold ${statusStyles[invoice.statut] || statusStyles.EMISE}`}>
                    {invoice.statut || 'EMISE'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => void downloadFinanceInvoicePdf({ invoice })} className="p-2 rounded-lg text-indigo-700 bg-indigo-50" title="Telecharger">
                      <Download size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="px-5 py-10 text-center text-gray-400">Aucune facture trouvee.</td></tr>
            )}
          </tbody>
        </table>
      </section>

    </div>
  );
};

export default InvoicesPage;
