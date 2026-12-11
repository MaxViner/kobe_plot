import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTargetStatistics } from '../src/components/scenes/statistics/hooks/useTargetStatistics.js';

const makeShots = (count, createPoint) =>
  Array.from({ length: count }, (_, index) => {
    const point = createPoint(index);

    return {
      id: `shot-${index + 1}`,
      xLocal: point.x,
      zLocal: point.z,
    };
  });

test('исключённые точки не влияют на средние и СКО мишени', () => {
  const shots = makeShots(4, (index) => ({
    x: index,
    z: index * 2,
  }));

  // Выброс, который сильно испортил бы статистику.
  shots.push({
    id: 'shot-outlier',
    xLocal: 1000,
    zLocal: 1000,
  });

  const target = { targetId: '240-1', shots };

  const clusterResult = {
    excludedShotIds: new Set(['shot-outlier']),
    labels: [0, 0, 0, 0],
    clusters: [
      {
        clusterId: 0,
        memberCount: 4,
        centroid: { x: 1.5, y: 3 },
        stdX: 1.291,
        stdZ: 2.582,
        cep50: 2.5,
      },
    ],
  };

  const statistics = buildTargetStatistics(
    target,
    clusterResult,
  );

  assert.equal(statistics.shotCount, 4);
  assert.equal(statistics.totalShotCount, 5);
  assert.equal(statistics.excludedCount, 1);

  // Средние считаются только по четырём включённым точкам.
  assert.equal(statistics.meanX, 1.5);
  assert.equal(statistics.meanZ, 3);
  assert.equal(statistics.clusterCount, 1);
});

test('без исключений статистика считается по всем точкам', () => {
  const shots = makeShots(3, (index) => ({
    x: index,
    z: index,
  }));

  const statistics = buildTargetStatistics(
    { targetId: '241-1', shots },
    {
      excludedShotIds: new Set(),
      labels: [0, 0, 0],
      clusters: [{ clusterId: 0, memberCount: 3 }],
    },
  );

  assert.equal(statistics.shotCount, 3);
  assert.equal(statistics.excludedCount, 0);
  assert.equal(statistics.meanX, 1);
});

test('мишень без результата кластеризации не падает', () => {
  const shots = makeShots(2, (index) => ({
    x: index,
    z: index,
  }));

  const statistics = buildTargetStatistics(
    { targetId: '242-1', shots },
    undefined,
  );

  assert.equal(statistics.shotCount, 2);
  assert.equal(statistics.excludedCount, 0);
  assert.equal(statistics.clusterCount, 0);
  assert.deepEqual(statistics.clusters, []);
});

test('пустые кластеры не попадают в статистику и не ломают нумерацию', () => {
  const shots = makeShots(4, (index) => ({
    x: index,
    z: index,
  }));

  const statistics = buildTargetStatistics(
    { targetId: '243-1', shots },
    {
      excludedShotIds: new Set(),
      labels: [0, 0, 2, 2],
      clusters: [
        { clusterId: 0, memberCount: 2 },
        { clusterId: 1, memberCount: 0 },
        { clusterId: 2, memberCount: 2 },
      ],
    },
  );

  assert.equal(statistics.clusterCount, 2);
  assert.deepEqual(
    statistics.clusters.map(
      (cluster) => cluster.displayIndex,
    ),
    [0, 1],
  );
});
