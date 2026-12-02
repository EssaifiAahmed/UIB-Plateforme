import React, { useEffect, useState } from 'react';
import { PlusCircle, History, Send, Info, ChevronDown, RefreshCw, CheckCircle2, Clock, XCircle, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import styles from './Documents.module.css';

const defaultDocumentOptions = [
  { value: 'ATTESTATION_INSCRIPTION', label: "Attestation d'inscription" },
  { value: 'CERTIFICAT_SCOLARITE', label: 'Certificat de scolarité' },
  { value: 'RELEVE_NOTES', label: 'Relevé de notes' },
  { value: 'ATTESTATION_REUSSITE', label: 'Attestation de réussite' },
];

const statusMap: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  EN_ATTENTE: { label: 'En attente', className: 'statusPending', icon: Clock },
  ACCEPTEE: { label: 'Acceptée', className: 'statusProcessing', icon: RefreshCw },
  DELIVREE: { label: 'Délivrée', className: 'statusCompleted', icon: CheckCircle2 },
  REFUSEE: { label: 'Refusée', className: 'statusRejected', icon: XCircle },
};

const Documents: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [requestHistory, setRequestHistory] = useState<any[]>([]);
  const [documentOptions, setDocumentOptions] = useState(defaultDocumentOptions);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const data = await api.getMyDocumentRequests();
      setRequestHistory(Array.isArray(data) ? data : (data?.data || []));
    } catch (error) {
      console.error('Failed to fetch document requests:', error);
      setRequestHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocumentTypes = async () => {
    try {
      const student = await api.getCurrentStudent().catch(() => null);
      const latestInscription = student?.inscriptions?.[0];
      const ecoleId =
        latestInscription?.filiere?.departement?.ecole_id ||
        latestInscription?.filiere?.departement?.ecole?.id_ecole ||
        latestInscription?.filiere?.departement?.ecole?.id ||
        student?.personne?.candidat?.dossiers?.[0]?.ecole_id ||
        student?.personne?.candidat?.dossiers?.[0]?.ecole?.id_ecole;
      const payload = await api.getDocumentTypes(ecoleId ? Number(ecoleId) : undefined);
      const rawTypes = Array.isArray(payload) ? payload : (payload?.data || []);
      const configuredTypes = rawTypes
        .filter((item: any) => item.actif !== false)
        .map((item: any) => ({ value: item.value, label: item.label }));
      if (rawTypes.length) {
        setDocumentOptions(configuredTypes);
      }
    } catch (error) {
      console.error('Failed to fetch document types:', error);
      setDocumentOptions(defaultDocumentOptions);
    }
  };

  useEffect(() => {
    fetchRequests();
    fetchDocumentTypes();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedType) return;
    try {
      setSubmitting(true);
      await api.createMyDocumentRequest({ type_document: selectedType });
      setSelectedType('');
      await fetchRequests();
      alert('Demande envoyée à la scolarité.');
    } catch (error: any) {
      alert(error?.message || "Erreur lors de l'envoi de la demande.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    const meta = statusMap[status] || statusMap.EN_ATTENTE;
    const Icon = meta.icon;
    return (
      <span className={`${styles.statusBadge} ${styles[meta.className]}`}>
        <Icon size={14} /> {meta.label}
      </span>
    );
  };

  const getDocumentLabel = (type: string) => documentOptions.find((option) => option.value === type)?.label || type;

  return (
    <div className={styles.documentsPage}>
      <header className={styles.header}>
        <h1 className={styles.pageTitle}>Demande de Documents</h1>
        <p className={styles.pageSubtitle}>Envoyez vos demandes à l'agent de scolarité et suivez leur historique.</p>
      </header>

      <div className={styles.gridContainer}>
        <div className={styles.formCol}>
          <div className={styles.formCard}>
            <h3 className={styles.cardTitle}>
              <PlusCircle size={24} className={styles.primaryIcon} /> Nouvelle demande
            </h3>

            <form className={styles.requestForm} onSubmit={handleSubmit}>
              <div className={styles.formGroup}>
                <label htmlFor="doc-type">Type de document</label>
                <div className={styles.selectWrapper}>
                  <select
                    id="doc-type"
                    className={styles.formSelect}
                    value={selectedType}
                    onChange={(event) => setSelectedType(event.target.value)}
                  >
                    <option value="" disabled>Sélectionner un document...</option>
                    {documentOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={20} className={styles.selectIcon} />
                </div>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={!selectedType || submitting}>
                {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                Soumettre la demande
              </button>

              <div className={styles.infoBox}>
                <Info size={24} className={styles.infoIcon} />
                <p>
                  La demande est transmise directement à la scolarité. Le document sera préparé selon la procédure interne.
                </p>
              </div>
            </form>
          </div>
        </div>

        <div className={styles.historyCol}>
          <div className={styles.historyCard}>
            <div className={styles.historyHeader}>
              <h3 className={styles.cardTitle}>
                <History size={24} className={styles.primaryIcon} /> Historique des demandes
              </h3>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.historyTable}>
                <thead>
                  <tr>
                    <th>Type de document</th>
                    <th>Date de demande</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={3} className={styles.emptyTable}>
                        <Loader2 size={18} className="inline animate-spin mr-2" />
                        Chargement des demandes...
                      </td>
                    </tr>
                  ) : requestHistory.length ? (
                    requestHistory.map((req) => (
                      <tr key={req.id_demande || req.id} className={styles.tableRow}>
                        <td>
                          <div className={styles.docType}>{getDocumentLabel(req.type_document)}</div>
                          <div className={styles.docDetails}>Traitement par la scolarité</div>
                        </td>
                        <td className={styles.dateCol}>
                          {req.date_demande ? new Date(req.date_demande).toLocaleDateString('fr-FR') : '-'}
                        </td>
                        <td>{renderStatusBadge(req.statut)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className={styles.emptyTable}>Aucune demande enregistrée.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Documents;
