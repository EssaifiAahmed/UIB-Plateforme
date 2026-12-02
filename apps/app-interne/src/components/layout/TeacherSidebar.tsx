import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  FileEdit,
  LayoutDashboard,
  LogOut,
  User,
  UserMinus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const navItems = [
  { icon: User, label: 'Profil', path: '/teacher/profile' },
  { icon: LayoutDashboard, label: 'Dashboard', path: '/teacher/dashboard' },
  { icon: Users, label: 'Mes etudiants', path: '/teacher/students' },
  { icon: UserMinus, label: 'Presences & Absences', path: '/teacher/absences' },
  { icon: BookOpen, label: 'Cahier de Texte', path: '/teacher/logbook' },
  { icon: FileEdit, label: 'Notes', path: '/teacher/grades' },
];

const TeacherSidebar: React.FC = () => {
  const { logout } = useAuth();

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
            className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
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

export default TeacherSidebar;
