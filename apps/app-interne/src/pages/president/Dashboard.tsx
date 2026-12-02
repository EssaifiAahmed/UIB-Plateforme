import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BookOpenCheck,
  Building2,
  GraduationCap,
  Lightbulb,
  Loader2,
  RefreshCw,
  School,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { api } from '../../lib/api';

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);

type NamedCount = { status?: string; mode?: string; cycle?: string; level?: string; count: number };
type SchoolKpi = {
  campus: { id: number; nom: string; ville: string };
  ecole: { id: number; nom: string };
  filieres: number;
  etudiants: number;
  inscrits: number;
  professeurs: number;
  admissions: { total: number; enCours: number; admis: number; refuses: number };
};
type PresidentKpis = {
  period?: { id: number; label: string; start: string; end: string } | null;
  structure?: { campus?: number; ecoles?: number; departements?: number; filieres?: number };
  population?: {
    etudiants?: number;
    activeStudents?: number;
    professeurs?: number;
    activeProfessors?: number;
    studentsPerProfessor?: number;
  };
  ecoles?: SchoolKpi[];
  admissions?: {
    total?: number;
    enCours?: number;
    admis?: number;
    refuses?: number;
    conversionRate?: number;
    byStatus?: NamedCount[];
  };
  finance?: {
    totalNet?: number;
    totalPaid?: number;
    pending?: number;
    recouvrement?: number;
    byStatus?: NamedCount[];
    paymentTrend?: { month: string; amount: number }[];
    paymentModes?: NamedCount[];
  };
  academic?: {
    totalResults?: number;
    validated?: number;
    notValidated?: number;
    compensated?: number;
    successRate?: number;
    averageDistribution?: { range: string; count: number }[];
  };
  scholarships?: { total?: number; averageRate?: number; byStatus?: NamedCount[] };
  staffing?: { byStatus?: NamedCount[] };
  distributions?: {
    campuses?: { campus: string; students: number; enrollments: number; professors: number; admissions: number }[];
    cycles?: NamedCount[];
    levels?: NamedCount[];
    enrollmentTrend?: { year: string; enrollments: number }[];
  };
};

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#e11d48', '#7c3aed', '#0891b2'];
const CYCLE_LABELS: Record<string, string> = {
  PREPA: 'Classes préparatoires',
  LICENCE: 'Licence',
  MASTER: 'Master',
  CYCLE_INGENIEUR: 'Cycle ingénieur',
};
const STATUS_LABELS: Record<string, string> = {
  EN_ATTENTE_DOCUMENTS: 'Dossier incomplet',
  SOUMIS: 'Soumis',
  EN_ETUDE: 'En étude',
  ADMIS: 'Admis',
  LISTE_D_ATTENTE: "Liste d'attente",
  REFUSE: 'Refusé',
  EN_ATTENTE: 'En attente',
  PARTIELLEMENT_PAYE: 'Partiellement payé',
  SOLDE: 'Soldé',
  EN_RETARD: 'En retard',
  ATTRIBUEE: 'Attribuée',
  REFUSEE: 'Refusée',
  PERMANENT: 'Permanents',
  VACATAIRE: 'Vacataires',
};

