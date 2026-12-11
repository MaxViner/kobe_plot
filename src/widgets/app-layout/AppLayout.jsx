import styles from '@/styles/app.module.scss';

export function AppLayout({ sidebar, children }) {
  return (
    <main className={styles.main}>
      {sidebar}
      <div className={styles.workspace}>{children}</div>
    </main>
  );
}
