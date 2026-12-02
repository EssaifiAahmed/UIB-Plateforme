import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BarChart3, GraduationCap, Loader2, School, Users } from 'lucide-react';
import { api } from '../../lib/api';

type SchoolKpi = {
  campus: { id: number; nom: string; ville: string };
  ecole: { id: number; nom: string };
  filieres: number;
  etudiants: number;
  inscrits: number;
  professeurs: number;
  admissions: {
    total: number;
    enCours: number;
    admis: number;
    refuses: number;
  };
};

type PresidentKpis = {
  ecoles?: SchoolKpi[];
};

const campusConfig: Record<string, { label: string; schools: string[] }> = {
  mohammedia: {
    label: 'Mohammedia',
    schools: ['Suptech Santé', 'Suptech Environnement', 'Suptech Sciences Informatiques'],
  },
  essaouira: {
    label: 'Essaouira',
    schools: ['Suptech Santé'],
  },
  'sidi-bennour': {
    label: 'Sidi Bennour',
    schools: ['Suptech Santé'],
  },
};

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const schoolAliases: Record<string, string[]> = {
  'Suptech Santé': ['Suptech Santé', 'Suptech Sante'],
  'Suptech Environnement': ['Suptech Environnement'],
  'Suptech Sciences Informatiques': ['Suptech Sciences Informatiques', 'Suptech Informatique', 'Suptech Info'],
};

const maxValue = (schools: SchoolKpi[], key: 'etudiants' | 'inscrits' | 'professeurs' | 'filieres') =>
  Math.max(1, ...schools.map((school) => Number(school[key] || 0)));

const BarRow: React.FC<{ label: string; value: number; max: number; color: string }> = ({ label, value, max, color }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="font-bold text-slate-900">{value}</span>
    </div>
    <div className="h-3 overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(4, (value / max) * 100)}%` }} />
    </div>
  </div>
);

const PresidentCampusKpis: React.FC = () => {
  const { campusSlug = 'mohammedia' } = useParams();
  const currentCampus = campusConfig[campusSlug] || campusConfig.mohammedia;
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<PresidentKpis | null>(null);

  useEffect(() => {
    let mounted = true;
    api.getPresidentKpis()
      .then((data) => {
        if (mounted) setKpis(data);
      })
      .catch((error) => console.error('Failed to load campus KPIs:', error))
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const campusSchools = useMemo(() => {
    const schools = kpis?.ecoles || [];
    return currentCampus.schools.map((schoolName) => {
      const match = schools.find(
        (school) =>
          normalize(school.campus.ville || school.campus.nom).includes(normalize(currentCampus.label)) &&
          (schoolAliases[schoolName] || [schoolName]).some((alias) =>
            normalize(school.ecole.nom).includes(normalize(alias)),
          ),
      );

      return (
        match || {
          campus: { id: 0, nom: currentCampus.label, ville: currentCampus.label },
          ecole: { id: 0, nom: schoolName },
          filieres: 0,
          etudiants: 0,
          inscrits: 0,
          professeurs: 0,
          admissions: { total: 0, enCours: 0, admis: 0, refuses: 0 },
        }
      );
    });
  }, [currentCampus, kpis?.ecoles]);

  const totals = campusSchools.reduce(
    (acc, school) => ({
      etudiants: acc.etudiants + school.etudiants,
      inscrits: acc.inscrits + school.inscrits,
      professeurs: acc.professeurs + school.professeurs,
      filieres: acc.filieres + school.filieres,
      admissions: acc.admissions + school.admissions.total,
      admis: acc.admis + school.admissions.admis,
    }),
    { etudiants: 0, inscrits: 0, professeurs: 0, filieres: 0, admissions: 0, admis: 0 },
  );

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center text-slate-400">
        <Loader2 className="mb-3 animate-spin" size={28} />
        <p>Chargement des KPIs campus...</p>
      </div>
    );
  }

  const summaryCards = [
    { label: 'Étudiants', value: totals.etudiants, icon: Users, color: 'bg-blue-50 text-blue-700' },
    { label: 'Inscrits actifs', value: totals.inscrits, icon: School, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Professeurs', value: totals.professeurs, icon: GraduationCap, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Admissions', value: totals.admissions, icon: BarChart3, color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">KPI Campus {currentCampus.label}</h1>
        <p className="mt-1 text-sm text-slate-500">Visualisation par école: population, admissions, professeurs et filières.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>
              <card.icon size={22} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{card.label}</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Étudiants par école</h2>
          <div className="mt-5 space-y-5">
            {campusSchools.map((school) => (
              <BarRow key={school.ecole.nom} label={school.ecole.nom} value={school.etudiants} max={maxValue(campusSchools, 'etudiants')} color="bg-blue-600" />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Professeurs par école</h2>
          <div className="mt-5 space-y-5">
            {campusSchools.map((school) => (
              <BarRow key={school.ecole.nom} label={school.ecole.nom} value={school.professeurs} max={maxValue(campusSchools, 'professeurs')} color="bg-indigo-600" />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Admissions par école</h2>
          <div className="mt-5 space-y-5">
            {campusSchools.map((school) => (
              <BarRow key={school.ecole.nom} label={school.ecole.nom} value={school.admissions.total} max={Math.max(1, ...campusSchools.map((item) => item.admissions.total))} color="bg-amber-500" />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Filières par école</h2>
          <div className="mt-5 space-y-5">
            {campusSchools.map((school) => (
              <BarRow key={school.ecole.nom} label={school.ecole.nom} value={school.filieres} max={maxValue(campusSchools, 'filieres')} color="bg-emerald-600" />
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Détail par école</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-3">
          {campusSchools.map((school) => (
            <article key={school.ecole.nom} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <h3 className="font-bold text-slate-900">{school.ecole.nom}</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <span className="rounded-md bg-white p-3 text-slate-500">Étudiants <strong className="block text-lg text-slate-900">{school.etudiants}</strong></span>
                <span className="rounded-md bg-white p-3 text-slate-500">Actifs <strong className="block text-lg text-slate-900">{school.inscrits}</strong></span>
                <span className="rounded-md bg-white p-3 text-slate-500">Professeurs <strong className="block text-lg text-slate-900">{school.professeurs}</strong></span>
                <span className="rounded-md bg-white p-3 text-slate-500">Admis <strong className="block text-lg text-slate-900">{school.admissions.admis}</strong></span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default PresidentCampusKpis;
