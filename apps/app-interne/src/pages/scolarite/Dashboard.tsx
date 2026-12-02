/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import {
  Users,
  FileCheck,
  FileText,
  TrendingUp,
  Clock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Calendar
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import styles from './Dashboard.module.css';

const ScolariteDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    pendingDocuments: 0,
    processedDocuments: 0,
    publishedSchedules: 0,
  });
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);

  const agentSchoolId = user?.ecole?.id || user?.ecole?.id_ecole || user?.ecole_id;
  const agentCampusId = user?.ecole?.campus?.id_campus || user?.campus_id;

  useEffect(() => {
    if (agentSchoolId && agentCampusId) {
      fetchDashboardData();
    } else {
      setLoading(false);
    }
  }, [agentSchoolId, agentCampusId]);

  const fetchDashboardData = async () => {
    if (!agentSchoolId || !agentCampusId) return;
    try {
      setLoading(true);
      const params = { ecoleId: agentSchoolId, campusId: agentCampusId };
      const [studentsData, docsData, planningData] = await Promise.all([
        api.getEtudiants(params),
        api.getDocumentRequests(params),
        api.getSchedulePublications(params),
      ]);

      const studentsList = Array.isArray(studentsData) ? studentsData : (studentsData.data || []);
      const docsList = Array.isArray(docsData) ? docsData : (docsData.data || []);
      const planningList = Array.isArray(planningData) ? planningData : (planningData.data || []);

      const pendingDocs = docsList.filter((d: any) => d.statut === 'EN_ATTENTE');

      setStats({
        totalStudents: studentsList.length,
        pendingDocuments: pendingDocs.length,
        processedDocuments: docsList.filter((d: any) => d.statut && d.statut !== 'EN_ATTENTE').length,
        publishedSchedules: planningList.length,
      });

      setPendingRequests(pendingDocs);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <Loader2 className={styles.spinner} />
        <p>Chargement du tableau de bord scolarité...</p>
      </div>
    );
  }

  if (!agentSchoolId || !agentCampusId) {
    return (
      <div className={styles.loadingContainer}>
        <AlertCircle size={32} color="#f59e0b" />
        <p>Compte scolarité non associé à une école et un campus.</p>
        <p style={{ fontSize: '0.875rem' }}>Corrigez l'affectation depuis Super Admin puis reconnectez-vous.</p>
      </div>
    );
  }

  const userInitials = user?.prenom && user?.nom
    ? `${user.prenom[0]}${user.nom[0]}`.toUpperCase()
    : 'SC';
  const ecoleNom = user?.ecole?.nom || "Service scolarité";
  const campusNom = user?.ecole?.campus?.nom || (agentCampusId ? `Campus #${agentCampusId}` : '');

  return (
    <div className={styles.container}>
      {/* SECTION TOP: PROFIL AGENT */}
      <div className={styles.agentHeader}>
        <div className={styles.agentInfo}>
          <div className={styles.agentAvatar}>{userInitials}</div>
          <div>
            <h1 className={styles.agentName}>{user?.prenom} {user?.nom}</h1>
            <p className={styles.agentRole}>{user?.roles?.[0]?.replace('_', ' ') || 'Service Scolarité'} • {ecoleNom}{campusNom ? ` • ${campusNom}` : ''}</p>
            <span className={styles.agentStatus}>En ligne • {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
        <div className={styles.agentActions}>
          <button
            className={styles.secondaryBtn}
            onClick={() => navigate('/scolarite/students')}
          >
            <Users size={18} /> Gérer Étudiants
          </button>
          <button
            className={styles.primaryBtn}
            onClick={() => navigate('/scolarite/planning')}
          >
            <Calendar size={18} /> Gérer Plannings
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatCard
          title="Total Étudiants"
          value={String(stats.totalStudents)}
          change="Inscrits à l'école"
          icon={<Users size={20} />}
          color="blue"
        />
        <StatCard
          title="Demandes traitées"
          value={String(stats.processedDocuments)}
          change="Documents finalisés"
          icon={<FileCheck size={20} />}
          color="indigo"
        />
        <StatCard
          title="Demandes Doc"
          value={String(stats.pendingDocuments)}
          change="En attente de traitement"
          icon={<FileText size={20} />}
          color="orange"
        />
        <StatCard
          title="Emplois diffusés"
          value={String(stats.publishedSchedules)}
          change="Publications centralisées"
          icon={<Calendar size={20} />}
          color="green"
        />
      </div>

      <div className={styles.mainContent}>
        <section className={styles.requestsSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              <Clock size={20} />
              Demandes de Documents en Attente
            </h2>
            <button className={styles.viewAll} onClick={() => navigate('/scolarite/documents')}>Voir tout</button>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Étudiant</th>
                  <th>Type de Document</th>
                  <th>Date Demande</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.length > 0 ? (
                  pendingRequests.slice(0, 5).map((req) => (
                    <DocumentRow
                      key={req.id_demande}
                      name={`${req.etudiant?.personne?.prenom || ''} ${req.etudiant?.personne?.nom || ''}`}
                      id=""
                      type={req.type_document}
                      date={new Date(req.date_demande).toLocaleDateString('fr-FR')}
                    />
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                      Aucune demande de document en attente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className={styles.sidebarActions}>
          <div className={styles.actionCard}>
            <h3 className={styles.cardTitle}>Actions Rapides</h3>
            <div className={styles.actionList}>
              <button className={styles.actionItem} onClick={() => navigate('/scolarite/students')}>
                <CheckCircle2 size={18} />
                Consulter les étudiants
              </button>
              <button className={styles.actionItem} onClick={() => navigate('/scolarite/planning')}>
                <TrendingUp size={18} />
                Diffuser Emploi du Temps
              </button>
              <button className={styles.actionItem} onClick={() => navigate('/scolarite/notifications')}>
                <AlertCircle size={18} />
                Diffuser une alerte
              </button>
            </div>
          </div>

          <div className={styles.calendarWidget}>
            <h3 className={styles.cardTitle}>Dernière activité</h3>
            <div className={styles.eventList}>
              <p style={{ textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>
                {stats.publishedSchedules > 0
                  ? `${stats.publishedSchedules} emploi(s) du temps diffusé(s).`
                  : 'Aucune diffusion enregistrée.'}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string, value: string, change: string, icon: React.ReactNode, color: string }> = ({ title, value, change, icon, color }) => (
  <div className={`${styles.statCard} ${styles[color]}`}>
    <div className={styles.statHeader}>
      <span className={styles.statLabel}>{title}</span>
      <div className={styles.statIcon}>{icon}</div>
    </div>
    <h4 className={styles.statValue}>{value}</h4>
    <p className={styles.statChange}>{change}</p>
  </div>
);

const DocumentRow: React.FC<{
  name: string,
  id: string,
  type: string,
  date: string,
}> = ({ name, id, type, date }) => (
  <tr>
    <td>
      <div className={styles.studentInfo}>
        <div className={styles.avatar}>{name.trim().charAt(0) || 'E'}</div>
        <div>
          <p className={styles.studentName}>{name}</p>
          {id ? <p className={styles.studentId}>{id}</p> : null}
        </div>
      </div>
    </td>
    <td>
      <span className={styles.docType}>{type}</span>
    </td>
    <td className={styles.date}>{date}</td>
  </tr>
);

export default ScolariteDashboard;
