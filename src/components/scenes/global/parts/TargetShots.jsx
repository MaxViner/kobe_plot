import { CLUSTER_COLORS } from '../../../../math/clustering/constants.js';
import styles from '../GlobalSceneView.module.scss';

// Мягкая палитра точек: светлые тона, читаемые на тёмном фоне.
const TARGET_COLORS = CLUSTER_COLORS;

const getColorByTargetId = (targetId) => {
  const safeTargetId = String(targetId ?? '');

  let hash = 0;

  for (let index = 0; index < safeTargetId.length; index += 1) {
    hash =
      (hash * 31 + safeTargetId.charCodeAt(index)) %
      100000;
  }

  return TARGET_COLORS[hash % TARGET_COLORS.length];
};

const resolveShotRadius = (shotRadius, targetRadius) => {
  const explicitRadius = Number(shotRadius);

  if (
    Number.isFinite(explicitRadius) &&
    explicitRadius > 0
  ) {
    return explicitRadius;
  }

  const baseRadius = Number.isFinite(targetRadius)
    ? targetRadius
    : 50;

  // Нижний порог не даёт точкам превращаться в пиксели
  // при обзорном масштабе панорамы.
  return Math.max(baseRadius * 0.12, 4);
};

const formatNumber = (value, digits = 1) =>
  Number.isFinite(value)
    ? value.toFixed(digits)
    : '—';

const describeCluster = (clusterIndex) => {
  if (clusterIndex === null) {
    return 'исключена из расчёта';
  }

  if (clusterIndex === -1) {
    return 'вне кластеров';
  }

  if (
    Number.isInteger(clusterIndex) &&
    clusterIndex >= 0
  ) {
    return `кластер ${clusterIndex + 1}`;
  }

  return 'кластер не рассчитан';
};

const buildShotTitle = (
  target,
  shot,
  clusterIndex,
  missDistance,
) =>
  [
    `Мишень ${target.targetId}`,
    `${describeCluster(clusterIndex)} · серия ${
      shot.seriesId ?? '—'
    }`,
    `Азимут ${formatNumber(shot.azimuthDeg)}° · дальность ${formatNumber(
      shot.rangeM,
    )} м`,
    `X ${formatNumber(shot.xLocal, 2)} · Z ${formatNumber(
      shot.zLocal,
      2,
    )} · отклонение ${formatNumber(missDistance)} м`,
  ].join('\n');

export function TargetShots({
  target,
  shots,
  radius,
  shotRadius,
  clusterByShotId,
  highlighted,
}) {
  if (!target || !Array.isArray(shots)) {
    return null;
  }

  const centerX = Number.isFinite(target.centerX)
    ? target.centerX
    : 0;

  const centerY = Number.isFinite(target.centerY)
    ? target.centerY
    : 0;

  const targetColor = getColorByTargetId(
    target.targetId,
  );

  const pointRadius = resolveShotRadius(
    shotRadius,
    radius,
  );

  return (
    <g
      className={[
        styles.shotsGroup,
        highlighted ? styles.shotsGroupHighlighted : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {shots.map((shot) => {
        const shotX = Number.isFinite(shot.zLocal)
          ? shot.zLocal
          : 0;

        const shotY = Number.isFinite(shot.xLocal)
          ? shot.xLocal
          : 0;

        const clusterIndex = clusterByShotId?.get(
          shot.id,
        );

        const isExcluded = clusterIndex === null;

        const missDistance = Math.hypot(
          shotX,
          shotY,
        );

        return (
          <g key={shot.id}>
            <title>
              {buildShotTitle(
                target,
                shot,
                clusterIndex,
                missDistance,
              )}
            </title>

            {!isExcluded && (
              <circle
                cx={centerX + shotX}
                cy={centerY - shotY}
                r={pointRadius * 1.9}
                className={styles.shotHalo}
                style={{ fill: targetColor }}
              />
            )}

            <circle
              cx={centerX + shotX}
              cy={centerY - shotY}
              r={
                isExcluded
                  ? pointRadius * 0.8
                  : pointRadius
              }
              className={[
                styles.shot,
                isExcluded ? styles.shotExcluded : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={
                isExcluded
                  ? {
                      fill: 'transparent',
                      stroke: '#94a3b8',
                    }
                  : { fill: targetColor }
              }
            />
          </g>
        );
      })}
    </g>
  );
}
