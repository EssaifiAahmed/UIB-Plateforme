import React from 'react';
import { Search } from 'lucide-react';
import styles from './DirecteurTopbar.module.css';

const DirecteurTopbar: React.FC = () => {
  return (
    <header className={styles.topbar}>
      <div className={styles.logoBox}>
        <div className={styles.logoIcon}></div>
      </div>
      <div className={styles.brandInfo}>
        <div className={styles.logoName}>Université Internationale Bleue</div>
        <div className={styles.logoSub}>Espace Directeur Pédagogique</div>
      </div>

      <div className={styles.topRight}>
        <div className={styles.searchWrapper}>
          <Search size={14} className={styles.searchIcon} />
          <input type="text" placeholder="Rechercher..." className={styles.searchInput} />
        </div>
        <div className={styles.avatar}>HB</div>
      </div>
    </header>
  );
};

export default DirecteurTopbar;
