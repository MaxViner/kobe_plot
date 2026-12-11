import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClusterByShotId,
  computeClusterResults,
} from '../src/math/clustering/computeClusterResults.js';

const KMEANS_SETTINGS = {
  clusteringAlgorithm: 'capacity-kmeans',
  maxClusterSize: 24,
  dbscanEpsilon: 5,
  dbscanMinSamples: 3,
};

const makeShots = (
  targetId,
  count,
  createPoint,
) =>
  Array.from({ length: count }, (_, index) => {
    const point = createPoint(index);

    return {
      id: `${targetId}-${index + 1}`,
      targetId,
      xLocal: point.x,
      zLocal: point.z,
    };
  });

// Принимает массив пар [targetId, shots], как его отдаёт
// реальный transformDataset.
const makeDataset = (entries) => ({
  targetIds: entries.map(([targetId]) => targetId),
  targetsById: new Map(entries),
});

const compute = (
  dataset,
  settings,
  excludedByTargetId = {},
) =>
  computeClusterResults({
    dataset,
    clusteringSettings: settings,
    excludedByTargetId,
  });

const clusterMemberSum = (result) =>
  result.clusters.reduce(
    (sum, cluster) => sum + cluster.memberCount,
    0,
  );

const maxClusterMembers = (result) =>
  result.clusters.reduce(
    (maximum, cluster) =>
      Math.max(maximum, cluster.memberCount),
    0,
  );

test('исключённые точки не попадают в кластеры и статистику', () => {
  const shots = makeShots('240-1', 24, (index) => ({
    x: (index % 6) * 0.4,
    z: Math.floor(index / 6) * 0.4,
  }));

  const dataset = makeDataset([['240-1', shots]]);

  const excludedIds = [
    shots[0].id,
    shots[1].id,
    shots[2].id,
  ];

  const { resultsByTargetId, clusterByShotIdByTargetId } =
    compute(dataset, KMEANS_SETTINGS, {
      '240-1': excludedIds,
    });

  const result = resultsByTargetId.get('240-1');
  const clusterByShotId = clusterByShotIdByTargetId.get(
    '240-1',
  );

  assert.equal(result.totalShotCount, 24);
  assert.equal(result.includedShotCount, 21);
  assert.equal(result.excludedCount, 3);
  assert.equal(clusterMemberSum(result), 21);
  assert.ok(maxClusterMembers(result) <= 24);

  excludedIds.forEach((shotId) => {
    assert.equal(clusterByShotId.get(shotId), null);
  });

  shots
    .filter((shot) => !excludedIds.includes(shot.id))
    .forEach((shot) => {
      const label = clusterByShotId.get(shot.id);

      assert.ok(
        Number.isInteger(label) && label >= 0,
        `точка ${shot.id} должна иметь кластер`,
      );
    });
});

test('жёсткий лимит 24 точки соблюдается без исключений', () => {
  const shots = makeShots('241-1', 60, (index) => ({
    x: (index % 10) * 3,
    z: Math.floor(index / 10) * 3,
  }));

  const dataset = makeDataset([['241-1', shots]]);
  const { resultsByTargetId } = compute(
    dataset,
    KMEANS_SETTINGS,
  );

  const result = resultsByTargetId.get('241-1');

  assert.equal(result.totalShotCount, 60);
  assert.equal(result.excludedCount, 0);
  assert.equal(clusterMemberSum(result), 60);
  assert.ok(maxClusterMembers(result) <= 24);
});

test('DBSCAN: шум отделён от кластеров, исключённый выброс не считается шумом', () => {
  const denseShots = makeShots('242-1', 12, (index) => ({
    x: (index % 4) * 0.5,
    z: Math.floor(index / 4) * 0.5,
  }));

  const outlier = {
    id: '242-1-outlier',
    targetId: '242-1',
    xLocal: 200,
    zLocal: 200,
  };

  const shots = [...denseShots, outlier];
  const dataset = makeDataset([['242-1', shots]]);

  const dbscanSettings = {
    ...KMEANS_SETTINGS,
    clusteringAlgorithm: 'dbscan',
    dbscanEpsilon: 2,
    dbscanMinSamples: 3,
  };

  const withNoise = compute(dataset, dbscanSettings);

  const noiseResult = withNoise.resultsByTargetId.get(
    '242-1',
  );
  const noiseMap = withNoise.clusterByShotIdByTargetId.get(
    '242-1',
  );

  assert.ok(noiseResult.noiseCount >= 1);
  assert.equal(noiseMap.get(outlier.id), -1);
  assert.equal(noiseResult.excludedCount, 0);

  const withoutOutlier = compute(
    dataset,
    dbscanSettings,
    { '242-1': [outlier.id] },
  );

  const excludedResult =
    withoutOutlier.resultsByTargetId.get('242-1');
  const excludedMap =
    withoutOutlier.clusterByShotIdByTargetId.get(
      '242-1',
    );

  assert.equal(excludedResult.excludedCount, 1);
  assert.equal(excludedResult.includedShotCount, 12);
  assert.equal(excludedResult.noiseCount, 0);
  assert.equal(excludedMap.get(outlier.id), null);
  assert.equal(clusterMemberSum(excludedResult), 12);
});

test('иерархическая кластеризация укладывается в лимит 24', () => {
  const shots = makeShots('243-1', 50, (index) => {
    const group = Math.floor(index / 17);

    return {
      x: group * 100 + (index % 5) * 0.5,
      z: group * 100 + (index % 3) * 0.5,
    };
  });

  const dataset = makeDataset([['243-1', shots]]);

  const { resultsByTargetId } = compute(dataset, {
    ...KMEANS_SETTINGS,
    clusteringAlgorithm: 'hierarchical',
  });

  const result = resultsByTargetId.get('243-1');

  assert.equal(result.totalShotCount, 50);
  assert.equal(clusterMemberSum(result), 50);
  assert.ok(maxClusterMembers(result) <= 24);
});

test('мишень со всеми исключёнными точками не падает', () => {
  const shots = makeShots('244-1', 24, (index) => ({
    x: index,
    z: index * 2,
  }));

  const dataset = makeDataset([['244-1', shots]]);
  const excludedIds = shots.map((shot) => shot.id);

  const { resultsByTargetId, clusterByShotIdByTargetId } =
    compute(dataset, KMEANS_SETTINGS, {
      '244-1': excludedIds,
    });

  const result = resultsByTargetId.get('244-1');
  const clusterByShotId = clusterByShotIdByTargetId.get(
    '244-1',
  );

  assert.equal(result.totalShotCount, 24);
  assert.equal(result.includedShotCount, 0);
  assert.equal(result.excludedCount, 24);
  assert.equal(result.k, 0);
  assert.deepEqual(result.clusters, []);
  assert.deepEqual(result.labels, []);
  assert.equal(result.noiseCount, 0);

  excludedIds.forEach((shotId) => {
    assert.equal(clusterByShotId.get(shotId), null);
  });

  const emptyMap = buildClusterByShotId(
    shots,
    result,
    excludedIds,
  );

  assert.equal(emptyMap.size, 24);
});
