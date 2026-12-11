import { runKMeansForTarget } from './runKMeansForTarget.js';
import { getClusteringAlgorithm } from './registry.js';

export const DEFAULT_MAX_CLUSTER_SIZE = 24;

// Жёсткое ограничение из постановки задачи: в одном
// кластере не может быть больше 24 точек.
export const MAX_CLUSTER_SIZE_LIMIT = 24;

export const resolveMaxClusterSize = (maxClusterSize) =>
  Math.min(
    MAX_CLUSTER_SIZE_LIMIT,
    Math.max(
      1,
      Math.floor(
        Number(maxClusterSize) ||
          DEFAULT_MAX_CLUSTER_SIZE,
      ),
    ),
  );

/**
 * Убирает пустые кластеры и делает номера меток
 * непрерывными (0..n-1).
 *
 * Без этого пустой кластер в середине создаёт «дырку» в
 * нумерации: палитра на радаре, в таблице и на панораме
 * начинает расходиться. Шум DBSCAN (метка -1) сохраняется.
 */
const compactClusterResult = (result) => {
  const clusters = Array.isArray(result?.clusters)
    ? result.clusters
    : [];

  const activeClusters = clusters.filter(
    (cluster) => Number(cluster?.memberCount) > 0,
  );

  const labelToIndex = new Map();

  activeClusters.forEach((cluster, index) => {
    labelToIndex.set(cluster.clusterIndex, index);
  });

  const labels = Array.isArray(result?.labels)
    ? result.labels.map((label) =>
        Number.isInteger(label) && label >= 0
          ? (labelToIndex.get(label) ?? -1)
          : -1,
      )
    : [];

  return {
    ...result,
    k: activeClusters.length,
    labels,
    centroids: activeClusters.map(
      (cluster) => cluster.centroid,
    ),
    clusters: activeClusters.map((cluster, index) => ({
      ...cluster,
      clusterId: index,
      clusterIndex: index,
    })),
  };
};

const toExcludedSet = (excludedShotIds) => {
  if (excludedShotIds instanceof Set) {
    return new Set(excludedShotIds);
  }

  return new Set(
    Array.isArray(excludedShotIds)
      ? excludedShotIds
      : [],
  );
};

/**
 * Считает кластеры одной мишени только по включённым точкам.
 *
 * Исключённые выстрелы не участвуют ни в кластеризации, ни в
 * статистике, но остаются в исходном массиве: для них в
 * clusterByShotId пишется отдельное состояние `null`.
 */
export function computeClusterResultForTarget({
  shots,
  clusteringSettings,
  requestedClusterCount,
  excludedShotIds,
} = {}) {
  const safeShots = Array.isArray(shots) ? shots : [];
  const excludedIds = toExcludedSet(excludedShotIds);

  // Кластеризация работает только по включённым точкам, но
  // карта меток строится по полному массиву выстрелов.
  // Поэтому запоминаем соответствие «индекс в отфильтрованном
  // массиве» → «индекс в исходном массиве».
  const includedShotIndexes = [];

  const includedShots = safeShots.filter(
    (shot, shotIndex) => {
      if (excludedIds.has(shot.id)) {
        return false;
      }

      includedShotIndexes.push(shotIndex);

      return true;
    },
  );

  const algorithmId =
    clusteringSettings?.clusteringAlgorithm ??
    'capacity-kmeans';

  const algorithm = getClusteringAlgorithm(algorithmId);

  const baseMetadata = {
    totalShotCount: safeShots.length,
    includedShotCount: includedShots.length,
    excludedCount: Math.max(
      0,
      safeShots.length - includedShots.length,
    ),
    excludedShotIds: excludedIds,
    algorithmId: algorithm?.id ?? algorithmId,
    algorithmLabel:
      algorithm?.label ?? algorithmId,
    noiseCount: 0,
  };

  if (includedShots.length === 0) {
    return {
      ...baseMetadata,
      k: 0,
      labels: [],
      centroids: [],
      clusters: [],
      pointIndexes: [],
      iterations: 0,
      inertia: 0,
    };
  }

  const maxClusterSize = resolveMaxClusterSize(
    clusteringSettings?.maxClusterSize,
  );

  const algorithmOptions = {
    epsilon: clusteringSettings?.dbscanEpsilon,
    minSamples: clusteringSettings?.dbscanMinSamples,
  };

  const minimumClusterCount = Math.max(
    1,
    Math.ceil(
      includedShots.length / maxClusterSize,
    ),
  );

  const numericRequestedClusterCount = Number(
    requestedClusterCount,
  );

  const effectiveClusterCount = Number.isFinite(
    numericRequestedClusterCount,
  )
    ? Math.max(
        minimumClusterCount,
        Math.floor(numericRequestedClusterCount),
      )
    : minimumClusterCount;

  const result = compactClusterResult(
    runKMeansForTarget(
      includedShots,
      effectiveClusterCount,
      maxClusterSize,
      algorithmId,
      algorithmOptions,
    ),
  );

  // pointIndexes алгоритма относятся к отфильтрованному
  // массиву; переводим их в индексы исходного массива,
  // иначе после исключения точки метки «съезжают» на
  // соседние выстрелы.
  const pointIndexes = (result.pointIndexes ?? [])
    .map(
      (includedIndex) =>
        includedShotIndexes[includedIndex],
    )
    .filter(
      (shotIndex) => shotIndex !== undefined,
    );

  return {
    ...result,
    pointIndexes,
    ...baseMetadata,
    algorithmId:
      result.algorithmId ?? baseMetadata.algorithmId,
    algorithmLabel:
      result.algorithmLabel ??
      baseMetadata.algorithmLabel,
    noiseCount:
      result.noiseCount ??
      (result.labels ?? []).filter(
        (label) =>
          Number.isFinite(label) && label < 0,
      ).length,
  };
}

