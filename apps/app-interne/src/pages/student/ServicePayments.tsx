import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bus, CalendarDays, Check, CloudUpload, Home, Loader2, ReceiptText, UploadCloud, Wallet } from 'lucide-react';
import { api } from '../../lib/api';
import styles from './Payments.module.css';

const formatMoney = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} DH`;

const parseTransferAmount = (value: string) => {
  const amount = Number(String(value || '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
};

const extractUploadUrl = (uploaded: any) => (
  uploaded?.url ||
  uploaded?.file_url ||
  uploaded?.path ||
  uploaded?.location ||
  uploaded?.data?.url ||
  uploaded?.data?.file_url ||
  uploaded?.data?.path ||
  uploaded?.data?.location
);

const periodLabels: Record<string, string> = {
  '1_MOIS': '1 mois',
  '3_MOIS': '3 mois',
  '6_MOIS': '6 mois',
  ANNEE: 'Par an',
};

const logementLabels: Record<string, string> = {
  DOUBLE: 'Chambre double',
  INDIVIDUELLE: 'Chambre individuelle',
};

const formatDate = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('fr-FR');
};

const ServicePayments: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [service, setService] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchService();
  }, []);

  const fetchService = async () => {
    try {
      setLoading(true);
      const response = await api.getMyStudentServices();
      setService(response?.data || null);
    } catch (error) {
      console.error('Failed to fetch student services:', error);
      setService(null);
    } finally {
      setLoading(false);
    }
  };

  const validatePdf = (selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf' && !selectedFile.name.toLowerCase().endsWith('.pdf')) {
      alert('Erreur : seuls les fichiers PDF sont acceptés.');
      return false;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      alert('Erreur : le fichier ne doit pas dépasser 5 Mo.');
      return false;
    }
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && validatePdf(selectedFile)) setFile(selectedFile);
  };

  const handleUploadSubmit = async () => {
    const amount = parseTransferAmount(transferAmount);
    if (!hasService) {
      alert('Aucun service a payer.');
      return;
    }
    if (!file) {
      alert('Veuillez televerser un fichier PDF avant de soumettre le recu.');
      return;
    }
    if (!amount) {
      alert('Veuillez saisir un montant de virement valide.');
      return;
    }

    try {
      setSubmittingTransfer(true);
      const uploaded = await api.uploadPaymentProof(file);
      const receiptUrl = extractUploadUrl(uploaded);
      if (!receiptUrl) {
        throw new Error("Le fichier est televerse, mais l'API n'a pas retourne l'URL du recu.");
      }

      await api.submitStudentTransfer({
        montant: amount,
        recu_url: receiptUrl,
        reference: `SERVICE-${Date.now()}`,
        type_paiement: service?.transport_actif && service?.internat_actif
          ? 'INTERNAT_TRANSPORT'
          : service?.internat_actif
            ? 'INTERNAT'
            : 'TRANSPORT',
      });
      alert(`Reçu service "${file.name}" soumis à la finance pour validation.`);
      setFile(null);
      setTransferAmount('');
      fetchService();
    } catch (error: any) {
      alert(error?.message || "Erreur lors de la soumission du reçu de service.");
    } finally {
      setSubmittingTransfer(false);
    }
  };

  const activeServices = useMemo(() => {
    const items = [];
    if (service?.transport_actif) items.push({ label: 'Transport', amount: Number(service.montant_transport || 0), icon: Bus });
    if (service?.internat_actif) {
      items.push({
        label: `Logement - ${logementLabels[service.type_logement] || 'Chambre double'} / mois`,
        amount: Number(service.montant_internat || 0) / 12,
        icon: Home,
      });
    }
    return items;
  }, [service]);

  const total = Number(service?.montant_total_services || 0);
  const hasService = activeServices.length > 0 && total > 0;
  const canHighlightSubmit = Boolean(file && parseTransferAmount(transferAmount) > 0 && hasService);

  useEffect(() => {
    if (hasService) setTransferAmount(String(total));
  }, [hasService, total]);

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement de vos services...</p>
      </div>
    );
  }

  return (
    <div className={styles.paymentsPage}>
      <header className={styles.header}>
        <h1 className={styles.pageTitle}>Paiement service</h1>
        <p className={styles.pageSubtitle}>Consultez les services attribués par la finance et envoyez votre reçu de paiement.</p>
      </header>

      <div className={styles.financialCardsGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Services actifs</span>
            <div className={styles.iconWrapperPrimary}>
              <ReceiptText size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{activeServices.length}</span>
            <span className={styles.cardMeta}>{activeServices.map(item => item.label).join(' + ') || 'Aucun service attribué'}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Type de paiement</span>
            <div className={styles.iconWrapperTertiary}>
              <Wallet size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{periodLabels[service?.periode_paiement_services] || '1 mois'}</span>
            <span className={styles.cardMeta}>Durée choisie par la finance</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Début service</span>
            <div className={styles.iconWrapperPrimary}>
              <CalendarDays size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{formatDate(service?.date_debut_service)}</span>
            <span className={styles.cardMeta}>Date de démarrage du service</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Prochain paiement</span>
            <div className={styles.iconWrapperTertiary}>
              <CalendarDays size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{formatDate(service?.date_prochain_paiement_service)}</span>
            <span className={styles.cardMeta}>Selon le type de paiement choisi</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Fin des paiements</span>
            <div className={styles.iconWrapperPrimary}>
              <CalendarDays size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{formatDate(service?.date_fin_paiement_service)}</span>
            <span className={styles.cardMeta}>Dernière échéance du service</span>
          </div>
        </div>

        <div className={styles.summaryCardDark}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabelDark}>À payer services</span>
            <div className={styles.iconWrapperDark}>
              <UploadCloud size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValueDark}>{formatMoney(total)}</span>
            <span className={styles.cardMetaDark}>{service?.statut_paiement === 'PAYE' ? 'Service marqué payé' : 'En attente de paiement'}</span>
          </div>
        </div>
      </div>

      <div className={styles.uploadSection}>
        <div className={styles.uploadInfo}>
          <div className={styles.uploadIconLabel}>
            <ReceiptText size={24} />
          </div>
          <h3 className={styles.uploadTitle}>Reçu de paiement service</h3>
          <p className={styles.uploadDesc}>
            Le reçu concerne uniquement le transport et/ou le logement. Les frais de scolarité restent dans la section Paiements.
          </p>
          <ul className={styles.uploadChecklist}>
            {activeServices.map(item => (
              <li key={item.label}>
                <item.icon size={18} className={styles.checkIcon} /> {item.label}: {formatMoney(item.amount)}
              </li>
            ))}
            <li><Check size={18} className={styles.checkIcon} /> Fichier accepté : PDF uniquement</li>
          </ul>
        </div>

        <div className={styles.uploadAction}>
          <label className="w-full text-sm font-semibold text-slate-700 mb-4">
            Montant du virement service
            <input
              type="number"
              min={1}
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Ex: 3000"
              disabled={!hasService}
            />
          </label>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="application/pdf"
            style={{ display: 'none' }}
          />
          <div
            className={`${styles.dropZone} ${file ? 'border-emerald-500 bg-emerald-50/20' : ''}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const selectedFile = event.dataTransfer.files?.[0];
              if (selectedFile && validatePdf(selectedFile)) setFile(selectedFile);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
          >
            <CloudUpload size={48} className={file ? 'text-emerald-500' : styles.dropIcon} />
            {file ? (
              <>
                <h4 className="text-emerald-700 font-bold text-sm mt-2">{file.name}</h4>
                <p className="text-xs text-slate-400 mt-1">{(file.size / 1024).toFixed(1)} KB - Prêt à l'envoi</p>
              </>
            ) : (
              <>
                <h4 className={styles.dropTitle}>{hasService ? 'Glissez et déposez le reçu PDF ici' : 'Aucun service à payer'}</h4>
                <p className={styles.dropSubtitle}>{hasService ? 'ou cliquez pour parcourir vos fichiers' : 'La finance doit d’abord attribuer un service.'}</p>
                <button
                  className={styles.browseBtn}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  Parcourir
                </button>
              </>
            )}
          </div>
          <div className={styles.submitWrapper}>
            <button
              className={canHighlightSubmit ? 'w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors cursor-pointer' : styles.submitBtn}
              disabled={submittingTransfer}
              onClick={handleUploadSubmit}
              type="button"
            >
              {submittingTransfer ? 'Envoi en cours...' : 'Soumettre le reçu service'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServicePayments;
