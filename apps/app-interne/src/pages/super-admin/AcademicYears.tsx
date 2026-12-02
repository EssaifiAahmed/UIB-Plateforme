import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, History, Loader2, Lock, Plus, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api';

const parseYearRange = (libelle?: string) => {
  const match = String(libelle || '').match(/(\d{4})\D+(\d{4})/);
  if (!match) return null;
  return { start: Number(match[1]), end: Number(match[2]) };
};

const toInputDate = (value?: string | Date | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

const makeNextYearDraft = (activeYear?: any) => {
  const parsed = parseYearRange(activeYear?.libelle);
  const start = parsed ? parsed.end : new Date().getFullYear();
  const end = start + 1;
  return {
    libelle: `${start}-${end}`,
    date_debut: `${start}-09-01`,
    date_fin: `${end}-07-31`,
    est_active: true,
  };
};

const AcademicYearsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [years, setYears] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(makeNextYearDraft());

  const loadYears = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.getAnneesUniversitaires();
      const list = Array.isArray(response) ? response : (response.data || []);
      setYears(list);
      const active = list.find((year: any) => year.est_active) || list[0];
      setForm(makeNextYearDraft(active));
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les annees universitaires.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadYears();
  }, []);

  const activeYear = useMemo(() => years.find((year) => year.est_active), [years]);
  const historicalYears = years.filter((year) => !year.est_active);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      await api.createAnneeUniversitaire(form);
      setMessage(form.est_active
        ? `${form.libelle} creee et activee pour toute l'universite.`
        : `${form.libelle} creee en preparation.`);
      await loadYears();
    } catch (err: any) {
      setError(err?.message || "Impossible de creer l'annee universitaire.");
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (year: any) => {
    if (!window.confirm(`Activer ${year.libelle} pour toute l'universite ? Les autres annees deviendront historiques.`)) {
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');
      await api.activateAnneeUniversitaire(year.id_annee);
      setMessage(`${year.libelle} est maintenant l'annee universitaire active.`);
      await loadYears();
    } catch (err: any) {
      setError(err?.message || "Impossible d'activer cette annee universitaire.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center text-slate-400">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Annees Universitaires</h1>
          <p className="mt-1 text-sm text-slate-500">
            Creation globale par SuperAdmin. L'annee active est appliquee a toutes les ecoles.
          </p>
        </div>
        <button
          onClick={loadYears}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Actualiser
        </button>
      </div>

      {message && <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div>}
      {error && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Plus size={18} className="text-blue-700" />
            <h2 className="font-bold text-slate-900">Creer et ouvrir la nouvelle annee</h2>
          </div>

          <div className="mb-5 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
            Quand une nouvelle annee est activee, l'ancienne annee active devient automatiquement historique et non modifiable dans les espaces metiers.
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Libelle
              <input
                name="libelle"
                value={form.libelle}
                onChange={handleChange}
                required
                placeholder="2026-2027"
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Date debut
              <input
                type="date"
                name="date_debut"
                value={form.date_debut}
                onChange={handleChange}
                required
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Date fin
              <input
                type="date"
                name="date_fin"
                value={form.date_fin}
                onChange={handleChange}
                required
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-slate-700">
              <input
                type="checkbox"
                name="est_active"
                checked={form.est_active}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                <span className="block font-semibold text-slate-900">Activer immediatement</span>
                Si activee, cette annee devient courante pour toutes les ecoles et les anciennes passent en historique.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Creer l'annee
          </button>
        </form>

        <div className="space-y-5">
          <section className="rounded-xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <CalendarDays size={18} className="text-emerald-700" />
                Annee courante globale
              </h2>
            </div>
            {activeYear ? (
              <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-3xl font-bold text-slate-900">{activeYear.libelle}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {toInputDate(activeYear.date_debut)} - {toInputDate(activeYear.date_fin)}
                  </p>
                </div>
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700">
                  <CheckCircle2 size={16} />
                  Active sur toutes les ecoles
                </span>
              </div>
            ) : (
              <div className="p-5 text-sm text-slate-400">Aucune annee active.</div>
            )}
          </section>

          <section className="rounded-xl border border-slate-100 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <History size={18} className="text-slate-500" />
                Annees precedentes
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {historicalYears.length === 0 ? (
                <div className="p-5 text-sm text-slate-400">Aucune annee historique.</div>
              ) : (
                historicalYears.map((year) => (
                  <div key={year.id_annee} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-bold text-slate-900">{year.libelle}</p>
                      <p className="text-sm text-slate-500">{toInputDate(year.date_debut)} - {toInputDate(year.date_fin)}</p>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-400">
                        <Lock size={13} />
                        Donnees historiques en lecture seule dans les espaces metiers
                      </p>
                    </div>
                    <button
                      onClick={() => handleActivate(year)}
                      disabled={saving}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Activer
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AcademicYearsPage;