/**
 * Строит карту «id выстрела → метка кластера».
 *
 * Три состояния:
 *  • целое ≥ 0 — точка в кластере;
 *  • -1 — шум DBSCAN или точка вне кластеров;
 *  • null — точка исключена из расчёта.
 */
export function buildClusterByShotId(
  shots,
  result,
  excludedShotIds,
) {
  const safeShots = Array.isArray(shots) ? shots : [];
  const excludedIds = toExcludedSet(
    excludedShotIds ??
      result?.excludedShotIds,
  );

  const clusterByShotId = new Map();

  safeShots.forEach((shot) => {
    clusterByShotId.set(
      shot.id,
      excludedIds.has(shot.id) ? null : -1,
    );
  });

  (result?.pointIndexes ?? []).forEach(
    (shotIndex, pointIndex) => {
      const shot = safeShots[shotIndex];
      const clusterIndex = result.labels?.[pointIndex];

      if (
        !shot ||
        clusterIndex === undefined ||
        clusterIndex === null
      ) {
        return;
      }

      clusterByShotId.set(shot.id, clusterIndex);
    },
  );

  return clusterByShotId;
}

/**
 * Считает кластеры для всех мишеней датасета за один проход.
 *
 * Результат чистый и детерминированный: одинаковый датасет и
 * одинаковые настройки всегда дают одну и ту же статистику.
 * Функция вызывается синхронно, поэтому статистика готова
 * сразу после загрузки датасета, без кликов по мишеням.
 */
export function computeClusterResults({
  dataset,
  clusteringSettings,
  clusterCountsByTargetId = {},
  excludedByTargetId = {},
} = {}) {
  const resultsByTargetId = new Map();
  const clusterByShotIdByTargetId = new Map();

  if (!dataset) {
    return {
      resultsByTargetId,
      clusterByShotIdByTargetId,
    };
  }

  const targetIds = dataset.targetIds ?? [];

  targetIds.forEach((targetId) => {
    const shots =
      dataset.targetsById?.get(targetId) ?? [];

    if (shots.length === 0) {
      return;
    }

    const excludedIds = new Set(
      excludedByTargetId?.[targetId] ?? [],
    );

    const result = computeClusterResultForTarget({
      shots,
      clusteringSettings,
      requestedClusterCount:
        clusterCountsByTargetId?.[targetId],
      excludedShotIds: excludedIds,
    });

    resultsByTargetId.set(targetId, result);
    clusterByShotIdByTargetId.set(
      targetId,
      buildClusterByShotId(
        shots,
        result,
        excludedIds,
      ),
    );
  });

  return {
    resultsByTargetId,
    clusterByShotIdByTargetId,
  };
}
