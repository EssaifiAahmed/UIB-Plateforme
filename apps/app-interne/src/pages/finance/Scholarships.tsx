import React, { useMemo, useState } from 'react';
import { Download, Loader2, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const REGISTRATION_FEE = 3550;
const TUITION_BY_TYPE: Record<string, number> = {
  MASTER: 32000,
  CYCLE_INGENIEUR: 42000,
  LICENCE: 28000,
  PREPA: 38000,
};

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} DHS`;

const getScholarshipRate = (scholarship: any) => Math.max(0, Math.min(100, Number(scholarship?.taux || 0)));
const getInscription = (scholarship: any) => scholarship?.etudiant?.inscriptions?.[0] || {};
const getFormationType = (scholarship: any) => getInscription(scholarship)?.filiere?.type || '';
const getTuition = (scholarship: any) => TUITION_BY_TYPE[getFormationType(scholarship)] || 38000;

const getAmountDue = (scholarship: any) => {
  const tuition = getTuition(scholarship);
  const rate = getScholarshipRate(scholarship);
  const deduction = Math.round((tuition * rate) / 100);
  return {
    registration: REGISTRATION_FEE,
    tuition,
    deduction,
    due: REGISTRATION_FEE + Math.max(0, tuition - deduction),
  };
};

const ScholarshipsPage: React.FC = () => {
  const [search, setSearch] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['scholarships-readonly'],
    queryFn: () => api.getScholarships(),
  });

  const scholarships = useMemo(() => {
    const rows = Array.isArray(data) ? data : data?.data || [];
    return rows.filter((s: any) => s.decision === 'ATTRIBUEE');
  }, [data]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    return scholarships.filter((s: any) => {
      const person = s.etudiant?.personne || s.etudiant || {};
      const inscription = getInscription(s);
      const filiere = inscription?.filiere || {};
      return (
        `${person.prenom || ''} ${person.nom || ''}`.toLowerCase().includes(term) ||
        String(s.etudiant?.code_apogee || '').toLowerCase().includes(term) ||
        String(filiere.nom || '').toLowerCase().includes(term) ||
        String(filiere.type || '').toLowerCase().includes(term)
      );
    });
  }, [scholarships, search]);

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.text('Bourses attribuees', 14, 15);
    autoTable(doc, {
      startY: 22,
      head: [['Etudiant', 'Annee', 'Formation', 'Pourcentage', 'Total frais', 'Deduction', 'A payer']],
      body: filtered.map((s: any) => {
        const person = s.etudiant?.personne || s.etudiant || {};
        const inscription = getInscription(s);
        const amounts = getAmountDue(s);
        return [
          `${person.prenom || ''} ${person.nom || ''}`.trim(),
          s.annee?.libelle || '-',
          inscription?.filiere?.type || '-',
          `${getScholarshipRate(s)}%`,
          money(amounts.registration + amounts.tuition),
          money(amounts.deduction),
          money(amounts.due),
        ];
      }),
    });
    doc.save(`bourses_attribuees_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  if (isLoading) {
    return <div className="p-12 flex flex-col items-center text-gray-400"><Loader2 className="animate-spin mb-3" /><p>Chargement des bourses...</p></div>;
  }

  if (isError) {
    return <div className="p-8 bg-red-50 border border-red-100 text-red-700 rounded-xl">Erreur de chargement des bourses.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bourses attribuees</h1>
          <p className="text-sm text-gray-500 mt-1">{filtered.length} bourse(s) attribuee(s) enregistree(s) dans la base de donnees</p>
        </div>
        <button onClick={exportPdf} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50">
          <Download size={16} /> Exporter
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="relative max-w-xl">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un etudiant boursier..." className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['Etudiant', 'Annee', 'Formation', 'Pourcentage', 'Total frais', 'Deduction', 'Montant a payer', 'Decision'].map(h => (
                <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map((s: any) => {
              const person = s.etudiant?.personne || s.etudiant || {};
              const inscription = getInscription(s);
              const filiere = inscription?.filiere || {};
              const amounts = getAmountDue(s);

              return (
                <tr key={s.id_bourse}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-gray-900">{person.prenom} {person.nom}</p>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{s.annee?.libelle || '-'}</td>
                  <td className="px-5 py-3 text-gray-600">
                    <p>{filiere.type || '-'}</p>
                    <p className="text-xs text-gray-400">{filiere.nom || ''}</p>
                  </td>
                  <td className="px-5 py-3 font-bold text-emerald-700">{getScholarshipRate(s)}%</td>
                  <td className="px-5 py-3 text-gray-600">
                    <p>{money(amounts.registration + amounts.tuition)}</p>
                    <p className="text-xs text-gray-400">Inscription {money(amounts.registration)} + scolarite {money(amounts.tuition)}</p>
                  </td>
                  <td className="px-5 py-3 font-semibold text-red-600">-{money(amounts.deduction)}</td>
                  <td className="px-5 py-3 font-bold text-indigo-700">{money(amounts.due)}</td>
                  <td className="px-5 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">Attribuee</span></td>
                </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-gray-400">Aucune bourse attribuee.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ScholarshipsPage;
