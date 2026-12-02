import React from 'react';
import { Outlet } from 'react-router-dom';
import ScolariteSidebar from './ScolariteSidebar';
import ScolariteTopbar from './ScolariteTopbar';
import styles from './ScolariteLayout.module.css';

const ScolariteLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <ScolariteSidebar />
      <div className={styles.contentArea}>
        <ScolariteTopbar />
        <main className={styles.main}>
          <div className={styles.container}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default ScolariteLayout;
