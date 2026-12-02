import React from 'react';
import { Outlet } from 'react-router-dom';
import TeacherSidebar from './TeacherSidebar';
import TeacherTopbar from './TeacherTopbar';
import styles from './TeacherLayout.module.css';

const TeacherLayout: React.FC = () => {
  return (
    <div className={styles.layout}>
      <TeacherSidebar />
      <div className={styles.contentArea}>
        <TeacherTopbar />
        <main className={styles.main}>
          <div className={styles.container}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default TeacherLayout;
