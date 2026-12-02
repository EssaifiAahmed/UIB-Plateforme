import React, { useEffect, useState } from 'react';
import { Calendar, Download, FileImage, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import styles from './Schedule.module.css';

const Schedule: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [publication, setPublication] = useState<any | null>(null);

  useEffect(() => {
    const loadSchedule = async () => {
      try {
        const data = await api.getMySchedulePublication();
        setPublication(data?.data || null);
      } catch (error) {
        console.error('Failed to load schedule publication:', error);
      } finally {
        setLoading(false);
      }
    };
    loadSchedule();
  }, []);

  return (
    <div className={styles.schedulePage}>
      <header className={styles.header}>
        <h1 className={styles.pageTitle}>Emploi du Temps</h1>
        <p className={styles.pageSubtitle}>Consultez ou téléchargez votre emploi du temps hebdomadaire.</p>
      </header>

      <div className={styles.scheduleCard}>
        <div className={styles.cardHeader}>
          <div className={styles.headerInfo}>
            <Calendar className={styles.primaryIcon} size={24} />
            <div>
              <h2 className={styles.cardTitle}>{publication ? `Emploi du Temps - ${publication.semestre}` : 'Emploi du Temps'}</h2>
              <p className={styles.publishDate}>
                {publication?.date_publication ? `Publié le ${new Date(publication.date_publication).toLocaleDateString('fr-FR')}` : 'Aucune publication disponible'}
              </p>
            </div>
          </div>
          {publication?.file_url && <a className={styles.downloadBtn} href={publication.file_url} target="_blank" rel="noreferrer">
            <Download size={18} /> Télécharger (PDF)
          </a>}
        </div>

        <div className={styles.previewContainer}>
          {loading ? (
            <div className={styles.previewPlaceholder}>
              <Loader2 size={42} className={styles.placeholderIcon} />
              <p className={styles.placeholderText}>Chargement de l'emploi du temps...</p>
            </div>
          ) : publication?.file_url ? (
            <iframe title="Aperçu emploi du temps" src={publication.file_url} style={{ width: '100%', minHeight: 620, border: 0 }} />
          ) : (
            <div className={styles.previewPlaceholder}>
              <FileImage size={48} className={styles.placeholderIcon} />
              <p className={styles.placeholderText}>Aucun emploi du temps publié pour votre classe.</p>
              <p className={styles.placeholderSubtext}>La scolarité publiera le fichier officiel depuis son espace.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Schedule;
