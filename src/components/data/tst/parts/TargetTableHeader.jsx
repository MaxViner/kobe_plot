import { Crosshair, RotateCcw } from 'lucide-react';
import { Button } from '../../../ui/button/Button.jsx';
import styles from '../TargetShotsTable.module.scss';

export function TargetTableHeader({
  targetId,
  shotCount,
  includedCount = shotCount,
  excludedCount = 0,
  onRestoreAll,
}) {
  return (
    <header className={styles.tableHeader}>
      <h3 className={styles.tableTitle}>
        <Crosshair size={24} />
        Выстрелы мишени {targetId}
      </h3>

      <div className={styles.tableHeaderMeta}>
        <span className={styles.tableMeta}>
          Учтено {includedCount} из {shotCount}
          {excludedCount > 0
            ? ` · ${excludedCount} исключено`
            : ''}
        </span>

        {excludedCount > 0 && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onRestoreAll}
            title="Вернуть все точки мишени в расчёт"
          >
            <RotateCcw size={13} />
            Вернуть все
          </Button>
        )}
      </div>
    </header>
  );
}
