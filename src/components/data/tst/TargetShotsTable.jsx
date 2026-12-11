import { useMemo } from 'react';
import { Card } from '../../ui/card/Card.jsx';
import { useTargetShotsTable } from './hooks/useTargetShotsTable.js';
import { TargetNavigation } from './parts/TargetNavigation.jsx';
import { TargetTableHeader } from './parts/TargetTableHeader.jsx';
import { TargetTableRow } from './parts/TargetTableRow.jsx';
import { TargetTableFooter } from './parts/TargetTableFooter.jsx';
import { clusterColor } from '../../../math/clustering/index.js';
import styles from './TargetShotsTable.module.scss';

export function TargetShotsTable({
  targetId,
  shots,
  targetIds,
  clusters = [],
  clusterByShotId = new Map(),
  excludedShotIds = [],
  includedShotCount,
  hoveredShotId,
  onHoverShot,
  onLeaveShot,
  onToggleShot,
  onClearTarget,
  onSelectTarget,
  onBack,
}) {
  const {
    currentIndex,
    previousTargetId,
    nextTargetId,
    formattedShots,
    canGoPrevious,
    canGoNext,
  } = useTargetShotsTable({
    shots,
    targetIds,
    targetId,
  });

  const excludedShotIdSet = useMemo(
    () => new Set(excludedShotIds),
    [excludedShotIds],
  );

  const includedShots = useMemo(
    () =>
      formattedShots.filter(
        (shot) => !excludedShotIdSet.has(shot.id),
      ),
    [formattedShots, excludedShotIdSet],
  );

  const excludedShots = useMemo(
    () =>
      formattedShots.filter((shot) =>
        excludedShotIdSet.has(shot.id),
      ),
    [formattedShots, excludedShotIdSet],
  );

  const effectiveIncludedCount =
    includedShotCount ?? includedShots.length;

  const clusteredGroups = useMemo(() => {
    const groups = [];

    if (clusters.length === 0) {
      if (includedShots.length > 0) {
        const hasAssignedCluster = includedShots.some(
          (shot) => {
            const clusterIndex = clusterByShotId.get(
              shot.id,
            );

            return (
              Number.isInteger(clusterIndex) &&
              clusterIndex >= 0
            );
          },
        );

        groups.push({
          id: 'single',
          title: hasAssignedCluster
            ? 'Все выстрелы'
            : 'Вне кластеров',
          color: hasAssignedCluster
            ? '#38bdf8'
            : '#64748b',
          shots: includedShots,
          isExcludedGroup: false,
        });
      }
    } else {
      clusters
        .map((cluster, clusterIndex) => ({
          cluster,
          clusterIndex,
        }))
        .filter(
          ({ cluster }) =>
            Number(cluster?.memberCount) > 0,
        )
        .forEach(
          (
            { clusterIndex: labelIndex },
            displayIndex,
          ) => {
            const clusterShots = includedShots.filter(
              (shot) =>
                clusterByShotId.get(shot.id) ===
                labelIndex,
            );

            if (clusterShots.length === 0) {
              return;
            }

            groups.push({
              id: `cluster-${labelIndex}`,
              title: `Кластер ${displayIndex + 1}`,
              color: clusterColor(displayIndex),
              shots: clusterShots,
              isExcludedGroup: false,
            });
          },
        );

      // Шум DBSCAN и точки без метки не должны молча
      // исчезать из инспектора. Исключённые точки сюда
      // не попадают: у них отдельное состояние null.
      const noiseShots = includedShots.filter((shot) => {
        const clusterIndex = clusterByShotId.get(
          shot.id,
        );

        return (
          clusterIndex === undefined ||
          clusterIndex === -1 ||
          !Number.isInteger(clusterIndex)
        );
      });

      if (noiseShots.length > 0) {
        groups.push({
          id: 'noise',
          title: 'Вне кластеров',
          color: '#64748b',
          shots: noiseShots,
          isExcludedGroup: false,
        });
      }
    }

    if (excludedShots.length > 0) {
      groups.push({
        id: 'excluded',
        title: 'Вне расчёта',
        color: '#64748b',
        shots: excludedShots,
        isExcludedGroup: true,
      });
    }

    return groups;
  }, [
    clusters,
    clusterByShotId,
    includedShots,
    excludedShots,
  ]);

  return (
    <Card className={styles.tableCard}>
      <TargetNavigation
        targetId={targetId}
        currentIndex={currentIndex}
        totalCount={targetIds.length}
        previousTargetId={previousTargetId}
        nextTargetId={nextTargetId}
        canGoPrevious={canGoPrevious}
        canGoNext={canGoNext}
        onBack={onBack}
        onSelectTarget={onSelectTarget}
      />

      <TargetTableHeader
        targetId={targetId}
        shotCount={formattedShots.length}
        includedCount={effectiveIncludedCount}
        excludedCount={excludedShots.length}
        onRestoreAll={onClearTarget}
      />

      {clusteredGroups.length === 0 && (
        <p className={styles.empty}>
          Нет точек для отображения.
        </p>
      )}

      <div className={styles.tableScroll}>
        {clusteredGroups.map((group) => (
          <section
            key={group.id}
            className={styles.clusterTableSection}
          >
            <header
              className={styles.clusterTableHeader}
            >
              <span
                className={styles.clusterDot}
                style={{
                  background: group.color,
                }}
              />

              <span>{group.title}</span>

              <span
                className={
                  styles.clusterTableMeta
                }
              >
                {group.shots.length} точек
              </span>
            </header>

            <table className={styles.table}>
              <caption
                className={styles.tableCaption}
              >
                {group.isExcludedGroup
                  ? 'Точки, исключённые из расчёта; их можно вернуть кнопкой с глазом'
                  : 'Полярные и декартовы координаты выстрелов кластера'}
              </caption>

              <thead>
                <tr>
                  <th scope="col">№ в группе</th>
                  <th scope="col">Азимут</th>
                  <th scope="col">Дальность</th>
                  <th scope="col">X</th>
                  <th scope="col">Z</th>
                  <th scope="col">Учёт</th>
                </tr>
              </thead>

              <tbody>
                {group.shots.map(
                  (shot, shotIndex) => (
                    <TargetTableRow
                      key={shot.id}
                      shot={{
                        ...shot,
                        number: shotIndex + 1,
                      }}
                      isHovered={
                        shot.id === hoveredShotId
                      }
                      isExcluded={group.isExcludedGroup}
                      onHoverShot={onHoverShot}
                      onLeaveShot={onLeaveShot}
                      onToggleShot={onToggleShot}
                    />
                  ),
                )}
              </tbody>

              <TargetTableFooter
                shotCount={group.shots.length}
              />
            </table>
          </section>
        ))}
      </div>
    </Card>
  );
}
