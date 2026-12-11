import { useMemo } from 'react';

const calculateMean = (values) => {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const calculateStdDev = (values, meanValue) => {
  if (values.length < 2) {
    return 0;
  }

  const variance =
    values.reduce(
      (sum, value) => sum + (value - meanValue) ** 2,
      0,
    ) / (values.length - 1);

  return Math.sqrt(variance);
};

export function useTargetMetrics(
  shots,
  clusterResult,
  excludedShotIds,
) {
  return useMemo(() => {
    const safeShots = shots ?? [];

    const excludedSet =
      excludedShotIds instanceof Set
        ? excludedShotIds
        : new Set(excludedShotIds ?? []);

    const includedShots = safeShots.filter(
      (shot) => !excludedSet.has(shot?.id),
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

    const activeClusterCount = (
      Array.isArray(clusterResult?.clusters)
        ? clusterResult.clusters
        : []
    ).filter(
      (cluster) => Number(cluster?.memberCount) > 0,
    ).length;

    return {
      shotCount: includedShots.length,
      totalShotCount: safeShots.length,
      excludedCount: Math.max(
        0,
        safeShots.length - includedShots.length,
      ),
      clusterCount: activeClusterCount,

      meanX,
      meanZ,

      stdDevX: calculateStdDev(xValues, meanX),
      stdDevZ: calculateStdDev(zValues, meanZ),
    };
  }, [shots, clusterResult, excludedShotIds]);
}
