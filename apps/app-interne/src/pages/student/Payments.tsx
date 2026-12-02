import React, { useEffect, useState } from 'react';
import { Wallet, CheckCircle2, Clock, UploadCloud, Check, CloudUpload, History, Loader2, Percent } from 'lucide-react';
import { api } from '../../lib/api';
import styles from './Payments.module.css';

const formatMoney = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} DH`;

const tuitionByType: Record<string, number> = {
  MASTER: 32000,
  CYCLE_INGENIEUR: 42000,
  LICENCE: 28000,
  PREPA: 38000,
};

const registrationFee = 3550;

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

const normalize = (value: any) => String(value || '').trim().toLowerCase();
const sameNonEmpty = (left: any, right: any) => {
  const normalizedLeft = normalize(left);
  const normalizedRight = normalize(right);
  return Boolean(normalizedLeft && normalizedRight && normalizedLeft === normalizedRight);
};

const getAdmissionFiliere = (student: any) => {
  const inscription = student?.inscriptions?.[0];
  if (inscription?.filiere) return inscription.filiere;

  const dossiers = student?.personne?.candidat?.dossiers || [];
  const dossier = student?.admission_dossier || dossiers[0] || {};
  const admittedVoeu = student?.admission_filiere
    ? { filiere: student.admission_filiere }
    : dossiers
      .flatMap((item: any) => item.voeux || [])
      .find((voeu: any) => voeu.statut === 'ADMIS') || dossier?.voeux?.[0] || {};

  return admittedVoeu?.filiere || {};
};

const buildFinancialFallback = async () => {
  const student = await api.getCurrentStudent();
  const scholarshipsResponse = await api.getScholarships().catch(() => ({ data: [] }));
  const scholarships = Array.isArray(scholarshipsResponse) ? scholarshipsResponse : (scholarshipsResponse?.data || []);
  const scholarship = scholarships.find((item: any) => {
    const scholarshipStudent = item.etudiant || {};
    const scholarshipPerson = scholarshipStudent.personne || {};
    const studentPerson = student?.personne || {};
    const scholarshipName = normalize(`${scholarshipPerson.prenom || ''} ${scholarshipPerson.nom || ''}`);
    const studentName = normalize(`${studentPerson.prenom || ''} ${studentPerson.nom || ''}`);
    const scholarshipStudentId = Number(item.etudiant_id || scholarshipStudent.id_etudiant);
    const currentStudentId = Number(student?.id_etudiant);

    return (
      (Number.isFinite(scholarshipStudentId) && Number.isFinite(currentStudentId) && scholarshipStudentId === currentStudentId) ||
      sameNonEmpty(scholarshipStudent.code_apogee, student?.code_apogee) ||
      sameNonEmpty(scholarshipPerson.email_personnel, studentPerson.email_personnel) ||
      sameNonEmpty(scholarshipPerson.email_academique, studentPerson.email_academique) ||
      (scholarshipName && scholarshipName === studentName)
    );
  });

  const filiere = getAdmissionFiliere(student);
  const tuition = tuitionByType[filiere?.type] || Number(student?.inscriptions?.[0]?.filiere?.frais_scolarite || 0);
  const montantTotal = tuition ? tuition + registrationFee : 38550;
  const taux = Number(scholarship?.taux || 0);
  const montantBourse = Math.round((montantTotal * taux) / 100);
  const montantNet = Math.max(montantTotal - montantBourse, 0);

  return {
    id_dossier: null,
    etudiant_id: student?.id_etudiant,
    etudiant: student,
    annee: scholarship?.annee || null,
    bourse: scholarship || null,
    montant_total: montantTotal,
    montant_bourse: montantBourse,
    montant_net: montantNet,
    montant_scolarite_total: montantTotal,
    montant_scolarite_net: montantNet,
    montant_services: 0,
    montant_total_a_payer: montantNet,
    paiements: [],
  };
};

const shouldUseFinancialFallback = (dossier: any) => {
  if (!dossier) return true;
  const hasAmount = Number(dossier?.montant_total_a_payer || dossier?.montant_net || dossier?.montant_total || 0) > 0;
  return !hasAmount;
};

const mergeFinancialDossier = (dossier: any, fallback: any) => {
  if (!fallback) return dossier;
  if (!dossier) return fallback;
  const useFallbackScholarship = Boolean(fallback.bourse?.id_bourse || fallback.bourse?.etudiant_id);
  const useFallbackAmounts = shouldUseFinancialFallback(dossier);

  return {
    ...dossier,
    etudiant: dossier.etudiant || fallback.etudiant,
    annee: dossier.annee || fallback.annee,
    bourse: useFallbackScholarship ? fallback.bourse : (dossier.bourse || fallback.bourse),
    montant_total: useFallbackScholarship || useFallbackAmounts ? fallback.montant_total : (dossier.montant_total ?? fallback.montant_total),
    montant_bourse: useFallbackScholarship || useFallbackAmounts ? fallback.montant_bourse : (dossier.montant_bourse ?? fallback.montant_bourse),
    montant_net: useFallbackScholarship || useFallbackAmounts ? fallback.montant_net : (dossier.montant_net ?? fallback.montant_net),
    montant_scolarite_total: useFallbackScholarship || useFallbackAmounts ? fallback.montant_scolarite_total : (dossier.montant_scolarite_total ?? fallback.montant_scolarite_total),
    montant_scolarite_net: useFallbackScholarship || useFallbackAmounts ? fallback.montant_scolarite_net : (dossier.montant_scolarite_net ?? fallback.montant_scolarite_net),
    montant_total_a_payer: useFallbackScholarship || useFallbackAmounts ? fallback.montant_total_a_payer : (dossier.montant_total_a_payer ?? fallback.montant_total_a_payer),
    paiements: dossier.paiements || fallback.paiements,
  };
};

const Payments: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.getMyFinancialDossier();
      const fallback = await buildFinancialFallback();
      setDossier(mergeFinancialDossier(response?.data, fallback));
    } catch (error) {
      console.error('Failed to fetch financial data:', error);
      setDossier(await buildFinancialFallback().catch(() => null));
    } finally {
      setLoading(false);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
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

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const selectedFile = e.dataTransfer.files?.[0];
    if (selectedFile && validatePdf(selectedFile)) setFile(selectedFile);
  };

  const handleUploadSubmit = async () => {
    const amount = parseTransferAmount(transferAmount);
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
        reference: `VIR-${Date.now()}`,
      });
      alert(`Reçu "${file.name}" soumis à la finance pour validation.`);
      setFile(null);
      setTransferAmount('');
      fetchData();
    } catch (error: any) {
      alert(error?.message || "Erreur lors de la soumission du reçu de virement.");
    } finally {
      setSubmittingTransfer(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement de votre situation financière...</p>
      </div>
    );
  }

  const validPayments = (dossier?.paiements || []).filter((payment: any) => (
    !payment.annule && (payment.statut_validation || 'VALIDE') === 'VALIDE'
  ));
  const pendingPayments = (dossier?.paiements || []).filter((payment: any) => (
    !payment.annule && (payment.statut_validation || 'VALIDE') === 'EN_ATTENTE'
  ));
  const totalAmount = Number(dossier?.montant_total_a_payer ?? dossier?.montant_scolarite_net ?? dossier?.montant_net ?? dossier?.montant_total ?? 0);
  const amountPaid = validPayments.reduce((acc: number, payment: any) => acc + Number(payment.montant || 0), 0);
  const remainingBalance = Math.max(totalAmount - amountPaid, 0);
  const scholarshipRate = Number(dossier?.bourse?.taux || 0);
  const completionPercentage = totalAmount > 0 ? Math.round((amountPaid / totalAmount) * 100) : 0;
  const academicYear = dossier?.annee?.libelle ? `Année Universitaire ${dossier.annee.libelle}` : 'Année universitaire non renseignée';
  const transactions = dossier?.paiements || [];
  const canHighlightSubmit = Boolean(file && parseTransferAmount(transferAmount) > 0);

  return (
    <div className={styles.paymentsPage}>
      <header className={styles.header}>
        <h1 className={styles.pageTitle}>Aperçu Financier</h1>
        <p className={styles.pageSubtitle}>Consultez votre situation financière et envoyez votre preuve de virement.</p>
      </header>

      <div className={styles.financialCardsGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Montant total à payer</span>
            <div className={styles.iconWrapperTertiary}>
              <Wallet size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{formatMoney(totalAmount)}</span>
            <span className={styles.cardMeta}>{academicYear}</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Taux de bourse</span>
            <div className={styles.iconWrapperPrimary}>
              <Percent size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{scholarshipRate}%</span>
            <span className={styles.cardMeta}>Déduction appliquée sur le dossier financier</span>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabel}>Montant déjà payé</span>
            <div className={styles.iconWrapperPrimary}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValue}>{formatMoney(amountPaid)}</span>
            <div className={styles.progressBarWrapper}>
              <div className={styles.progressFill} style={{ width: `${Math.min(completionPercentage, 100)}%` }} />
            </div>
            <span className={styles.progressMeta}>{completionPercentage}% complété</span>
          </div>
        </div>

        <div className={styles.summaryCardDark}>
          <div className={styles.cardHeader}>
            <span className={styles.cardLabelDark}>Reste à payer</span>
            <div className={styles.iconWrapperDark}>
              <Clock size={20} />
            </div>
          </div>
          <div className={styles.cardBody}>
            <span className={styles.amountValueDark}>{formatMoney(remainingBalance)}</span>
            <span className={styles.cardMetaDark}>{pendingPayments.length} virement(s) en attente</span>
          </div>
        </div>
      </div>

      <div className={styles.uploadSection}>
        <div className={styles.uploadInfo}>
          <div className={styles.uploadIconLabel}>
            <UploadCloud size={24} />
          </div>
          <h3 className={styles.uploadTitle}>Soumettre une preuve de paiement</h3>
          <p className={styles.uploadDesc}>
            Saisissez uniquement le montant du virement, puis téléversez le reçu bancaire au format PDF.
          </p>
          <ul className={styles.uploadChecklist}>
            <li><Check size={18} className={styles.checkIcon} /> Fichier accepté : PDF uniquement</li>
            <li><Check size={18} className={styles.checkIcon} /> La finance validera le reçu après vérification</li>
          </ul>
        </div>

        <div className={styles.uploadAction}>
          <label className="w-full text-sm font-semibold text-slate-700 mb-4">
            Montant du virement
            <input
              type="number"
              min={1}
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Ex: 5000"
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
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleBrowseClick}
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
                <h4 className={styles.dropTitle}>Glissez et déposez le fichier PDF ici</h4>
                <p className={styles.dropSubtitle}>ou cliquez pour parcourir vos fichiers</p>
                <button
                  className={styles.browseBtn}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleBrowseClick();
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
              {submittingTransfer ? 'Envoi en cours...' : 'Soumettre le reçu de virement'}
            </button>
          </div>
        </div>
      </div>

      <div className={styles.transactionsSection}>
        <div className={styles.transactionsHeader}>
          <h3 className={styles.transactionsTitle}>
            <History size={20} className={styles.primaryIcon} /> Historique des paiements
          </h3>
        </div>
        <div className={styles.tableWrapper}>
          <table className={styles.transactionsTable}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Mode</th>
                <th>Montant</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length > 0 ? (
                transactions.map((trx: any) => (
                  <tr key={trx.id_paiement || trx.id}>
                    <td className={styles.dateCol}>{new Date(trx.date_paiement || trx.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td className={styles.descCol}>{trx.mode_paiement}</td>
                    <td className={styles.amountCol}>{formatMoney(Number(trx.montant || 0))}</td>
                    <td>
                      <span className={styles.statusPill}>{trx.statut_validation || 'VALIDE'}</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className={styles.emptyTable}>Aucune transaction enregistrée.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Payments;
