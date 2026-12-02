import React from 'react';
import { Outlet } from 'react-router-dom';
import SuperAdminSidebar from './SuperAdminSidebar';
import SuperAdminTopbar from './SuperAdminTopbar';
import styles from './StudentLayout.module.css';

const SuperAdminLayout: React.FC = () => (
  <div className={styles.layout}>
    <SuperAdminSidebar />
    <div className={styles.contentArea}>
      <SuperAdminTopbar />
      <main className={styles.main}>
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>
    </div>
  </div>
);

export default SuperAdminLayout;
