import { runCapacityConstrainedKMeans } from './runCapacityConstrainedKMeans.js';
import { createClusterStatistics } from './statistics.js';

/**
 * Группирует индексы точек по меткам кластеров (label >= 0).
 * @param {number[]} labels
 * @returns {Map<number, number[]>}
 */
const collectMembersByCluster = (labels) => {
  const membersByCluster = new Map();

  labels.forEach((label, pointIndex) => {
    if (!Number.isInteger(label) || label < 0) return;
    const members = membersByCluster.get(label);
    if (members) {
      members.push(pointIndex);
    } else {
      membersByCluster.set(label, [pointIndex]);
    }
  });

  return membersByCluster;
};

/**
 * Принудительно делит кластеры, превышающие maxClusterSize,
 * используя capacity-constrained k-means.
 *
 * @param {{ labels: number[], centroids: {x: number, y: number}[], [k: number] }} result
 * @param {{ x: number, y: number }[]} points
 * @param {number} maxClusterSize
 * @returns {{ k: number, labels: number[], centroids: {x: number, y: number}[], clusters: any[] }}
 */
export const enforceMaxClusterSize = (result, points, maxClusterSize) => {
  if (!result || !Array.isArray(result.labels) || points.length === 0) {
    return result;
  }

  const safeMax = Number.isFinite(maxClusterSize)
    ? Math.max(1, Math.floor(maxClusterSize))
    : Infinity;

  if (!Number.isFinite(safeMax)) return result;

  const labels = [...result.labels];
  const membersByCluster = collectMembersByCluster(labels);

  // Проверяем, есть ли кластеры, превышающие лимит
  let hasOversized = false;
  membersByCluster.forEach((members) => {
    if (members.length > safeMax) hasOversized = true;
  });

  if (!hasOversized) return result;

  // Перестраиваем labels с нуля, сохраняя шум (-1)
  const rebuiltLabels = new Array(points.length).fill(-1);
  let nextClusterIndex = 0;

  // Обрабатываем кластеры в порядке возрастания индекса
  [...membersByCluster.entries()]
    .sort(([first], [second]) => first - second)
    .forEach(([, members]) => {
      if (members.length === 0) return;

      if (members.length <= safeMax) {
        // Кластер в порядке — назначаем следующий свободный индекс
        const clusterIndex = nextClusterIndex;
        nextClusterIndex += 1;
        members.forEach((pointIndex) => {
          rebuiltLabels[pointIndex] = clusterIndex;
        });
        return;
      }

      // Переполненный кластер — делим на подкластеры
      const memberPoints = members.map(
        (pointIndex) => points[pointIndex]
      );
      const subClusterCount = Math.ceil(
        members.length / safeMax
      );

      const subResult = runCapacityConstrainedKMeans(
        memberPoints,
        subClusterCount,
        safeMax
      );

      // Маппинг локальных меток → глобальные индексы
      const localToGlobal = new Map();

      subResult.labels.forEach((subLabel, localIndex) => {
        if (subLabel < 0) return;
        if (!localToGlobal.has(subLabel)) {
          localToGlobal.set(subLabel, nextClusterIndex);
          nextClusterIndex += 1;
        }
        rebuiltLabels[members[localIndex]] = localToGlobal.get(subLabel);
      });
    });

  // Вычисляем центроиды по перестроенным меткам
  const centroids = [];
  for (let ci = 0; ci < nextClusterIndex; ci += 1) {
    const members = points.filter(
      (_, pointIndex) => rebuiltLabels[pointIndex] === ci
    );
    if (members.length === 0) {
      centroids.push({ x: 0, y: 0 });
    } else {
      let sx = 0, sy = 0;
      members.forEach((p) => { sx += p.x; sy += p.y; });
      centroids.push({ x: sx / members.length, y: sy / members.length });
    }
  }

  return {
    ...result,
    k: nextClusterIndex,
    labels: rebuiltLabels,
    centroids,
    clusters: createClusterStatistics(points, rebuiltLabels, centroids),
  };
};
