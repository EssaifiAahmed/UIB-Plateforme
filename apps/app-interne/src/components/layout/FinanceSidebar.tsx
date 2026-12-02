import React from 'react';
import { NavLink } from 'react-router-dom';
import { Banknote, Bus, FileText, LayoutDashboard, LogOut, Receipt, UsersRound, WalletCards } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Sidebar.module.css';

const FinanceSidebar: React.FC = () => {
  const { logout } = useAuth();

  const navItems = [
    { icon: LayoutDashboard, label: 'Tableau de bord', path: '/finance/dashboard' },
    { icon: WalletCards, label: 'Paiements & Reçus', path: '/finance/payments' },
    { icon: UsersRound, label: 'Situation Etudiants', path: '/finance/student-balances' },
    { icon: Receipt, label: 'Factures', path: '/finance/invoices' },
    { icon: Banknote, label: 'Bourses attribuées', path: '/finance/scholarships' },
    { icon: Bus, label: 'Services Étudiants', path: '/finance/student-services' },
    { icon: FileText, label: 'Rapports Financiers', path: '/finance/reports' },
  ];

  return (
    <nav className={`${styles.sidebar} ${styles.financeSidebar}`}>
      <div className={styles.brand}>
        <img src="/uib.png" alt="UIB Logo" className={styles.financeLogo} />
      </div>

      <div className={styles.navLinks}>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `${styles.navItem} ${styles.financeNavItem} ${isActive ? `${styles.active} ${styles.financeActive}` : ''}`}
          >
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

export default FinanceSidebar;
