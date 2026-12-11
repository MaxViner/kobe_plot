import { Gauge, Layers } from 'lucide-react';
import { MetricRow } from '../../../ui/metricrow/MetricRow.jsx';
import { clusterColor } from '../../../../math/clustering/constants.js';
import styles from '../TargetDetailView.module.scss';

const formatMeters = (value) => {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value)
  ) {
    return '—';
  }

  return `${value.toFixed(3)} м`;
};

export function TargetMetricsPanel({
  metrics,
  clusters,
  clusterResult,
}) {
  const safeClusters = (
    Array.isArray(clusters) ? clusters : []
  ).filter(
    (cluster) => Number(cluster?.memberCount) > 0,
  );

  return (
    <aside
      className={styles.metricsPanel}
    >
      <div
        className={styles.metricsCard}
      >
        <h3
          className={styles.metricsTitle}
        >
          <Gauge
            size={28}
            color="blue"
          />

          Общая статистика по мишени
        </h3>

        {metrics && (
          <dl>
            <MetricRow
              label="Точек в расчёте"
              value={`${metrics.shotCount} из ${
                metrics.totalShotCount ??
                metrics.shotCount
              }`}
            />

            {metrics.excludedCount > 0 && (
              <MetricRow
                label="Исключено"
                value={metrics.excludedCount}
              />
            )}

            <MetricRow
              label="Количество кластеров"
              value={
                metrics.clusterCount
              }
            />

            <MetricRow
              label="Средняя X"
              value={formatMeters(
                metrics.meanX,
              )}
            />

            <MetricRow
              label="Среднее боковое Z"
              value={formatMeters(
                metrics.meanZ,
              )}
            />

            <MetricRow
              label="СКО X"
              value={formatMeters(
                metrics.stdDevX,
              )}
            />

            <MetricRow
              label="СКО Z"
              value={formatMeters(
                metrics.stdDevZ,
              )}
            />
          </dl>
        )}
      </div>

      <div
        className={styles.metricsCard}
      >
        <h3
          className={styles.metricsTitle}
        >
          <Layers
            size={24}
            color="orange"
          />

          Кластеры
        </h3>

        <div
          className={styles.clusterList}
        >
          {safeClusters.map(
            (cluster, clusterIndex) => (
              <article
                key={clusterIndex}
                className={
                  styles.clusterCard
                }
              >
                <header
                  className={
                    styles.clusterHeader
                  }
                >
                  <span
                    className={
                      styles.clusterName
                    }
                  >
                    <span
                      className={
                        styles.clusterDot
                      }
                      style={{
                        background:
                          clusterColor(
                            clusterIndex,
                          ),
                      }}
                    />

                    Кластер{' '}
                    {clusterIndex + 1}
                  </span>

                  <span
                    className={
                      styles.clusterCep
                    }
                  >
                    {
                      cluster.memberCount
                    }{' '}
                    точек
                  </span>
                </header>

                <dl
                  className={
                    styles.clusterMetrics
                  }
                >
                  <MetricRow
                    label="Средняя X"
                    value={formatMeters(
                      cluster?.centroid
                        ?.x,
                    )}
                  />

                  <MetricRow
                    label="Среднее Z"
                    value={formatMeters(
                      cluster?.centroid
                        ?.y,
                    )}
                  />

                  <MetricRow
                    label="СКО X"
                    value={formatMeters(
                      cluster?.stdX,
                    )}
                  />

                  <MetricRow
                    label="СКО Z"
                    value={formatMeters(
                      cluster?.stdZ,
                    )}
                  />
                </dl>
              </article>
            ),
          )}
        </div>

        <p className={styles.clusterMeta}>
          {clusterResult?.algorithmLabel ?? 'Алгоритм'}{' '}
          · итераций:{' '}
          {clusterResult?.iterations ?? 0}
          {clusterResult?.algorithmId ===
            'dbscan' ? (
            <>
              {' '}
              · шум:{' '}
              {clusterResult?.noiseCount ?? 0}
            </>
          ) : (
            <>
              {' '}
              · инерция:{' '}
              {Number.isFinite(
                clusterResult?.inertia,
              )
                ? clusterResult.inertia.toFixed(5)
                : '—'}
            </>
          )}
        </p>
      </div>
    </aside>
  );
}