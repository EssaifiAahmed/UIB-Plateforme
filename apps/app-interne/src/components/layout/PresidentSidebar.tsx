import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, Building2, FolderArchive, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const PresidentSidebar: React.FC = () => {
  const { logout } = useAuth();
  const navItems = [
    { icon: BarChart3, label: 'Vue Université', path: '/president/dashboard' },
    { icon: Building2, label: 'KPI Mohammedia', path: '/president/campus/mohammedia' },
    { icon: Building2, label: 'KPI Essaouira', path: '/president/campus/essaouira' },
    { icon: Building2, label: 'KPI Sidi Bennour', path: '/president/campus/sidi-bennour' },
  { icon: FolderArchive, label: 'Dossiers Etudiants', path: '/president/dossiers' },
  ];

  return (
    <nav className={styles.sidebar}>
      <div className={styles.brand}>
        <img src="/uib.png" alt="UIB Logo" style={{ maxWidth: '189px', height: 'auto', marginBottom: '8px' }} />
      </div>
      <div className={styles.navLinks}>
        {navItems.map((item) => (
          <NavLink key={item.path} to={item.path} className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
      <div className={styles.bottomNav}>
        <button className={styles.logoutBtn} onClick={logout}>
          <LogOut size={20} />
          <span>Déconnexion</span>
        </button>
      </div>
    </nav>
  );
};

export default PresidentSidebar;
