import React from 'react';
import { Outlet } from 'react-router-dom';
import DpSidebar from './DpSidebar';
import Topbar from './Topbar';
import styles from './StudentLayout.module.css';

const DpLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <DpSidebar />
      <div className={styles.contentArea}>
        <Topbar />
        <main className={styles.main}>
          <div className={styles.container}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DpLayout;
