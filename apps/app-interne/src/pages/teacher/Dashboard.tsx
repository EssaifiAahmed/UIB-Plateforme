import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileClock, Clock, Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import { detectAcademicYear } from '../../lib/academicYear';
import { useAuth } from '../../context/AuthContext';
import styles from './Dashboard.module.css';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [professor, setProfessor] = useState<any | null>(null);
  const [academicYear, setAcademicYear] = useState<any | null>(null);
  const [affectations, setAffectations] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [profData, yearsResponse] = await Promise.all([
          api.getCurrentProfessor(),
          api.getAnneesUniversitaires().catch(() => ({ data: [] })),
        ]);
        const years = Array.isArray(yearsResponse) ? yearsResponse : (yearsResponse.data || []);
        const yearId = detectAcademicYear(years);
        const selectedYear = years.find((year: any) => year.id_annee === yearId) || years[0] || null;
        const profId = profData?.id_prof || user?.prof_id;

        setProfessor(profData);
        setAcademicYear(selectedYear);

        if (profId && selectedYear?.id_annee) {
          const data = await api.getAffectationsByProfAndAnnee(profId, selectedYear.id_annee);
          setAffectations(Array.isArray(data) ? data : (data.data || []));
        } else {
          setAffectations([]);
        }
      } catch (error) {
        console.error('Failed to fetch professor dashboard:', error);
        setAffectations([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user?.prof_id]);

  const uniqueClasses = useMemo(() => {
    const keys = new Set<string>();
    affectations.forEach((affectation) => {
      const sectionId = affectation.section_id || affectation.section?.id_section || 'section';
      const groupeId = affectation.groupe_id || affectation.groupe?.id_groupe || 'all';
      const filiereId = affectation.seances?.[0]?.edt?.filiere_id || affectation.element?.module_id || 'filiere';
      keys.add(`${filiereId}-${sectionId}-${groupeId}`);
    });
    return keys.size;
  }, [affectations]);

  const weeklyHours = affectations.reduce((sum, item) => sum + Number(item.volume_horaire || 0), 0);
  const professorName = professor?.personne
    ? `${professor.personne.prenom || ''} ${professor.personne.nom || ''}`.trim()
    : `${user?.prenom || ''} ${user?.nom || ''}`.trim() || 'Professeur';

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement de votre espace professeur...</p>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <h1 className={styles.welcomeTitle}>Bonjour, {professorName}</h1>
        <p className={styles.welcomeSubtitle}>
          Apercu de vos affectations et seances pour l'annee universitaire {academicYear?.libelle || 'active'}.
        </p>
      </header>

      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <div className={`${styles.iconWrapper} ${styles.iconBlue}`}>
            <Users size={24} />
          </div>
          <div className={styles.metricInfo}>
            <span className={styles.metricValue}>{uniqueClasses}</span>
            <span className={styles.metricLabel}>Classes assignees</span>
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={`${styles.iconWrapper} ${styles.iconRed}`}>
            <FileClock size={24} />
          </div>
          <div className={styles.metricInfo}>
            <span className={styles.metricValue}>{affectations.length}</span>
            <span className={styles.metricLabel}>Elements affectes</span>
          </div>
        </div>

        <div className={styles.metricCard}>
          <div className={`${styles.iconWrapper} ${styles.iconPurple}`}>
            <Clock size={24} />
          </div>
          <div className={styles.metricInfo}>
            <span className={styles.metricValue}>{weeklyHours}h</span>
            <span className={styles.metricLabel}>Charge horaire affectee</span>
          </div>
        </div>
      </div>

      <div className={styles.actionGrid}>
        <Link to="/teacher/absences" className={styles.actionCard}>
          <strong>Faire l'appel</strong>
          <span>Presences, absences et historique.</span>
        </Link>
        <Link to="/teacher/logbook" className={styles.actionCard}>
          <strong>Cahier de textes</strong>
          <span>Activites, objectifs et historique.</span>
        </Link>
        <Link to="/teacher/grades" className={styles.actionCard}>
          <strong>Notes</strong>
          <span>Notes ponderees, rattrapage et decision.</span>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
