import { calculateDistanceSquared } from './pointUtils.js';

export const createEmptyClusterAccumulator = () => ({
  sumX: 0,
  sumY: 0,
  count: 0,
});

export const assignPointsToClusters = (points, centroids) => {
  if (centroids.length === 0) {
    return points.map(() => 0);
  }

  return points.map((point) => {
    let nearestClusterIndex = 0;
    let nearestDistanceSquared = Infinity;

    centroids.forEach((centroid, clusterIndex) => {
      const distanceSquared = calculateDistanceSquared(
        point,
        centroid,
      );

      if (distanceSquared < nearestDistanceSquared) {
        nearestDistanceSquared = distanceSquared;
        nearestClusterIndex = clusterIndex;
      }
    });

    return nearestClusterIndex;
  });
};

export const calculateCentroids = (
  points,
  labels,
  previousCentroids,
) => {
  const accumulators = previousCentroids.map(
    createEmptyClusterAccumulator,
  );

  points.forEach((point, pointIndex) => {
    const clusterIndex = labels[pointIndex];
    const accumulator = accumulators[clusterIndex];

    if (!accumulator) {
      return;
    }

    accumulator.sumX += point.x;
    accumulator.sumY += point.y;
    accumulator.count += 1;
  });

  return accumulators.map((accumulator, clusterIndex) => {
    if (accumulator.count === 0) {
      return previousCentroids[clusterIndex];
    }

    return {
      x: accumulator.sumX / accumulator.count,
      y: accumulator.sumY / accumulator.count,
    };
  });
};

export const calculateCentroidShift = (
  previousCentroids,
  nextCentroids,
) =>
  previousCentroids.reduce(
    (maxShift, previousCentroid, index) => {
      const nextCentroid = nextCentroids[index];

      if (!nextCentroid) {
        return maxShift;
      }

      const shift = Math.hypot(
        nextCentroid.x - previousCentroid.x,
        nextCentroid.y - previousCentroid.y,
      );

      return Math.max(maxShift, shift);
    },
    0,
  );

// Детерминированный ГПСЧ: одинаковые точки всегда дают
// одинаковые центроиды, поэтому статистика не «дрожит»
// при каждом пересчёте.
const createSeededRandom = (seed) => {
  let state = seed >>> 0;

  return () => {
    state =
      (Math.imul(state, 1664525) + 1013904223) >>>
      0;

    return state / 4294967296;
  };
};

const hashPoints = (points) => {
  let hash = 2166136261;

  points.forEach((point) => {
    hash ^= Math.round(point.x * 1000);
    hash = Math.imul(hash, 16777619) >>> 0;

    hash ^= Math.round(point.y * 1000);
    hash = Math.imul(hash, 16777619) >>> 0;
  });

  return hash >>> 0;
};

/**
 * Детерминированная инициализация k-means++.
 *
 * Первый центроид — точка, ближайшая к среднему, остальные
 * выбираются пропорционально квадрату расстояния до ближайшего
 * уже выбранного центроида. Случайность берётся из ГПСЧ с
 * фиксированным seed, поэтому результат воспроизводим.
 */
export const initializeCentroids = (
  points,
  clusterCount,
) => {
  if (points.length === 0 || clusterCount <= 0) {
    return [];
  }

  const count = Math.min(
    Math.max(1, Math.floor(clusterCount)),
    points.length,
  );

  const meanX =
    points.reduce((sum, point) => sum + point.x, 0) /
    points.length;

  const meanY =
    points.reduce((sum, point) => sum + point.y, 0) /
    points.length;

  let firstIndex = 0;
  let firstDistance = Infinity;

  points.forEach((point, pointIndex) => {
    const distance =
      (point.x - meanX) ** 2 +
      (point.y - meanY) ** 2;

    if (distance < firstDistance) {
      firstDistance = distance;
      firstIndex = pointIndex;
    }
  });

  const centroids = [{ ...points[firstIndex] }];

  const closestDistanceSquared = new Array(
    points.length,
  ).fill(Infinity);

  while (centroids.length < count) {
    let totalDistance = 0;

    points.forEach((point, pointIndex) => {
      centroids.forEach((centroid) => {
        closestDistanceSquared[pointIndex] =
          Math.min(
            closestDistanceSquared[pointIndex],
            calculateDistanceSquared(point, centroid),
          );
      });

      totalDistance +=
        closestDistanceSquared[pointIndex];
    });

    let nextIndex = -1;

    if (totalDistance > 0) {
      const random = createSeededRandom(
        hashPoints(points) + centroids.length,
      );

      let threshold = random() * totalDistance;

      for (
        let pointIndex = 0;
        pointIndex < points.length;
        pointIndex += 1
      ) {
        threshold -=
          closestDistanceSquared[pointIndex];

        if (threshold <= 0) {
          nextIndex = pointIndex;
          break;
        }
      }
    }

    if (nextIndex === -1) {
      nextIndex = points.findIndex(
        (_, pointIndex) =>
          !centroids.some(
            (centroid) =>
              centroid.x === points[pointIndex].x &&
              centroid.y === points[pointIndex].y,
          ),
      );
    }

    if (nextIndex === -1) {
      nextIndex = centroids.length % points.length;
    }

    centroids.push({ ...points[nextIndex] });
  }

  return centroids;
};

export const calculateInertia = (
  points,
  labels,
  centroids,
) =>
  points.reduce((inertia, point, pointIndex) => {
    const clusterIndex = labels[pointIndex];
    const centroid = centroids[clusterIndex];

    if (!centroid) {
      return inertia;
    }

    return (
      inertia +
      calculateDistanceSquared(point, centroid)
    );
  }, 0);