/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  Download,
  FileText,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { generateFinanceReportPdf } from '../../lib/financeReportPdf';
import styles from './FinanceDashboard.module.css';

const money = (value: number) => `${Number(value || 0).toLocaleString('fr-MA')} MAD`;

const FinanceDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<any[]>([]);
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalCollected: 0,
    scholarshipTotal: 0,
    recouvrementRate: 0,
    pendingAmount: 0,
    servicesTotal: 0,
    servicesPaid: 0,
    servicesPending: 0,
    pendingTransfers: 0
  });

  const [schools, setSchools] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [dossiersData, scholarshipsData, servicesData] = await Promise.all([
        api.getFinanceDossiers(),
        api.getScholarships(),
        api.getStudentServices()
      ]);

      const dList = Array.isArray(dossiersData) ? dossiersData : (dossiersData.data || []);
      const sList = Array.isArray(scholarshipsData) ? scholarshipsData : (scholarshipsData.data || []);
      const attributedScholarships = sList.filter((s: any) => s.decision === 'ATTRIBUEE' || !s.decision);
      const servicesList = Array.isArray(servicesData) ? servicesData : (servicesData.data || []);

      setScholarships(attributedScholarships);

      const allPayments: any[] = [];
      let tuitionCollected = 0;
      let totalNetDue = 0;
      let pendingTransfers = 0;

      const schoolMap: { [key: string]: { target: number; current: number } } = {};

      dList.forEach((d: any) => {
        const net = Number(d.montant_total_a_payer || d.montant_net) || 0;

        totalNetDue += net;

        const schoolName = d.etudiant?.inscriptions?.[0]?.filiere?.departement?.ecole?.nom || "SupTech Santé";

        if (!schoolMap[schoolName]) {
          schoolMap[schoolName] = { target: 0, current: 0 };
        }
        schoolMap[schoolName].target += net;

        let dossierPaid = 0;
        if (d.paiements) {
          d.paiements.forEach((p: any) => {
            const isValid = !p.annule && (p.statut_validation || 'VALIDE') === 'VALIDE';
            const isPendingTransfer = !p.annule && p.mode_paiement === 'VIREMENT' && p.statut_validation === 'EN_ATTENTE';
            if (isPendingTransfer) {
              pendingTransfers += 1;
            }
            if (!isValid) {
              return;
            }

            const pMontant = Number(p.montant) || 0;
            tuitionCollected += pMontant;
            dossierPaid += pMontant;

            allPayments.push({
              ...p,
              dossier: {
                ...d,
                etudiant: {
                  nom: `${d.etudiant?.personne?.nom || ''} ${d.etudiant?.personne?.prenom || ''}`.trim() || 'Étudiant'
                }
              }
            });
          });
        }

        schoolMap[schoolName].current += dossierPaid;
      });

      allPayments.sort((a, b) => new Date(b.date_paiement).getTime() - new Date(a.date_paiement).getTime());
      setPayments(allPayments);

      const serviceAmount = (service: any) => {
        const total = Number(service.montant_total_services);
        if (!Number.isNaN(total) && total > 0) return total;
        const periodMonths: Record<string, number> = { '1_MOIS': 1, '3_MOIS': 3, '6_MOIS': 6, ANNEE: 12 };
        const multiplier = periodMonths[service.periode_paiement_services] || 1;
        return (
          (service.transport_actif ? Number(service.montant_transport || 0) : 0)
          + (service.internat_actif ? Number(service.montant_internat || 0) : 0)
        ) * multiplier / 12;
      };
      const servicesTotal = servicesList.reduce((sum: number, service: any) => sum + serviceAmount(service), 0);
      const servicesPaid = servicesList.reduce((sum: number, service: any) => {
        return service.statut_paiement === 'PAYE' ? sum + serviceAmount(service) : sum;
      }, 0);
      const servicesPending = Math.max(0, servicesTotal - servicesPaid);

      const totalDue = totalNetDue;
      const totalCollected = tuitionCollected;
      const pendingAmount = Math.max(0, totalNetDue - tuitionCollected);
      const rate = totalDue > 0 ? Math.round((totalCollected / totalDue) * 100) : 0;

      setStats({
        totalCollected,
        scholarshipTotal: attributedScholarships.length
          ? Math.round(attributedScholarships.reduce((acc: number, s: any) => acc + Number(s.taux || 0), 0) / attributedScholarships.length)
          : 0,
        pendingAmount: pendingAmount > 0 ? pendingAmount : 0,
        recouvrementRate: rate,
        servicesTotal,
        servicesPaid,
        servicesPending,
        pendingTransfers
      });

      // Mettre en forme les écoles pour l'affichage
      const formattedSchools = Object.keys(schoolMap).map(name => {
        const target = schoolMap[name].target;
        const current = schoolMap[name].current;
        const progress = target > 0 ? Math.round((current / target) * 100) : 0;
        return {
          name,
          target: `${target.toLocaleString()} MAD`,
          current: `${current.toLocaleString()} MAD`,
          progress
        };
      });
      setSchools(formattedSchools);

    } catch (error) {
      console.error('Failed to fetch finance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async (type: 'mensuel' | 'hebdomadaire') => {
    await generateFinanceReportPdf({
      type,
      generatedBy: user?.prenom || user?.nom ? `${user?.prenom || ''} ${user?.nom || ''}`.trim() : undefined,
      filePrefix: 'Rapport_UIB',
      kpis: [
        { label: 'Taux de recouvrement', value: `${stats.recouvrementRate}%`, detail: 'Frais de scolarité validés' },
        { label: 'Montant encaissé', value: money(stats.totalCollected), detail: 'Paiements validés' },
        { label: 'Reste à payer', value: money(stats.pendingAmount), detail: 'Scolarité restante' },
        { label: 'Bourses attribuées', value: `${scholarships.length}`, detail: `${stats.scholarshipTotal}% de taux moyen` },
        { label: 'Services étudiants', value: money(stats.servicesTotal), detail: `${money(stats.servicesPaid)} payés` },
        { label: 'Services en attente', value: money(stats.servicesPending), detail: 'Transport / logement' },
        { label: 'Virements en attente', value: String(stats.pendingTransfers), detail: 'À valider par la finance' },
      ],
      schools,
      payments: payments.slice(0, 10).map((payment) => ({
        date: payment.date_paiement ? new Date(payment.date_paiement).toLocaleDateString('fr-FR') : '-',
        student: payment.dossier?.etudiant?.nom || 'Étudiant',
        detail: `${payment.mode_paiement || '-'} - ${payment.reference || 'Sans référence'}`,
        amount: money(Number(payment.montant)),
        status: 'Confirmé',
      })),
    });
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement des données financières...</p>
      </div>
    );
  }

  const userInitials = user?.prenom && user?.nom
    ? `${user.prenom[0]}${user.nom[0]}`.toUpperCase()
    : 'FI';

  return (
    <div className={styles.container}>
      {/* SECTION TOP: PROFIL AGENT */}
      <div className={styles.agentHeader}>
        <div className={styles.agentInfo}>
          <div className={styles.agentAvatar}>{userInitials}</div>
          <div>
            <h1 className={styles.agentName}>{user?.prenom} {user?.nom}</h1>
            <p className={styles.agentRole}>{user?.roles?.[0]?.replace('_', ' ') || 'Agent Finance'}</p>
            <span className={styles.agentStatus}>En ligne • {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
        <div className={styles.agentActions}>
          <button
            className={styles.secondaryBtn}
            onClick={() => generateReport('hebdomadaire')}
          >
            <FileText size={18} /> Hebdomadaire
          </button>
          <button
            className={styles.explorerBtn}
            onClick={() => generateReport('mensuel')}
          >
            <Download size={18} /> Rapport Mensuel
          </button>
        </div>
      </div>

      {/* KPI GRID */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>RECOUVREMENT</p>
          <h3 className={styles.statValue}>{stats.recouvrementRate}%</h3>
          <span className={`${styles.trend} ${styles.neutral}`}>Taux Global</span>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>SOLDE DE CAISSE</p>
          <h3 className={styles.statValue}>{money(stats.totalCollected)}</h3>
          <span className={`${styles.trend} ${styles.neutral}`}>Paiements validés</span>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>RETARDS (RÉEL)</p>
          <h3 className={styles.statValue}>{money(stats.pendingAmount)}</h3>
          <span className={`${styles.trend} ${styles.neutral}`}>Scolarité + services restants</span>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>BOURSES ALLOUÉES</p>
          <h3 className={styles.statValue}>{stats.scholarshipTotal}%</h3>
          <span className={`${styles.trend} ${styles.neutral}`}>{scholarships.length} bénéficiaires</span>
        </div>
      </div>

      <div className={styles.mainGrid}>
        {/* TRANSACTIONS RÉCENTES */}
        <div className={styles.cardSection}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Derniers Encaissements</h2>
            <Link to="/finance/payments" className={styles.textBtn}>Voir tout</Link>
          </div>
          <div className={styles.list}>
            {payments.length > 0 ? (
              payments.slice(0, 5).map((p: any) => (
                <TransactionItem
                  key={p.id_paiement}
                  label={p.dossier?.etudiant?.nom || 'Étudiant'}
                  detail={`${p.mode_paiement} - ${p.reference || 'Sans ref'}`}
                  amount={`+${(Number(p.montant) || 0).toLocaleString()}`}
                  status="Confirmé"
                  type="positive"
                />
              ))
            ) : (
              <p className={styles.emptyMsg}>Aucun encaissement récent.</p>
            )}
          </div>
        </div>

        {/* BOURSES & EXONÉRATIONS */}
        <div className={styles.cardSection}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Bourses & Exonérations</h2>
          </div>
          <div className={styles.list}>
            {scholarships.length > 0 ? (
              scholarships.slice(0, 3).map((s: any) => (
                <ScholarshipItem
                  key={s.id_bourse}
                  title={s.type_bourse || 'Bourse Académique'}
                  count={`${s.etudiant?.personne?.nom || ''} ${s.etudiant?.personne?.prenom || ''}`.trim() || '1 étudiant'}
                  amount={`${Number(s.taux || 0).toLocaleString()}%`}
                />
              ))
            ) : (
              <p className={styles.emptyMsg}>Aucune bourse allouée.</p>
            )}
          </div>
          <div className={styles.actionsList} style={{ marginTop: '1.5rem' }}>
            <Link to="/finance/scholarships" className={`${styles.actionItem} block text-center py-2 px-4 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-700 font-medium transition-colors`}>Voir les bourses attribuées</Link>
          </div>
        </div>
      </div>

      {/* SECTION RÉCAPITULATIVE PAR ÉCOLE */}
      <div className={styles.schoolRecap}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>Récapitulatif par École</h2>
        </div>
        <div className={styles.schoolGrid}>
          {schools.length > 0 ? (
            schools.map((school: any, idx: number) => (
              <SchoolCard
                key={idx}
                name={school.name}
                target={school.target}
                current={school.current}
                progress={school.progress}
              />
            ))
          ) : (
            <p className={styles.emptyMsg} style={{ padding: '2rem 0', gridColumn: '1 / -1', textAlign: 'center' }}>
              Aucune donnée par école disponible pour le moment.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const TransactionItem: React.FC<{ label: string, detail: string, amount: string, status: string, type: 'positive' | 'negative' | 'neutral' }> = ({ label, detail, amount, status, type }) => (
  <div className={styles.itemRow}>
    <div className={styles.itemMain}>
      <div className={`${styles.statusDot} ${styles[type]}`}></div>
      <div>
        <p className={styles.itemLabel}>{label}</p>
        <p className={styles.itemDetail}>{detail}</p>
      </div>
    </div>
    <div className={styles.itemMeta}>
      <p className={`${styles.itemAmount} ${styles[type]}`}>{amount} MAD</p>
      <span className={styles.itemStatus}>{status}</span>
    </div>
  </div>
);

const ScholarshipItem: React.FC<{ title: string, count: string, amount: string }> = ({ title, count, amount }) => (
  <div className={styles.itemRow}>
    <div className={styles.itemMain}>
      <div className={styles.statusDot} style={{ background: '#3b82f6' }}></div>
      <div>
        <p className={styles.itemLabel}>{title}</p>
        <p className={styles.itemDetail}>{count}</p>
      </div>
    </div>
    <div className={styles.itemMeta}>
      <p className={styles.itemAmount} style={{ color: '#1e293b' }}>{amount}</p>
    </div>
  </div>
);

const SchoolCard: React.FC<{ name: string, target: string, current: string, progress: number }> = ({ name, target, current, progress }) => (
  <div className={styles.schoolItem}>
    <p className={styles.schoolName}>{name}</p>
    <div className={styles.progressWrapper}>
      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: `${progress}%` }}></div>
      </div>
      <span className={styles.progressLabel}>{progress}%</span>
    </div>
    <div className={styles.schoolDetails}>
      <p>Collecté: <strong>{current}</strong></p>
      <p>Objectif: <strong>{target}</strong></p>
    </div>
  </div>
);

export default FinanceDashboard;



