import React from 'react';
import { Outlet } from 'react-router-dom';
import PresidentSidebar from './PresidentSidebar';
import PresidentTopbar from './PresidentTopbar';
import styles from './StudentLayout.module.css';

const PresidentLayout: React.FC = () => (
  <div className={styles.layout}>
    <PresidentSidebar />
    <div className={styles.contentArea}>
      <PresidentTopbar />
      <main className={styles.main}>
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>
    </div>
  </div>
);

export default PresidentLayout;
