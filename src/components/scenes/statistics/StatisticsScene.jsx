import {
  Crosshair,
  Database,
  Download,
  EyeOff,
  Layers,
  Target,
  TriangleAlert,
} from 'lucide-react';
import { Button } from '../../ui/button/Button.jsx';
import { getClusteringAlgorithm } from '../../../math/clustering/registry.js';
import { downloadStatisticsCsv } from '../../../features/statistics/exportStatisticsCsv.js';
import { useTargetStatistics } from './hooks/useTargetStatistics.js';
import { TargetStatisticsTable } from './parts/TargetStatisticsTable.jsx';
import styles from './StatisticsScene.module.scss';

const average = (values) => {
  if (values.length === 0) {
    return null;
  }

  return (
    values.reduce((sum, value) => sum + value, 0) /
    values.length
  );
};

export function StatisticsScene({
  targets,
  clusterResultsByTargetId,
  selectedTargetId,
  onSelectTarget,
}) {
  const statistics = useTargetStatistics(
    targets,
    clusterResultsByTargetId,
  );

  const totalShots = statistics.reduce(
    (sum, row) => sum + row.shotCount,
    0,
  );

  const totalShotCount = statistics.reduce(
    (sum, row) =>
      sum + (row.totalShotCount ?? row.shotCount),
    0,
  );

  const totalExcluded = statistics.reduce(
    (sum, row) => sum + (row.excludedCount ?? 0),
    0,
  );

  const totalClusters = statistics.reduce(
    (sum, row) => sum + row.clusterCount,
    0,
  );

  const totalNoise = statistics.reduce(
    (sum, row) => sum + row.noiseCount,
    0,
  );

  const cepValues = statistics.flatMap((row) =>
    row.clusters
      .map((cluster) => cluster.cep50)
      .filter(
        (value) =>
          typeof value === 'number' &&
          Number.isFinite(value),
      ),
  );

  const averageCep = average(cepValues);

  const noiseShare =
    totalShots > 0
      ? (totalNoise / totalShots) * 100
      : 0;

  const algorithmLabel =
    statistics
      .map((row) => row.algorithmId)
      .filter(Boolean)
      .map(
        (algorithmId) =>
          getClusteringAlgorithm(algorithmId)
            ?.label ?? algorithmId,
      )
      .find(Boolean) ?? '—';

  const kpiCards = [
    {
      id: 'targets',
      icon: <Target size={18} />,
      label: 'Мишеней',
      value: statistics.length,
    },
    {
      id: 'shots',
      icon: <Database size={18} />,
      label: 'Точек в расчёте',
      value:
        totalExcluded > 0
          ? `${totalShots} / ${totalShotCount}`
          : totalShots,
    },
    {
      id: 'excluded',
      icon: <EyeOff size={18} />,
      label: 'Исключено',
      value: totalExcluded,
    },
    {
      id: 'clusters',
      icon: <Layers size={18} />,
      label: 'Кластеров',
      value: totalClusters,
    },
    {
      id: 'noise',
      icon: <TriangleAlert size={18} />,
      label: 'Доля шума',
      value: `${noiseShare.toFixed(1)} %`,
    },
    {
      id: 'cep',
      icon: <Crosshair size={18} />,
      label: 'Средний CEP50',
      value:
        averageCep === null
          ? '—'
          : `${averageCep.toFixed(2)} м`,
    },
  ];

  return (
    <section className={styles.scene}>
      <header className={styles.sceneHeader}>
        <h1 className={styles.sceneTitle}>
          <Crosshair size={18} />
          Сводная статистика
        </h1>

        <div className={styles.headerActions}>
          <p className={styles.sceneMeta}>
            {statistics.length} мишеней · {totalShots} из{' '}
            {totalShotCount} точек · {totalClusters}{' '}
            кластеров
            {totalNoise > 0
              ? ` · ${totalNoise} вне кластеров`
              : ''}
            {totalExcluded > 0
              ? ` · исключено ${totalExcluded}`
              : ''}
            {' · '}
            алгоритм: {algorithmLabel}
          </p>

          <Button
            size="sm"
            variant="ghost"
            disabled={statistics.length === 0}
            onClick={() =>
              downloadStatisticsCsv(statistics)
            }
            title="Скачать текущую статистику в CSV"
          >
            <Download size={14} />
            Экспорт CSV
          </Button>
        </div>
      </header>

      <div className={styles.kpiGrid}>
        {kpiCards.map((card) => (
          <article key={card.id} className={styles.kpiCard}>
            <span className={styles.kpiIcon}>{card.icon}</span>
            <span className={styles.kpiLabel}>{card.label}</span>
            <strong className={styles.kpiValue}>
              {card.value}
            </strong>
          </article>
        ))}
      </div>

      <TargetStatisticsTable
        statistics={statistics}
        selectedTargetId={selectedTargetId}
        onSelectTarget={onSelectTarget}
      />
    </section>
  );
}
