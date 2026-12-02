import React, { useEffect, useState } from 'react';
import { FileCog, FileUp, Loader2, Save, ExternalLink } from 'lucide-react';
import { api, resolveApiFileUrl } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

type DocumentTypeConfig = {
  value: string;
  label: string;
  actif: boolean;
  canevas_url?: string | null;
};

const defaultDocumentTypes: DocumentTypeConfig[] = [
  { value: 'ATTESTATION_INSCRIPTION', label: "Attestation d'inscription", actif: true, canevas_url: null },
  { value: 'CERTIFICAT_SCOLARITE', label: 'Certificat de scolarite', actif: true, canevas_url: null },
  { value: 'RELEVE_NOTES', label: 'Releve de notes', actif: true, canevas_url: null },
  { value: 'ATTESTATION_REUSSITE', label: 'Attestation de reussite', actif: true, canevas_url: null },
];

const DocumentTypesPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [types, setTypes] = useState<DocumentTypeConfig[]>([]);

  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentSchoolName = user?.ecole?.nom || 'Ma Scolarite';

  useEffect(() => {
    fetchTypes();
  }, [agentSchoolId]);

  const fetchTypes = async () => {
    try {
      setLoading(true);
      const payload = await api.getDocumentTypes(agentSchoolId ? Number(agentSchoolId) : undefined);
      const loadedTypes = Array.isArray(payload) ? payload : (payload.data || []);
      setTypes(loadedTypes.length ? loadedTypes : defaultDocumentTypes);
    } catch (error) {
      console.error('Failed to fetch document types:', error);
      setTypes(defaultDocumentTypes);
    } finally {
      setLoading(false);
    }
  };

  const updateType = (value: string, patch: Partial<DocumentTypeConfig>) => {
    setTypes((current) => current.map((item) => (item.value === value ? { ...item, ...patch } : item)));
  };

  const handleCanevasUpload = async (value: string, file?: File) => {
    if (!file) return;
    try {
      setSaving(true);
      const uploadRes = await api.uploadPaymentProof(file);
      const canevasUrl = uploadRes.url || uploadRes.filePath;
      const nextTypes = types.map((item) => (item.value === value ? { ...item, canevas_url: canevasUrl } : item));
      setTypes(nextTypes);
      await api.updateDocumentTypes({
        ecoleId: agentSchoolId ? Number(agentSchoolId) : undefined,
        types: nextTypes,
      });
      alert('Canevas enregistre avec succes.');
    } catch (error) {
      console.error('Failed to upload document canvas:', error);
      alert('Erreur lors du televersement du canevas.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.updateDocumentTypes({
        ecoleId: agentSchoolId ? Number(agentSchoolId) : undefined,
        types,
      });
      alert('Types de documents mis a jour.');
    } catch (error) {
      console.error('Failed to save document types:', error);
      alert('Erreur lors de la mise a jour.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center gap-3 text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin" />
        Chargement des types de documents...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Modeles Documents</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure les modeles utilises pour generer les documents demandes par les etudiants de <strong>{agentSchoolName}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0066b3] px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer
        </button>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
            <FileCog className="h-5 w-5 text-[#0066b3]" />
            Modeles de generation
          </h2>
        </div>

        <div className="divide-y divide-slate-100">
          {types.map((type) => (
            <div key={type.value} className="grid gap-4 px-5 py-4 lg:grid-cols-[1.2fr_0.8fr_1fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{type.value}</p>
                <input
                  value={type.label}
                  onChange={(event) => updateType(type.value, { label: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900"
                />
              </div>

              <label className="inline-flex items-center gap-3 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={type.actif !== false}
                  onChange={(event) => updateType(type.value, { actif: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Type demandable par les etudiants
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  id={`canevas-${type.value}`}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(event) => handleCanevasUpload(type.value, event.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => document.getElementById(`canevas-${type.value}`)?.click()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <FileUp className="h-4 w-4" />
                  Canevas PDF
                </button>
                {type.canevas_url && (
                  <a
                    href={resolveApiFileUrl(type.canevas_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#0066b3]"
                  >
                    Voir canevas <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}

          {!types.length && (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Aucun modele de document configure.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default DocumentTypesPage;
