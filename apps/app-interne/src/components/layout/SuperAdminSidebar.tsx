import React from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarDays, GraduationCap, LayoutDashboard, LogOut, Shield, UserPen, UsersRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const SuperAdminSidebar: React.FC = () => {
  const { logout } = useAuth();
  const navItems = [
    { icon: LayoutDashboard, label: 'Vue generale', path: '/super-admin/dashboard' },
    { icon: UsersRound, label: 'Comptes', path: '/super-admin/accounts' },
    { icon: GraduationCap, label: 'Professeurs & ecoles', path: '/super-admin/professors' },
    { icon: CalendarDays, label: 'Annees universitaires', path: '/super-admin/academic-years' },
    { icon: UserPen, label: 'Profil étudiant', path: '/super-admin/student-profile' },
    { icon: Shield, label: 'Acces & roles', path: '/super-admin/accounts' },
  ];

  return (
    <nav className={styles.sidebar}>
      <div className={styles.brand}>
        <img src="/uib.png" alt="UIB Logo" style={{ maxWidth: '189px', height: 'auto', marginBottom: '8px' }} />
      </div>
      <div className={styles.navLinks}>
        {navItems.map((item) => (
          <NavLink key={item.path + item.label} to={item.path} className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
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

export default SuperAdminSidebar;
