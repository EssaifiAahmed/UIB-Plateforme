import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  FileText,
  Loader2,
  MoreVertical
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import styles from './Inscriptions.module.css';

const InscriptionsPage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [inscriptions, setInscriptions] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    total: 0
  });

  const agentSchoolName = user?.ecole?.nom || 'Ma Scolarité';
  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;

  useEffect(() => {
    // Un agent rattaché à l'école sans campus précis voit tous les campus de l'école.
    fetchData();
  }, [agentSchoolId, agentCampusId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await api.getInscriptions({
        ...(agentSchoolId && { ecoleId: agentSchoolId }),
        ...(agentCampusId && { campusId: agentCampusId }),
      });
      const list = Array.isArray(data) ? data : (data.data || []);
      setInscriptions(list);

      setSummary({
        total: list.length
      });
    } catch (error) {
      console.error('Failed to fetch inscriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement des dossiers d'inscription...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>Inscriptions Annuelles</h1>
          <p className={styles.subtitle}>Consultez le statut des inscriptions et réinscriptions pour <strong>{agentSchoolName}</strong></p>
        </div>
        <div className={styles.yearBadge}>Campagne Active</div>
      </header>

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard} style={{ gridColumn: 'span 3', maxWidth: '400px', margin: '0 auto' }}>
          <div className={styles.summaryHeader}>
            <TrendingUp size={20} className={styles.trendIcon} />
            <span className={styles.summaryLabel}>Total Inscrits</span>
          </div>
          <p className={styles.summaryValue}>{summary.total.toLocaleString()}</p>
          <div className={styles.progressBar}><div className={styles.progress} style={{ width: '100%' }}></div></div>
          <p className={styles.progressLabel}>Dossiers enregistrés en base de données</p>
        </div>
      </div>

      <div className={styles.mainGrid}>
        <div className={styles.listSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Liste des Inscriptions</h2>
          </div>
          <div className={styles.list}>
            {inscriptions.length > 0 ? (
              inscriptions.map((ins: any) => {
                const sName = ins.etudiant?.personne
                  ? `${ins.etudiant.personne.prenom} ${ins.etudiant.personne.nom}`
                  : (ins.etudiant?.nom || 'Inconnu');
                return (
                  <InscriptionRow
                    key={ins.id_inscription}
                    id={ins.id_inscription}
                    name={sName}
                    school={ins.filiere?.nom || 'N/A'}
                    level={ins.niveau?.nom || 'N/A'}
                    type={ins.est_redoublant ? 'Réinscription' : 'Nouvelle'}
                    status={ins.status}
                    date={ins.date_inscription ? new Date(ins.date_inscription).toLocaleDateString() : 'N/A'}
                  />
                );
              })
            ) : (
              <p className={styles.emptyMsg}>Aucun dossier trouvé.</p>
            )}
          </div>
        </div>

        <aside className={styles.guideSection}>
          <div className={styles.guideCard}>
            <h3 className={styles.guideTitle}>Note Scolarité</h3>
            <p style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: '1.5', marginBottom: '1rem' }}>
              La validation administrative et pédagogique définitive des dossiers d'inscription est gérée par le <strong>Directeur Pédagogique (DP)</strong>. Les agents de scolarité disposent d'un accès en lecture seule pour suivre le statut de chaque étudiant.
            </p>
            <h3 className={styles.guideTitle}>Documents Requis</h3>
            <ul className={styles.docList}>
              <li><FileText size={16} /> Baccalauréat Original</li>
              <li><FileText size={16} /> Relevés de Notes</li>
              <li><FileText size={16} /> Copie de la CIN</li>
              <li><FileText size={16} /> 4 Photos d'identité</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};

interface RowProps {
  id: number;
  name: string;
  school: string;
  level: string;
  type: string;
  status: string;
  date: string;
}

const InscriptionRow: React.FC<RowProps> = ({ id, name, school, level, type, status, date }) => (
  <div className={styles.row}>
    <div className={styles.rowInfo}>
      <p className={styles.rowName}>{name}</p>
      <p className={styles.rowMeta}>{school} • {level}</p>
    </div>
    <div className={styles.rowType}>{type}</div>
    <div className={styles.rowDate}>{date}</div>
    <div className={`${styles.rowStatus} ${styles[status.toLowerCase().replace(/_/g, '') || 'enattente']}`}>
      {status.replace(/_/g, ' ')}
    </div>
    <div className={styles.rowActions}>
      <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic', marginRight: '0.5rem' }}>
        Lecture seule
      </span>
      <button className={styles.rowBtn} title="Voir le dossier"><ArrowRight size={18} /></button>
    </div>
  </div>
);

export default InscriptionsPage;
