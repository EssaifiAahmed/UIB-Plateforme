import React from 'react';
import { HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth, Role } from '../../context/AuthContext';
import styles from './Topbar.module.css';

const Topbar: React.FC = () => {
  const { user } = useAuth();
  const initials = `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase() || 'UI';
  const displayName = [user?.prenom, user?.nom].filter(Boolean).join(' ') || 'Utilisateur';
  const avatarUrl = (user as any)?.avatar_url || (user as any)?.photo_url || (user as any)?.photo;
  const helpDocumentUrl = '/docs/guide-utilisation-plateforme.pdf';

  let espaceTitle = 'Espace Étudiant';
  if (user?.roles?.includes(Role.DIRECTEUR_PEDAGOGIQUE)) {
    espaceTitle = 'Espace Directeur Pédagogique';
  }

  return (
    <header className={styles.topbar}>
      <div className={styles.contextBlock}>
        <span className={styles.contextLabel}>Université Internationale Bleue</span>
        <span className={styles.contextTitle}>{espaceTitle}</span>
      </div>
      <div className={styles.actions}>
        <a
          className={styles.helpBtn}
          href={helpDocumentUrl}
          target="_blank"
          rel="noreferrer"
        >
          <HelpCircle size={18} />
          <span>Besoin d'aide</span>
        </a>

        <Link className={styles.userProfile} title={`${displayName} - paramètres du compte`} to="/dp/settings">
          {avatarUrl ? (
            <img src={avatarUrl} alt={displayName} className={styles.avatarImage} />
          ) : (
            <div className={styles.avatar} aria-label={displayName}>
              {initials}
            </div>
          )}
        </Link>
      </div>
    </header>
  );
};

export default Topbar;
