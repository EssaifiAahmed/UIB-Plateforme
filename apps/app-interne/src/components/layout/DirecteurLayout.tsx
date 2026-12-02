import React from 'react';
import { Outlet } from 'react-router-dom';
import DirecteurSidebar from './DirecteurSidebar';
import DirecteurTopbar from './DirecteurTopbar';
import styles from './DirecteurLayout.module.css';

const DirecteurLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <DirecteurSidebar />
      <div className={styles.contentArea}>
        <DirecteurTopbar />
        <main className={styles.main}>
          <div className={styles.container}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DirecteurLayout;
