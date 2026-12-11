import { clusterColor } from '../../../../math/clustering/constants.js';
import styles from '../TargetDetailView.module.scss';

const NORMAL_SHOT_RADIUS = 3.2;
const HOVERED_SHOT_RADIUS = 5.5;
const EXCLUDED_SHOT_SCALE = 0.78;
const HIT_RADIUS = 9;

const EXCLUDED_FILL = 'transparent';
const EXCLUDED_STROKE = '#94a3b8';
const NOISE_FILL = '#64748b';

export function ShotLayer({
  shots,
  clusterByShotId,
  excludedShotIds,
  hoveredShotId,
  toScreen,
  onHoverShot,
  onLeaveShot,
  onToggleShot,
}) {
  const excludedSet =
    excludedShotIds instanceof Set
      ? excludedShotIds
      : new Set(excludedShotIds ?? []);

  return (
    <>
      {shots.map((shot) => {
        const point = toScreen(shot.zLocal, shot.xLocal);
        const rawClusterIndex =
          clusterByShotId.get(shot.id);
        const isExcluded =
          rawClusterIndex === null ||
          excludedSet.has(shot.id);
        const clusterIndex =
          Number.isInteger(rawClusterIndex) &&
          rawClusterIndex >= 0
            ? rawClusterIndex
            : null;
        const isHovered = shot.id === hoveredShotId;
        const isNoise =
          !isExcluded && clusterIndex === null;

        const baseRadius = isHovered
          ? HOVERED_SHOT_RADIUS
          : NORMAL_SHOT_RADIUS;

        const radius = isExcluded
          ? baseRadius * EXCLUDED_SHOT_SCALE
          : baseRadius;

        const actionLabel = isExcluded
          ? 'Вернуть точку в расчёт'
          : 'Исключить точку из расчёта';

        const activate = () => onToggleShot?.(shot.id);

        return (
          <g key={shot.id}>
            <circle
              cx={point.x}
              cy={point.y}
              r={HIT_RADIUS}
              className={styles.shotHitArea}
              role="button"
              tabIndex={0}
              aria-label={actionLabel}
              onClick={activate}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' ||
                  event.key === ' '
                ) {
                  event.preventDefault();
                  activate();
                }
              }}
              onMouseEnter={() => onHoverShot?.(shot.id)}
              onMouseLeave={() => onLeaveShot?.()}
              onFocus={() => onHoverShot?.(shot.id)}
              onBlur={() => onLeaveShot?.()}
            >
              <title>{actionLabel}</title>
            </circle>

            <circle
              cx={point.x}
              cy={point.y}
              r={radius}
              className={[
                styles.shot,
                isHovered ? styles.shotHovered : '',
                isExcluded
                  ? styles.shotExcluded
                  : isNoise
                    ? styles.shotNoise
                    : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                // Исключённая точка — полый контур, шум DBSCAN —
                // серая заливка: два разных состояния не должны
                // выглядеть одинаково.
                fill: isExcluded
                  ? EXCLUDED_FILL
                  : isNoise
                    ? NOISE_FILL
                    : clusterColor(clusterIndex),
                stroke: isExcluded
                  ? EXCLUDED_STROKE
                  : undefined,
              }}
              pointerEvents="none"
            />
          </g>
        );
      })}
    </>
  );
}
