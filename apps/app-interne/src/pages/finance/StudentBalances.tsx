import React, { useMemo, useState } from 'react';
import { Loader2, Search, UsersRound } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;

const getValidPaid = (dossier: any) => {
  return (dossier?.paiements || [])
    .filter((payment: any) => !payment.annule && (payment.statut_validation || 'VALIDE') === 'VALIDE')
    .reduce((sum: number, payment: any) => sum + Number(payment.montant || 0), 0);
};

const getScholarshipRate = (dossier: any) => Number(dossier?.bourse?.taux || 0);

const getTuitionDue = (dossier: any) => Number(
  dossier?.montant_scolarite_net ??
  dossier?.montant_net ??
  dossier?.montant_total_a_payer ??
  dossier?.montant_total ??
  0,
);

const StudentBalancesPage: React.FC = () => {
  const [search, setSearch] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['finance-dossiers'],
    queryFn: () => api.getFinanceDossiers(),
  });

  const dossiers = data?.data || [];

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return dossiers
      .map((dossier: any) => {
        const student = dossier.etudiant || {};
        const person = student.personne || {};
        const inscription = student.inscriptions?.[0] || {};
        const tuitionDue = getTuitionDue(dossier);
        const paid = getValidPaid(dossier);
        const balance = Math.max(0, tuitionDue - paid);

        return {
          dossier,
          fullName: `${person.prenom || ''} ${person.nom || ''}`.trim() || '-',
          filiere: inscription.filiere?.nom || '-',
          niveau: inscription.niveau?.libelle || inscription.niveau?.nom || inscription.niveau?.code || '-',
          tuitionGross: Number(dossier.montant_scolarite_total || dossier.montant_total || 0),
          scholarshipRate: getScholarshipRate(dossier),
          tuitionDue,
          paid,
          balance,
          services: Number(dossier.montant_services_a_payer ?? dossier.montant_services ?? 0),
        };
      })
      .filter((row: any) => {
        const haystack = `${row.fullName} ${row.filiere} ${row.niveau}`.toLowerCase();
        return !term || haystack.includes(term);
      });
  }, [dossiers, search]);

  const totals = useMemo(() => {
    return rows.reduce((acc: any, row: any) => ({
      tuitionDue: acc.tuitionDue + row.tuitionDue,
      paid: acc.paid + row.paid,
      balance: acc.balance + row.balance,
      services: acc.services + row.services,
    }), { tuitionDue: 0, paid: 0, balance: 0, services: 0 });
  }, [rows]);

  if (isLoading) {
    return <div className="p-12 flex flex-col items-center text-gray-400"><Loader2 className="animate-spin mb-3" /><p>Chargement des situations etudiants...</p></div>;
  }

  if (isError) {
    return <div className="p-8 bg-red-50 border border-red-100 text-red-700 rounded-xl">Erreur de chargement des situations etudiants.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Situation Etudiants</h1>
          <p className="text-sm text-gray-500 mt-1">Suivi scolarite separe des services transport et internat.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Scolarite a payer</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{money(totals.tuitionDue)}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Montant paye</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{money(totals.paid)}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Reste a payer</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{money(totals.balance)}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs uppercase font-semibold text-gray-400">Services separes</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1">{money(totals.services)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="relative max-w-xl">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Rechercher par etudiant, filiere ou niveau..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <UsersRound size={18} className="text-indigo-600" />
          <h2 className="font-bold text-gray-900">Tous les etudiants</h2>
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['Etudiant', 'Filiere / Niveau', 'Scolarite totale', 'Taux bourse', 'Total a payer', 'Montant paye', 'Reste a payer', 'Services'].map(header => (
                <th key={header} className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((row: any) => (
              <tr key={row.dossier.id_dossier || row.dossier.etudiant_id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <p className="font-semibold text-gray-900">{row.fullName}</p>
                </td>
                <td className="px-5 py-3 text-gray-600">
                  <p>{row.filiere}</p>
                  <p className="text-xs text-gray-400">{row.niveau}</p>
                </td>
                <td className="px-5 py-3 font-semibold text-gray-900">{money(row.tuitionGross)}</td>
                <td className="px-5 py-3 font-semibold text-emerald-700">{row.scholarshipRate}%</td>
                <td className="px-5 py-3 font-bold text-gray-900">{money(row.tuitionDue)}</td>
                <td className="px-5 py-3 font-semibold text-emerald-700">{money(row.paid)}</td>
                <td className="px-5 py-3 font-semibold text-amber-700">{money(row.balance)}</td>
                <td className="px-5 py-3 font-semibold text-indigo-700">{money(row.services)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={8} className="px-5 py-10 text-center text-gray-400">Aucun etudiant trouve.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export default StudentBalancesPage;
