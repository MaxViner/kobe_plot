import { isValidPoint } from './pointUtils.js';
import { getClusteringAlgorithm } from './registry.js';
import { enforceMaxClusterSize } from './enforceMaxClusterSize.js';

export const runKMeansForTarget = (
  shots,
  clusterCount = 2,
  maxClusterSize = Infinity,
  algorithmId = 'capacity-kmeans',
  algorithmOptions = {},
) => {
  const points = [];
  const pointIndexes = [];

  (shots ?? []).forEach((shot, shotIndex) => {
    const point = {
      x: shot?.xLocal,
      y: shot?.zLocal,
    };

    if (!isValidPoint(point)) {
      return;
    }

    points.push(point);
    pointIndexes.push(shotIndex);
  });

  const algorithm = getClusteringAlgorithm(algorithmId);

  const result = algorithm.run({
    points,
    clusterCount,
    maxClusterSize,
    ...algorithmOptions,
  });

  // Лимит «не более N точек в кластере» обязателен для всех
  // алгоритмов, включая те, что не поддерживают его нативно.
  const algorithmRespectsCapacity =
    algorithm.supportsMaxClusterSize === true;

  const capacityResult = algorithmRespectsCapacity
    ? result
    : enforceMaxClusterSize(result, points, maxClusterSize);

  return {
    ...capacityResult,
    algorithmId: algorithm.id,
    algorithmLabel: algorithm.label,
    pointIndexes,
  };
};
