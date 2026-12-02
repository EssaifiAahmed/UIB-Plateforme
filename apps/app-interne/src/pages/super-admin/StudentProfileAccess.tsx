import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, LockKeyhole, Power, RefreshCw, UserPen } from 'lucide-react';
import { api } from '../../lib/api';

const StudentProfileAccess: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadSetting = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await api.getStudentProfileEditingSetting();
      setEnabled(result.enabled === true);
      setUpdatedAt(result.updatedAt || null);
    } catch (err: any) {
      setError(err?.message || 'Impossible de charger ce réglage.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSetting();
  }, []);

  const toggleSetting = async () => {
    const next = !enabled;
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const result = await api.updateStudentProfileEditingSetting(next);
      setEnabled(result.enabled === true);
      setUpdatedAt(result.updatedAt || null);
      setMessage(next ? 'La modification des profils étudiants est activée.' : 'La modification des profils étudiants est désactivée.');
    } catch (err: any) {
      setError(err?.message || 'Impossible de modifier ce réglage.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profil étudiant</h1>
          <p className="mt-1 text-sm text-slate-500">Contrôle global des modifications personnelles par les étudiants.</p>
        </div>
        <button onClick={loadSetting} disabled={loading || saving} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Actualiser
        </button>
      </div>

      {message && <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div>}
      {error && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}

      <section className="max-w-3xl rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex items-start gap-4 border-b border-slate-100 p-5">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
            {enabled ? <UserPen size={22} /> : <LockKeyhole size={22} />}
          </span>
          <div>
            <h2 className="font-bold text-slate-900">Modification des informations personnelles</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">Autorise les étudiants à modifier leurs coordonnées, informations personnelles et photo de profil.</p>
          </div>
        </div>

        <div className="flex flex-col gap-5 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-bold uppercase text-slate-500">Statut actuel</p>
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold ${enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
              {enabled ? <CheckCircle2 size={16} /> : <LockKeyhole size={16} />}
              {enabled ? 'Modification autorisée' : 'Modification bloquée'}
            </span>
            {updatedAt && <p className="mt-2 text-xs text-slate-400">Dernière modification : {new Date(updatedAt).toLocaleString('fr-FR')}</p>}
          </div>
          <div className="w-full sm:w-auto">
            <p className="mb-2 text-xs font-bold uppercase text-slate-500 sm:text-right">Accès étudiant</p>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={enabled ? 'Désactiver la modification du profil étudiant' : 'Activer la modification du profil étudiant'}
              onClick={toggleSetting}
              disabled={loading || saving}
              className={`flex min-h-12 w-full max-w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-bold shadow-sm transition-colors sm:w-52 ${
                enabled
                  ? 'border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <span className="inline-flex items-center gap-2">
                {saving ? <Loader2 size={17} className="animate-spin" /> : <Power size={17} />}
                {saving ? 'Enregistrement...' : enabled ? 'Activé' : 'Désactivé'}
              </span>
              <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${enabled ? 'bg-emerald-800' : 'bg-slate-300'}`} aria-hidden="true">
                <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-[left,right] ${enabled ? 'right-1' : 'left-1'}`} />
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default StudentProfileAccess;
