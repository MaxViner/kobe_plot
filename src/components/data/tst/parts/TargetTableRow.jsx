import { Eye, EyeOff } from 'lucide-react';
import styles from '../TargetShotsTable.module.scss';

const formatAzimuth = (value) => {
  if (value === null || value === undefined) {
    return '—';
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return value;
  }

  return `${Math.round(numericValue)}°`;
};

const formatCoordinate = (value) => {
  if (value === null || value === undefined) {
    return '—';
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return value;
  }

  return numericValue.toFixed(2);
};

export function TargetTableRow({
  shot,
  isHovered,
  isExcluded = false,
  onHoverShot,
  onLeaveShot,
  onToggleShot,
}) {
  const number =
    shot.number ??
    shot.shotNumber ??
    '—';

  const azimuthValue =
    shot.azimuth ??
    shot.azimuthWithCourse ??
    shot.azimuthFormatted ??
    null;

  const rangeValue =
    shot.range ??
    shot.distance ??
    shot.rangeFormatted ??
    null;

  const xValue =
    shot.x ??
    shot.xLocal ??
    shot.xFormatted ??
    shot.xMeters ??
    null;

  const zValue =
    shot.z ??
    shot.zLocal ??
    shot.zFormatted ??
    shot.zMeters ??
    null;

  return (
    <tr
      className={[
        styles.row,
        isHovered ? styles.rowHovered : '',
        isExcluded ? styles.rowExcluded : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onMouseEnter={() => onHoverShot?.(shot.id)}
      onMouseLeave={() => onLeaveShot?.()}
    >
      <td>{number}</td>
      <td>{formatAzimuth(azimuthValue)}</td>
      <td>{formatCoordinate(rangeValue)}</td>
      <td>{formatCoordinate(xValue)}</td>
      <td>{formatCoordinate(zValue)}</td>
      <td className={styles.excludeCell}>
        <button
          type="button"
          className={[
            styles.excludeButton,
            isExcluded
              ? styles.excludeButtonActive
              : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-pressed={isExcluded}
          aria-label={
            isExcluded
              ? 'Вернуть точку в расчёт'
              : 'Исключить точку из расчёта'
          }
          title={
            isExcluded
              ? 'Вернуть точку в расчёт'
              : 'Исключить точку из расчёта'
          }
          onClick={() => onToggleShot?.(shot.id)}
        >
          {isExcluded ? (
            <Eye size={14} />
          ) : (
            <EyeOff size={14} />
          )}
        </button>
      </td>
    </tr>
  );
}
