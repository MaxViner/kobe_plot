import styles from '@/styles/app.module.scss';

export function DatasetGate({
  status,
  error,
  dataset,
  emptyMessage = 'Загрузите CSV-датасет.',
  children,
}) {
  if (status === 'idle' || status === 'loading') {
    return (
      <div className={styles.empty}>
        Загрузка датасета…
      </div>
    );
  }

  if (error && !dataset) {
    return <div className={styles.empty}>{error}</div>;
  }

  if (!dataset) {
    return (
      <div className={styles.empty}>{emptyMessage}</div>
    );
  }

  return children;
}
