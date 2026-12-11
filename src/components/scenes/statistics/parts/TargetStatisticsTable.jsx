import { Fragment } from 'react';
import { Layers } from 'lucide-react';
import { clusterColor } from '../../../../math/clustering/constants.js';
import styles from '../StatisticsScene.module.scss';

const formatMeters = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }

  return `${value.toFixed(3)} м`;
};

const handleRowKeyDown = (event, onActivate) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onActivate();
  }
};

export function TargetStatisticsTable({
  statistics,
  selectedTargetId,
  onSelectTarget,
}) {
  if (!statistics || statistics.length === 0) {
    return (
      <section className={styles.tableSection}>
        <h2 className={styles.tableTitle}>
          <Layers size={16} />
          Статистика по кластерам
        </h2>

        <p className={styles.emptyState}>
          Нет данных для отображения
        </p>
      </section>
    );
  }

  return (
    <section className={styles.tableSection}>
      <h2 className={styles.tableTitle}>
        <Layers size={16} />
        Статистика по мишеням и кластерам
      </h2>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption className={styles.tableCaption}>
            Для каждой мишени: общие показатели, затем центры и СКО её
            кластеров. Лимит — не более 24 точек в кластере; шум DBSCAN
            показан отдельной строкой. Нажмите на строку мишени, чтобы
            выбрать её.
          </caption>

          <thead>
            <tr>
              <th scope="col">Мишень / кластер</th>
              <th scope="col">Точек</th>
              <th scope="col">Центр X</th>
              <th scope="col">Центр Z</th>
              <th scope="col">СКО X</th>
              <th scope="col">СКО Z</th>
              <th scope="col">CEP50</th>
            </tr>
          </thead>

          <tbody>
            {statistics.map((row) => {
              const isSelected =
                row.targetId === selectedTargetId;

              const selectRow = () =>
                onSelectTarget?.(row.targetId);

              return (
                <Fragment key={row.targetId}>
                  <tr
                    className={[
                      styles.tableRow,
                      styles.targetRow,
                      isSelected
                        ? styles.tableRowSelected
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    tabIndex={0}
                    onClick={selectRow}
                    onKeyDown={(event) =>
                      handleRowKeyDown(
                        event,
                        selectRow,
                      )
                    }
                  >
                    <th
                      scope="row"
                      className={styles.targetCell}
                    >
                      Мишень {row.targetId}
                    </th>

                    <td className={styles.targetTotalCell}>
                      {row.shotCount} /{' '}
                      {row.totalShotCount ??
                        row.shotCount}
                    </td>

                    <td>{formatMeters(row.meanX)}</td>
                    <td>{formatMeters(row.meanZ)}</td>

                    <td>{formatMeters(row.stdDevX)}</td>
                    <td>{formatMeters(row.stdDevZ)}</td>

                    <td className={styles.emptyCell}>—</td>
                  </tr>

                  {row.clusters.length === 0 ? (
                    <tr className={styles.clusterRow}>
                      <th
                        scope="row"
                        className={styles.clusterCell}
                      >
                        <span
                          className={styles.clusterDot}
                          style={{
                            background: 'transparent',
                            border: '1px dashed currentColor',
                          }}
                        />
                        Кластеры не рассчитаны
                      </th>

                      <td colSpan={6} className={styles.emptyCell}>
                        —
                      </td>
                    </tr>
                  ) : (
                    row.clusters.map((cluster) => (
                      <tr
                        key={`${row.targetId}-${cluster.clusterId}-${cluster.clusterIndex}`}
                        className={styles.clusterRow}
                        tabIndex={0}
                        onClick={selectRow}
                        onKeyDown={(event) =>
                          handleRowKeyDown(
                            event,
                            selectRow,
                          )
                        }
                      >
                        <th
                          scope="row"
                          className={styles.clusterCell}
                        >
                          <span
                            className={styles.clusterDot}
                            style={{
                              background: clusterColor(
                                cluster.displayIndex,
                              ),
                            }}
                          />

                          Кластер{' '}
                          {cluster.displayIndex + 1}
                        </th>

                        <td>{cluster.memberCount}</td>

                        <td>{formatMeters(cluster.centroidX)}</td>
                        <td>{formatMeters(cluster.centroidZ)}</td>

                        <td>{formatMeters(cluster.stdX)}</td>
                        <td>{formatMeters(cluster.stdZ)}</td>

                        <td>{formatMeters(cluster.cep50)}</td>
                      </tr>
                    ))
                  )}

                  {row.noiseCount > 0 && (
                    <tr className={styles.clusterRow}>
                      <th
                        scope="row"
                        className={styles.clusterCell}
                      >
                        <span
                          className={styles.clusterDot}
                          style={{
                            background: '#64748b',
                          }}
                        />

                        Вне кластеров (шум)
                      </th>

                      <td>{row.noiseCount}</td>

                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                    </tr>
                  )}

                  {row.excludedCount > 0 && (
                    <tr className={styles.clusterRow}>
                      <th
                        scope="row"
                        className={styles.clusterCell}
                      >
                        <span
                          className={styles.clusterDot}
                          style={{
                            background:
                              'transparent',
                            border:
                              '1px dashed #fbbf24',
                          }}
                        />

                        Исключено из расчёта
                      </th>

                      <td>{row.excludedCount}</td>

                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                      <td>—</td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
