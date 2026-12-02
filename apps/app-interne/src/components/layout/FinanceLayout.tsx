import React from 'react';
import { Outlet } from 'react-router-dom';
import FinanceSidebar from './FinanceSidebar';
import FinanceTopbar from './FinanceTopbar';
import styles from './StudentLayout.module.css';

const FinanceLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <FinanceSidebar />
      <div className={styles.contentArea}>
        <FinanceTopbar />
        <main className={styles.main}>
          <div className={`${styles.container} ${styles.financeContainer}`}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default FinanceLayout;