const number = (value?: number) => Number(value || 0).toLocaleString('fr-MA');
const money = (value?: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;
const compactMoney = (value: number) =>
  new Intl.NumberFormat('fr-MA', { notation: 'compact', maximumFractionDigits: 1 }).format(value || 0);
const labelOf = (value = '') => STATUS_LABELS[value] || CYCLE_LABELS[value] || value.replaceAll('_', ' ');

const PresidentDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [kpis, setKpis] = useState<PresidentKpis | null>(null);

  const loadKpis = useCallback(async (refresh = false) => {
    try {
      refresh ? setRefreshing(true) : setLoading(true);
      setError('');
      setKpis(await api.getPresidentKpis());
    } catch (loadError) {
      console.error('Failed to load president KPIs:', loadError);
      setError("Impossible de charger les indicateurs de l'université.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadKpis();
  }, [loadKpis]);

  const campusData = kpis?.distributions?.campuses || [];
  const cycleData = (kpis?.distributions?.cycles || []).map((item) => ({
    name: labelOf(item.cycle),
    value: item.count,
  }));
  const levelData = (kpis?.distributions?.levels || [])
    .map((item) => ({ name: item.level || '-', value: item.count }))
    .sort((a, b) => b.value - a.value);
  const admissionData = (kpis?.admissions?.byStatus || []).map((item) => ({
    name: labelOf(item.status),
    value: item.count,
  }));
  const financeStatusData = (kpis?.finance?.byStatus || []).map((item) => ({
    name: labelOf(item.status),
    value: item.count,
  }));
  const scholarshipData = (kpis?.scholarships?.byStatus || []).map((item) => ({
    name: labelOf(item.status),
    value: item.count,
  }));
  const staffingData = (kpis?.staffing?.byStatus || []).map((item) => ({
    name: labelOf(item.status),
    value: item.count,
  }));

  const insights = useMemo(() => {
    if (!kpis) return [];
    const items: { tone: 'positive' | 'warning' | 'neutral'; title: string; text: string }[] = [];
    const recovery = kpis.finance?.recouvrement || 0;
    const success = kpis.academic?.successRate || 0;
    const ratio = kpis.population?.studentsPerProfessor || 0;
    const strongestCampus = [...(kpis.distributions?.campuses || [])].sort((a, b) => b.students - a.students)[0];

    items.push({
      tone: recovery >= 80 ? 'positive' : 'warning',
      title: recovery >= 80 ? 'Recouvrement maîtrisé' : 'Recouvrement à surveiller',
      text: `${recovery}% des frais nets sont encaissés, avec ${money(kpis.finance?.pending)} restant à recouvrer.`,
    });
    items.push({
      tone: success >= 70 ? 'positive' : success ? 'warning' : 'neutral',
      title: success ? `Réussite académique à ${success}%` : 'Résultats académiques en attente',
      text: success
        ? `${number(kpis.academic?.validated)} validations sur ${number(kpis.academic?.totalResults)} résultats délibérés.`
        : "Le taux apparaîtra après l'enregistrement des résultats de délibération.",
    });
    items.push({
      tone: ratio > 30 ? 'warning' : 'neutral',
      title: `${ratio || 0} étudiants par professeur`,
      text: strongestCampus
        ? `${strongestCampus.campus} concentre le plus grand effectif actif avec ${number(strongestCampus.students)} étudiants.`
        : 'Les effectifs seront comparés dès que les inscriptions actives seront disponibles.',
    });
    return items;
  }, [kpis]);

  if (loading) {
    return (
      <div className="flex min-h-[520px] flex-col items-center justify-center text-slate-400">
        <Loader2 className="mb-3 animate-spin" size={30} />
        <p>Consolidation des indicateurs université...</p>
      </div>
    );
  }

  if (error || !kpis) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-red-100 bg-white text-center">
        <AlertTriangle className="mb-3 text-red-500" size={32} />
        <p className="font-semibold text-slate-900">{error}</p>
        <button type="button" onClick={() => loadKpis()} className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Réessayer
        </button>
      </div>
    );
  }

  const summaryCards = [
    { label: 'Étudiants actifs', value: number(kpis.population?.activeStudents), detail: `${number(kpis.population?.etudiants)} profils étudiants`, icon: Users, color: 'bg-blue-50 text-blue-700' },
    { label: 'Professeurs actifs', value: number(kpis.population?.activeProfessors), detail: `${kpis.population?.studentsPerProfessor || 0} étudiants / professeur`, icon: GraduationCap, color: 'bg-violet-50 text-violet-700' },
    { label: 'Taux de réussite', value: `${kpis.academic?.successRate || 0}%`, detail: `${number(kpis.academic?.compensated)} validation(s) compensée(s)`, icon: BookOpenCheck, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Conversion admissions', value: `${kpis.admissions?.conversionRate || 0}%`, detail: `${number(kpis.admissions?.admis)} admis / ${number(kpis.admissions?.total)} dossiers`, icon: TrendingUp, color: 'bg-amber-50 text-amber-700' },
    { label: 'Recouvrement', value: `${kpis.finance?.recouvrement || 0}%`, detail: money(kpis.finance?.totalPaid), icon: Banknote, color: 'bg-cyan-50 text-cyan-700' },
    { label: 'Offre académique', value: number(kpis.structure?.filieres), detail: `${number(kpis.structure?.ecoles)} écoles · ${number(kpis.structure?.campus)} campus`, icon: School, color: 'bg-rose-50 text-rose-700' },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
            <Building2 size={17} /> Vue consolidée · {kpis.period?.label || 'Toutes périodes'}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-950">Pilotage de l'Université</h1>
          <p className="mt-1 text-sm text-slate-500">Indicateurs académiques, opérationnels, humains et financiers.</p>
        </div>
        <button
          type="button"
          onClick={() => loadKpis(true)}
          disabled={refreshing}
          title="Actualiser les indicateurs"
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Actualiser
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {summaryCards.map((card) => (
          <article key={card.label} className="rounded-lg border border-slate-100 bg-white p-4 shadow-sm">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.color}`}><card.icon size={20} /></div>
            <p className="mt-4 text-xs font-bold uppercase text-slate-400">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-950">{card.value}</p>
            <p className="mt-1 text-xs text-slate-500">{card.detail}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        {insights.map((insight) => (
          <article key={insight.title} className={`flex gap-3 rounded-lg border p-4 ${insight.tone === 'positive' ? 'border-emerald-100 bg-emerald-50/60' : insight.tone === 'warning' ? 'border-amber-100 bg-amber-50/70' : 'border-slate-100 bg-white'}`}>
            <Lightbulb className={insight.tone === 'positive' ? 'text-emerald-600' : insight.tone === 'warning' ? 'text-amber-600' : 'text-blue-600'} size={20} />
            <div><h2 className="text-sm font-bold text-slate-900">{insight.title}</h2><p className="mt-1 text-sm leading-5 text-slate-600">{insight.text}</p></div>
          </article>
        ))}
      </section>

      <div className="grid gap-5 xl:grid-cols-5">
        <ChartPanel className="xl:col-span-3" title="Performance par campus" subtitle="Comparaison des effectifs, professeurs et admissions sur la période active.">
          <ChartBox><Bar data={groupedBarData(campusData.map((item) => item.campus), [
            { label: 'Étudiants', data: campusData.map((item) => item.students), color: '#2563eb' },
            { label: 'Professeurs', data: campusData.map((item) => item.professors), color: '#7c3aed' },
            { label: 'Admissions', data: campusData.map((item) => item.admissions), color: '#f59e0b' },
          ])} options={barOptions} /></ChartBox>
        </ChartPanel>

        <ChartPanel className="xl:col-span-2" title="Évolution des inscriptions" subtitle="Inscriptions actives et validées par année universitaire.">
          <ChartBox><Line data={lineData(
            (kpis.distributions?.enrollmentTrend || []).map((item) => item.year),
            (kpis.distributions?.enrollmentTrend || []).map((item) => item.enrollments),
            'Inscriptions',
            '#0891b2',
          )} options={lineOptions} /></ChartBox>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartPanel title="Répartition par cycle" subtitle="Poids de chaque cycle dans l'effectif actif.">
          <DonutChart data={cycleData} centerLabel={number(kpis.population?.activeStudents)} centerCaption="étudiants" />
        </ChartPanel>
        <ChartPanel className="xl:col-span-2" title="Effectifs par niveau" subtitle="Histogramme des niveaux d'étude actuellement actifs.">
          <ChartBox><Bar data={groupedBarData(levelData.map((item) => item.name), [
            { label: 'Étudiants', data: levelData.map((item) => item.value), color: '#10b981' },
          ])} options={horizontalBarOptions} /></ChartBox>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="Entonnoir des admissions" subtitle={`${number(kpis.admissions?.total)} dossiers enregistrés pour ${kpis.period?.label || 'la période'}.`}>
          <DonutChart data={admissionData} centerLabel={`${kpis.admissions?.conversionRate || 0}%`} centerCaption="conversion" />
        </ChartPanel>
        <ChartPanel title="Distribution des moyennes" subtitle="Résultats annuels issus des délibérations enregistrées.">
          <ChartBox><Bar data={{
            labels: (kpis.academic?.averageDistribution || []).map((item) => item.range),
            datasets: [{
              label: 'Étudiants',
              data: (kpis.academic?.averageDistribution || []).map((item) => item.count),
              backgroundColor: ['#e11d48', '#e11d48', '#f59e0b', '#10b981', '#10b981'],
              borderRadius: 5,
            }],
          }} options={barOptions} /></ChartBox>
          <div className="mt-2 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center">
            <Metric label="Validés" value={number(kpis.academic?.validated)} tone="text-emerald-700" />
            <Metric label="Non validés" value={number(kpis.academic?.notValidated)} tone="text-rose-700" />
            <Metric label="Compensés" value={number(kpis.academic?.compensated)} tone="text-amber-700" />
          </div>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        <ChartPanel className="xl:col-span-3" title="Encaissements mensuels" subtitle={`Montant payé: ${money(kpis.finance?.totalPaid)} sur ${money(kpis.finance?.totalNet)}.`}>
          <ChartBox><Line data={lineData(
            (kpis.finance?.paymentTrend || []).map((item) => item.month),
            (kpis.finance?.paymentTrend || []).map((item) => item.amount),
            'Encaissements',
            '#0891b2',
            true,
          )} options={moneyLineOptions} /></ChartBox>
        </ChartPanel>
        <ChartPanel className="xl:col-span-2" title="Situation financière" subtitle={`${money(kpis.finance?.pending)} restent à recouvrer.`}>
          <DonutChart data={financeStatusData} centerLabel={`${kpis.finance?.recouvrement || 0}%`} centerCaption="recouvré" />
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="Bourses" subtitle={`${number(kpis.scholarships?.total)} dossier(s), taux moyen attribué ${kpis.scholarships?.averageRate || 0}%.`}>
          <DonutChart data={scholarshipData} centerLabel={number(kpis.scholarships?.total)} centerCaption="dossiers" />
        </ChartPanel>
        <ChartPanel title="Corps professoral" subtitle={`${number(kpis.population?.activeProfessors)} enseignants actifs dans l'université.`}>
          <DonutChart data={staffingData} centerLabel={number(kpis.population?.activeProfessors)} centerCaption="professeurs" />
        </ChartPanel>
      </div>

      <section className="overflow-hidden rounded-lg border border-slate-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-slate-950">Lecture par école et campus</h2>
          <p className="mt-1 text-sm text-slate-500">Détail opérationnel de l'offre, des effectifs et du recrutement.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-400"><tr><th className="px-5 py-3">Campus</th><th className="px-5 py-3">École</th><th className="px-5 py-3 text-right">Filières</th><th className="px-5 py-3 text-right">Étudiants</th><th className="px-5 py-3 text-right">Professeurs</th><th className="px-5 py-3 text-right">Dossiers</th><th className="px-5 py-3 text-right">Admis</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(kpis.ecoles || []).map((school) => (
                <tr key={`${school.campus.id}-${school.ecole.id}`} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-medium text-slate-600">{school.campus.ville || school.campus.nom}</td>
                  <td className="px-5 py-3 font-semibold text-slate-900">{school.ecole.nom}</td>
                  <td className="px-5 py-3 text-right">{school.filieres}</td><td className="px-5 py-3 text-right">{school.etudiants}</td><td className="px-5 py-3 text-right">{school.professeurs}</td><td className="px-5 py-3 text-right">{school.admissions.total}</td><td className="px-5 py-3 text-right font-semibold text-emerald-700">{school.admissions.admis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

const baseScales = {
  x: { grid: { display: false }, border: { display: false }, ticks: { color: '#64748b', font: { size: 11 } } },
  y: { beginAtZero: true, grid: { color: '#e2e8f0' }, border: { display: false }, ticks: { precision: 0, color: '#64748b', font: { size: 11 } } },
};
const basePlugins = {
  legend: { position: 'bottom' as const, labels: { usePointStyle: true, boxWidth: 8, color: '#475569', font: { size: 11 } } },
  tooltip: { backgroundColor: '#0f172a', padding: 10, cornerRadius: 8, titleFont: { size: 12 }, bodyFont: { size: 12 } },
};
const barOptions = { responsive: true, maintainAspectRatio: false, plugins: basePlugins, scales: baseScales };
const horizontalBarOptions = {
  ...barOptions,
  indexAxis: 'y' as const,
  scales: {
    x: { ...baseScales.y },
    y: { ...baseScales.x, ticks: { ...baseScales.x.ticks, autoSkip: false } },
  },
};
const lineOptions = { responsive: true, maintainAspectRatio: false, plugins: basePlugins, scales: baseScales };
const moneyLineOptions = {
  ...lineOptions,
  scales: { ...baseScales, y: { ...baseScales.y, ticks: { ...baseScales.y.ticks, callback: (value: string | number) => compactMoney(Number(value)) } } },
  plugins: {
    ...basePlugins,
    tooltip: { ...basePlugins.tooltip, callbacks: { label: (context: { parsed: { y: number | null } }) => money(context.parsed.y || 0) } },
  },
};

const groupedBarData = (labels: string[], datasets: { label: string; data: number[]; color: string }[]) => ({
  labels,
  datasets: datasets.map((dataset) => ({
    label: dataset.label,
    data: dataset.data,
    backgroundColor: dataset.color,
    borderRadius: 5,
    maxBarThickness: 44,
  })),
});

const lineData = (labels: string[], data: number[], label: string, color: string, fill = false) => ({
  labels,
  datasets: [{
    label,
    data,
    borderColor: color,
    backgroundColor: fill ? `${color}30` : color,
    fill,
    tension: 0.35,
    borderWidth: 3,
    pointRadius: 4,
    pointBackgroundColor: color,
  }],
});

const ChartPanel = ({ title, subtitle, className = '', children }: { title: string; subtitle: string; className?: string; children: React.ReactNode }) => (
  <section className={`rounded-lg border border-slate-100 bg-white p-5 shadow-sm ${className}`}>
    <h2 className="font-bold text-slate-950">{title}</h2>
    <p className="mt-1 min-h-5 text-sm text-slate-500">{subtitle}</p>
    <div className="mt-5">{children}</div>
  </section>
);

const ChartBox = ({ children }: { children: React.ReactNode }) => <div className="h-[300px] w-full">{children}</div>;

const DonutChart = ({ data, centerLabel, centerCaption }: { data: { name: string; value: number }[]; centerLabel: string; centerCaption: string }) => (
  <div className="relative h-[300px]">
    {data.length ? (
      <>
        <Doughnut
          data={{
            labels: data.map((item) => item.name),
            datasets: [{ data: data.map((item) => item.value), backgroundColor: data.map((_, index) => COLORS[index % COLORS.length]), borderWidth: 0, spacing: 2 }],
          }}
          options={{ responsive: true, maintainAspectRatio: false, cutout: '66%', plugins: basePlugins }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-[102px] text-center">
          <p className="text-2xl font-bold text-slate-950">{centerLabel}</p><p className="text-xs text-slate-500">{centerCaption}</p>
        </div>
      </>
    ) : <div className="flex h-full items-center justify-center text-sm text-slate-400">Aucune donnée disponible</div>}
  </div>
);

const Metric = ({ label, value, tone }: { label: string; value: string; tone: string }) => (
  <div><p className="text-xs font-semibold uppercase text-slate-400">{label}</p><p className={`mt-1 text-xl font-bold ${tone}`}>{value}</p></div>
);

export default PresidentDashboard;
