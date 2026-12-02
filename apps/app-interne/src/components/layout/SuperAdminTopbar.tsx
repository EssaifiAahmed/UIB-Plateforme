import React from 'react';
import { HelpCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './Topbar.module.css';

const SuperAdminTopbar: React.FC = () => {
  const { user } = useAuth();
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'SA';
  const displayName = [user?.prenom, user?.nom].filter(Boolean).join(' ') || 'Super Admin';

  return (
    <header className={styles.topbar}>
      <div className={styles.contextBlock}>
        <span className={styles.contextLabel}>Université Internationale Bleue</span>
        <span className={styles.contextTitle}>Espace Super Admin</span>
      </div>
      <div className={styles.actions}>
        <a className={styles.helpBtn} href="/docs/guide-utilisation-plateforme.pdf" target="_blank" rel="noreferrer">
          <HelpCircle size={18} />
          <span>Besoin d'aide</span>
        </a>
        <div className={styles.userProfile} title={displayName}>
          <div className={styles.avatar} aria-label={displayName}>{initials}</div>
        </div>
      </div>
    </header>
  );
};

export default SuperAdminTopbar;
