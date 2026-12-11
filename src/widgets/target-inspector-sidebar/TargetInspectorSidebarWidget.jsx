import { TargetShotsTable } from '../../components/data/tst/TargetShotsTable.jsx';
import { Sidebar } from '../../components/layout/Sidebar.jsx';

export function TargetInspectorSidebarWidget({
  targetId,
  shots,
  targetIds,
  clusterResult = null,
  clusterByShotId = new Map(),
  excludedShotIds = [],
  hoveredShotId,
  onHoverShot,
  onLeaveShot,
  onToggleShot,
  onClearTarget,
  onSelectTarget,
  onBack,
  className,
}) {
  return (
    <Sidebar className={className}>
      <TargetShotsTable
        targetId={targetId}
        shots={shots}
        targetIds={targetIds}
        clusters={clusterResult?.clusters ?? []}
        clusterByShotId={clusterByShotId}
        excludedShotIds={excludedShotIds}
        includedShotCount={
          clusterResult?.includedShotCount
        }
        hoveredShotId={hoveredShotId}
        onHoverShot={onHoverShot}
        onLeaveShot={onLeaveShot}
        onToggleShot={onToggleShot}
        onClearTarget={onClearTarget}
        onSelectTarget={onSelectTarget}
        onBack={onBack}
      />
    </Sidebar>
  );
}
