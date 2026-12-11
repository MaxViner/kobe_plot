import { useMemo } from 'react';
import {
  buildClusterByShotId,
  computeClusterResultForTarget,
} from '../../math/clustering/computeClusterResults.js';

// Кэш живёт вне React-рендера и привязан к объекту датасета.
// WeakMap не удерживает старые датасеты в памяти.
const clusterCacheByDataset = new WeakMap();

const datasetIds = new WeakMap();
let nextDatasetId = 1;

const getDatasetId = (dataset) => {
  if (!dataset) {
    return 0;
  }

  const existingId = datasetIds.get(dataset);

  if (existingId) {
    return existingId;
  }

  const datasetId = nextDatasetId;
  nextDatasetId += 1;
  datasetIds.set(dataset, datasetId);

  return datasetId;
};

const EMPTY_COUNTS = {};
const EMPTY_EXCLUSIONS = {};

/**
 * Кэширует результат по каждой мишени отдельно.
 *
 * При исключении точки меняется подпись только одной мишени,
 * поэтому тяжёлые алгоритмы (особенно иерархический) не
 * пересчитывают остальные 12 мишеней на каждый клик.
 */
export function useClusterResults({
  dataset,
  clusteringSettings,
  clusterCountsByTargetId = EMPTY_COUNTS,
  excludedByTargetId = EMPTY_EXCLUSIONS,
}) {
  return useMemo(() => {
    const resultsByTargetId = new Map();
    const clusterByShotIdByTargetId = new Map();

    if (!dataset) {
      return {
        resultsByTargetId,
        clusterByShotIdByTargetId,
      };
    }

    const datasetId = getDatasetId(dataset);
    let cache = clusterCacheByDataset.get(dataset);

    if (!cache) {
      cache = new Map();
      clusterCacheByDataset.set(dataset, cache);
    }

    const settingsKey = [
      clusteringSettings?.clusteringAlgorithm ??
        'capacity-kmeans',
      clusteringSettings?.maxClusterSize ?? '',
      clusteringSettings?.dbscanEpsilon ?? '',
      clusteringSettings?.dbscanMinSamples ?? '',
    ].join('|');

    (dataset.targetIds ?? []).forEach((targetId) => {
      const shots =
        dataset.targetsById?.get(targetId) ?? [];

      if (shots.length === 0) {
        return;
      }

      const excludedIds = new Set(
        excludedByTargetId?.[targetId] ?? [],
      );

      const exclusionKey = [...excludedIds]
        .sort()
        .join('\u0001');

      const requestedClusterCount =
        clusterCountsByTargetId?.[targetId];

      const key = [
        datasetId,
        settingsKey,
        requestedClusterCount ?? 'auto',
        exclusionKey,
      ].join('\u0002');

      const cached = cache.get(targetId);

      let entry;

      if (cached?.key === key) {
        entry = cached;
      } else {
        const result = computeClusterResultForTarget({
          shots,
          clusteringSettings,
          requestedClusterCount,
          excludedShotIds: excludedIds,
        });

        entry = {
          key,
          result,
          clusterByShotId: buildClusterByShotId(
            shots,
            result,
            excludedIds,
          ),
        };
      }

      cache.set(targetId, entry);
      resultsByTargetId.set(targetId, entry.result);
      clusterByShotIdByTargetId.set(
        targetId,
        entry.clusterByShotId,
      );
    });

    return {
      resultsByTargetId,
      clusterByShotIdByTargetId,
    };
  }, [
    dataset,
    clusteringSettings,
    clusterCountsByTargetId,
    excludedByTargetId,
  ]);
}
