import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BarChart2, 
  BookOpen, 
  Users, 
  ShieldCheck, 
  FileText, 
  Scale,
  Settings,
  Bell,
  LogOut
} from 'lucide-react';
import styles from './DirecteurSidebar.module.css';

const DirecteurSidebar: React.FC = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/');
  };

  return (
    <nav className={styles.sidebar}>
      <div className={styles.profileSection}>
        <div className={styles.avatar}>HB</div>
        <h1 className={styles.brandTitle}>Prof. Hassan Berrada</h1>
        <p className={styles.brandSubtitle}>Directeur pédagogique</p>
      </div>

      <div className={styles.navLinks}>
        <div className={styles.navSection}>Pilotage</div>
        <NavLink to="/directeur/dashboard" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <LayoutDashboard size={18} /> <span>Tableau de bord</span>
        </NavLink>
        <NavLink to="/directeur/kpis" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <BarChart2 size={18} /> <span>Indicateurs clés</span>
        </NavLink>
        <NavLink to="/directeur/filieres" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <BookOpen size={18} /> <span>Filières & maquettes</span>
          <span className={styles.badge}>3</span>
        </NavLink>

        <div className={styles.navSection}>Administration</div>
        <NavLink to="/directeur/departements" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <Users size={18} /> <span>Départements</span>
        </NavLink>
        <NavLink to="/directeur/accreditations" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <ShieldCheck size={18} /> <span>Accréditations</span>
          <span className={styles.badge}>1</span>
        </NavLink>
        <NavLink to="/directeur/rapports" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <FileText size={18} /> <span>Rapports annuels</span>
        </NavLink>
        <NavLink to="/directeur/conseil" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <Scale size={18} /> <span>Conseil pédagogique</span>
        </NavLink>

        <div className={styles.navSection}>Système</div>
        <NavLink to="/directeur/settings" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <Settings size={18} /> <span>Paramètres</span>
        </NavLink>
        <NavLink to="/directeur/notifications" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
          <Bell size={18} /> <span>Notifications</span>
          <span className={styles.badge}>5</span>
        </NavLink>
      </div>

      <div className={styles.bottomNav}>
        <button className={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={18} />
          <span>Déconnexion</span>
        </button>
      </div>
    </nav>
  );
};

export default DirecteurSidebar;
