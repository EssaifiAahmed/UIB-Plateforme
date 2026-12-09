import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  FileCog,
  LogOut,
  GraduationCap,
  UserX,
  ClipboardList,
  Landmark,
  FolderArchive,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const ScolariteSidebar: React.FC = () => {
  const { logout } = useAuth();

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/scolarite/dashboard' },
    { icon: Users, label: 'Gestion Etudiants', path: '/scolarite/students' },
    { icon: UserX, label: 'Gestion des Absences', path: '/scolarite/absences' },
    { icon: Calendar, label: 'Gestion Emploi de Temps', path: '/scolarite/planning' },
    { icon: FileText, label: 'Demandes Documents', path: '/scolarite/documents' },
    { icon: FileCog, label: 'Modeles Documents', path: '/scolarite/document-types' },
    { icon: GraduationCap, label: 'Passerelles', path: '/scolarite/prepa-transition' },
    { icon: ClipboardList, label: 'Inscriptions Annuelles', path: '/scolarite/inscriptions' },
  { icon: FolderArchive, label: 'Dossiers Etudiants', path: '/scolarite/dossiers' },
    { icon: Landmark, label: 'Declaration Ministere', path: '/scolarite/ministere' },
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

export default ScolariteSidebar;
