import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  User, 
  Calendar, 
  GraduationCap, 
  UserCheck, 
  CreditCard, 
  ReceiptText,
  FileText, 
  Settings, 
  LogOut 
} from 'lucide-react';
import styles from './Sidebar.module.css';

import { useNavigate } from 'react-router-dom';

const Sidebar: React.FC = () => {
  const { logout } = useAuth();
  const navItems = [
    { icon: User, label: 'Profil', path: '/student/profile' },
    { icon: Calendar, label: 'Emploi du temps', path: '/student/schedule' },
    { icon: GraduationCap, label: 'Notes et resultats', path: '/student/grades' },
    { icon: UserCheck, label: 'Assiduite', path: '/student/attendance' },
    { icon: CreditCard, label: 'Paiements', path: '/student/payments' },
    { icon: ReceiptText, label: 'Paiement service', path: '/student/service-payments' },
    { icon: FileText, label: 'Demandes de documents', path: '/student/documents' },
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
        <NavLink to="/student/settings" className={styles.navItem}>
          <Settings size={20} />
          <span>Parametres</span>
        </NavLink>
        <button className={styles.logoutBtn} onClick={logout}>
          <LogOut size={20} />
          <span>Deconnexion</span>
        </button>
      </div>
    </nav>
  );
};

export default Sidebar;
