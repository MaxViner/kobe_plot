import { useMemo } from 'react';

const calculateMean = (values) => {
  if (values.length === 0) {
    return 0;
  }

  return (
    values.reduce((sum, value) => sum + value, 0) /
    values.length
  );
};

// Единое выборочное СКО (n − 1) для мишеней и кластеров,
// чтобы числа в таблице и в инспекторе совпадали.
const calculateStdDev = (values, meanValue) => {
  if (values.length < 2) {
    return 0;
  }

  const variance =
    values.reduce(
      (sum, value) =>
        sum + (value - meanValue) ** 2,
      0,
    ) /
    (values.length - 1);

  return Math.sqrt(variance);
};

const finiteOrNull = (value) =>
  typeof value === 'number' && Number.isFinite(value)
    ? value
    : null;

const buildTargetStatistics = (
  target,
  clusterResult,
) => {
  const shots = Array.isArray(target?.shots)
    ? target.shots
    : [];

  const excludedShotIds =
    clusterResult?.excludedShotIds instanceof Set
      ? clusterResult.excludedShotIds
      : new Set();

  // Исключённые точки не участвуют ни в средних, ни в СКО,
  // ни в кластерах, но остаются в общем счётчике мишени.
  const includedShots = shots.filter(
    (shot) => !excludedShotIds.has(shot?.id),
  );

  const xValues = includedShots
    .map((shot) => shot?.xLocal)
    .filter(
      (value) =>
        typeof value === 'number' &&
        Number.isFinite(value),
    );

  const zValues = includedShots
    .map((shot) => shot?.zLocal)
    .filter(
      (value) =>
        typeof value === 'number' &&
        Number.isFinite(value),
    );

  const meanX = calculateMean(xValues);
  const meanZ = calculateMean(zValues);

  const labels = Array.isArray(clusterResult?.labels)
    ? clusterResult.labels
    : [];

  // Шум (DBSCAN) не входит ни в один кластер.
  const noiseCount = labels.filter(
    (label) => Number.isFinite(label) && label < 0,
  ).length;

  const clusters = (
    Array.isArray(clusterResult?.clusters)
      ? clusterResult.clusters
      : []
  )
    .map((cluster, clusterIndex) => {
      const centroidX = finiteOrNull(
        cluster?.meanX ?? cluster?.centroid?.x,
      );

      const centroidZ = finiteOrNull(
        cluster?.meanZ ?? cluster?.centroid?.y,
      );

      return {
        clusterIndex,
        clusterId:
          cluster?.clusterId ?? clusterIndex,
        memberCount:
          Number(cluster?.memberCount) || 0,
        centroidX,
        centroidZ,
        stdX: finiteOrNull(cluster?.stdX),
        stdZ: finiteOrNull(cluster?.stdZ),
        cep50: finiteOrNull(cluster?.cep50),
        rMax: finiteOrNull(cluster?.rMax),
      };
    })
    .filter((cluster) => cluster.memberCount > 0);

  // Пустые кластеры (например, у K-means) не должны
  // увеличивать счётчик и ломать нумерацию.
  const safeClusters = clusters.map(
    (cluster, index) => ({
      ...cluster,
      displayIndex: index,
    }),
  );

  return {
    targetId: target?.targetId,
    shotCount: includedShots.length,
    totalShotCount: shots.length,
    excludedCount:
      shots.length - includedShots.length,

    meanX,
    meanZ,

    stdDevX: calculateStdDev(xValues, meanX),
    stdDevZ: calculateStdDev(zValues, meanZ),

    clusterCount: safeClusters.length,
    noiseCount,
    algorithmId:
      clusterResult?.algorithmId ?? null,
    clusters: safeClusters,
  };
};

export function useTargetStatistics(
  targets,
  clusterResultsByTargetId,
) {
  return useMemo(() => {
    const safeTargets = Array.isArray(targets)
      ? targets
      : [];

    const results =
      clusterResultsByTargetId instanceof Map
        ? clusterResultsByTargetId
        : new Map();

    return safeTargets.map((target) =>
      buildTargetStatistics(
        target,
        results.get(target?.targetId),
      ),
    );
  }, [targets, clusterResultsByTargetId]);
}

export { buildTargetStatistics };
