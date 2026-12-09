import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  FolderOpen,
  Users,
  GraduationCap,
  BookOpen,
  BookMarked,
  BookOpenCheck,
  Gauge,
  Scale,
  CalendarCheck,
  ShieldAlert,
  LogOut,
  Landmark,
} from 'lucide-react';
import styles from './Sidebar.module.css';

const DpSidebar: React.FC = () => {
  const { logout } = useAuth();
  const navItems = [
    { icon: LayoutDashboard, label: 'Tableau de bord', path: '/dp/dashboard' },
    { icon: FolderOpen, label: 'Admissions & Dossiers', path: '/dp/admissions' },
    { icon: Users, label: 'Gestion des Etudiants', path: '/dp/etudiants' },
    { icon: GraduationCap, label: 'Corps Professoral', path: '/dp/professeurs' },
    { icon: BookOpen, label: 'Filieres & Modules', path: '/dp/formations' },
    { icon: Gauge, label: 'Capacites Filieres', path: '/dp/capacites' },
    { icon: BookMarked, label: 'Cahiers de textes', path: '/dp/cahiers-textes' },
    { icon: BookOpenCheck, label: 'Notes & Ponderation', path: '/dp/notes' },
    { icon: ShieldAlert, label: "Seuils d'absences", path: '/dp/seuils-absences' },
    { icon: Scale, label: 'Deliberations', path: '/dp/deliberations' },
    { icon: CalendarCheck, label: 'Cloture Academique', path: '/dp/cloture-academique' },
    { icon: Landmark, label: 'Declaration Ministere', path: '/dp/ministere' },
  ];

  return (
    <nav className={styles.sidebar}>
      <div className={styles.brand}>
        <img src="/uib.png" alt="UIB Logo" style={{ maxWidth: '189px', height: 'auto', marginBottom: '8px' }} />
      </div>

      <div className={styles.navLinks}>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ''}`
            }
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>

      <div className={styles.bottomNav}>
        <button className={styles.logoutBtn} onClick={logout}>
          <LogOut size={20} />
          <span>Deconnexion</span>
        </button>
      </div>
    </nav>
  );
};

export default DpSidebar;
