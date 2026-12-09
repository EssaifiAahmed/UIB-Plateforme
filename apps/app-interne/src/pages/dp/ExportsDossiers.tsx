import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FolderArchive, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { typeBourseLabel } from './bourse';

const formatDate = (value?: string | null) => (value ? new Date(value).toLocaleDateString('fr-FR') : '');

/** Télécharge le ZIP du dossier ; avant le 1er téléchargement, prévient que la candidature sera verrouillée. */
export const DossierZipButton: React.FC<{ dossier: any; onDone?: () => void; compact?: boolean }> = ({ dossier, onDone, compact }) => {
  const [busy, setBusy] = useState(false);
  const telecharger = async () => {
    const nom = [dossier.personne?.prenom, dossier.personne?.nom].filter(Boolean).join(' ') || 'ce candidat';
    if (!dossier.telecharge_le && !window.confirm(`Télécharger le dossier de ${nom} ?\n\nAprès ce téléchargement, le candidat ne pourra plus modifier sa candidature.`)) return;
    try {
      setBusy(true);
      await api.downloadAdmissionZip(dossier.id_dossier);
      onDone?.();
    } catch (err: any) {
      alert(err.message || 'Téléchargement du dossier impossible.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      onClick={telecharger}
      disabled={busy}
      title={dossier.telecharge_le ? `Déjà téléchargé le ${formatDate(dossier.telecharge_le)}` : 'Télécharger le dossier complet (ZIP)'}
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition-colors disabled:opacity-60"
    >
      {busy ? <Loader2 size={14} className="animate-spin" /> : <FolderArchive size={14} />}
      {compact ? 'ZIP' : 'Télécharger le dossier (ZIP)'}
    </button>
  );
};

/** Excel des boursiers : une ligne par étudiant, « Fourni / Manquant » par pièce. */
export const BoursiersExcelButton: React.FC<{ ecoleId?: number }> = ({ ecoleId }) => {
  const [busy, setBusy] = useState(false);
  const exporter = async () => {
    try {
      setBusy(true);
      const { total } = await api.downloadBoursiersExcel(ecoleId ? { ecoleId } : undefined);
      if (!total) alert('Aucune demande de bourse dans votre périmètre : le fichier est vide.');
    } catch (err: any) {
      alert(err.message || 'Export des demandes de bourse impossible.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      onClick={exporter}
      disabled={busy}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-60"
    >
      {busy ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
      Exporter les demandes de bourse (Excel)
    </button>
  );
};

/**
 * Dossiers des étudiants pour la scolarité (son école) et le président (toutes les écoles ou une seule) :
 * ZIP par étudiant et Excel des boursiers. Le périmètre est imposé par l'API.
 */
const DossiersEtudiants: React.FC<{ choixEcole?: boolean }> = ({ choixEcole }) => {
  const [dossiers, setDossiers] = useState<any[]>([]);
  const [ecoles, setEcoles] = useState<any[]>([]);
  const [ecoleId, setEcoleId] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState('');

  const charger = async () => {
    try {
      const res = await api.getAdmissions({ limit: 500, ...(ecoleId ? { ecoleId } : {}) });
      setDossiers(res.data || []);
      setErreur('');
    } catch (err: any) {
      setErreur(err.message || 'Chargement impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { charger(); }, [ecoleId]);
  useEffect(() => {
    if (choixEcole) api.getEcoles({ limit: 100 }).then((res: any) => setEcoles(res.data || res || [])).catch(() => setEcoles([]));
  }, [choixEcole]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dossiers des étudiants</h1>
          <p className="text-sm text-gray-500 mt-1">
            Un fichier ZIP par étudiant (Nom_Cycle_Année) et la liste Excel des demandes de bourse. Un dossier téléchargé n'est plus modifiable par le candidat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {choixEcole && (
            <select
              value={ecoleId ?? ''}
              onChange={(e) => { setLoading(true); setEcoleId(e.target.value ? Number(e.target.value) : undefined); }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Toutes les écoles</option>
              {ecoles.map((e) => <option key={e.id_ecole} value={e.id_ecole}>{e.nom}</option>)}
            </select>
          )}
          <BoursiersExcelButton ecoleId={ecoleId} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-gray-400"><Loader2 className="animate-spin" size={20} /> Chargement…</div>
        ) : erreur ? (
          <div className="p-10 text-center text-sm text-red-600">{erreur}</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Étudiant', 'École', 'Formation', 'Statut', 'Bourse', 'Téléchargé', ''].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {dossiers.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-gray-400">Aucun dossier dans votre périmètre.</td></tr>
              ) : dossiers.map((d) => (
                <tr key={d.id_dossier} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">{[d.personne?.nom, d.personne?.prenom].filter(Boolean).join(' ') || '-'}</td>
                  <td className="px-5 py-3 text-gray-600">{d.scoped_voeu?.filiere?.departement?.ecole?.nom || d.ecole?.nom || '-'}</td>
                  <td className="px-5 py-3 text-gray-600">{d.scoped_voeu?.filiere?.nom || d.filiere?.nom || '-'}</td>
                  <td className="px-5 py-3 text-xs font-semibold text-gray-600">{d.statut}</td>
                  <td className="px-5 py-3 text-xs text-gray-600">{d.demande_bourse ? typeBourseLabel(d) : '-'}</td>
                  <td className="px-5 py-3 text-xs text-gray-500">{formatDate(d.telecharge_le) || 'Non'}</td>
                  <td className="px-5 py-3 text-right"><DossierZipButton dossier={d} onDone={charger} compact /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="flex items-center gap-2 text-xs text-gray-400"><Download size={14} /> Les fichiers sont générés à partir des pièces déposées par les candidats.</p>
    </div>
  );
};

export default DossiersEtudiants;
