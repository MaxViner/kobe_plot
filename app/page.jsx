'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/widgets/app-layout/AppLayout.jsx';
import { DatasetGate } from '@/widgets/app-layout/DatasetGate.jsx';
import { DatasetSidebarContainer } from '@/widgets/dataset-sidebar/DatasetSidebarContainer.jsx';
import { GlobalSceneView } from '@/components/scenes/global/GlobalSceneView.jsx';
import { useBallisticsDataset } from '@/features/dataset/useBallisticsDataset.js';
import { useClusterResults } from '@/features/clustering/useClusterResults.js';
import {
  GRID_COLUMNS,
  GRID_ROWS,
} from '@/components/scenes/global/hooks/useSceneModel.js';
import { useUiStore } from '@/stores/useUiStore.js';
import { useGridSettingsStore } from '@/stores/useGridSettingsStore.js';
import { useClusteringSettingsStore } from '@/stores/useClusteringSettingsStore.js';
import {
  selectTotalExcludedCount,
  useExcludedShotsStore,
} from '@/stores/useExcludedShotsStore.js';

export default function PanoramaPage() {
  const router = useRouter();
  const { dataset, status, error } = useBallisticsDataset();

  const hoveredTargetId = useUiStore(
    (state) => state.hoveredTargetId,
  );
  const clusterCountsByTargetId = useUiStore(
    (state) => state.clusterCountsByTargetId,
  );

  const gridSettings = useGridSettingsStore();
  const clusteringSettings =
    useClusteringSettingsStore();
  const excludedByTargetId = useExcludedShotsStore(
    (state) => state.excludedByTargetId,
  );
  const excludedCount = useExcludedShotsStore(
    selectTotalExcludedCount,
  );

  const { clusterByShotIdByTargetId } =
    useClusterResults({
      dataset,
      clusteringSettings,
      clusterCountsByTargetId,
      excludedByTargetId,
    });

  const sceneBounds = useMemo(() => {
    const halfWidth =
      ((GRID_COLUMNS - 1) / 2) * gridSettings.dx;
    const halfHeight =
      ((GRID_ROWS - 1) / 2) * gridSettings.dy;

    return {
      minX: -halfWidth,
      maxX: halfWidth,
      minY: -halfHeight,
      maxY: halfHeight,
    };
  }, [gridSettings.dx, gridSettings.dy]);

  const handleSelectTarget = (targetId) => {
    if (!targetId) {
      return;
    }

    router.push(
      `/target/${encodeURIComponent(targetId)}`,
    );
  };

  return (
    <AppLayout sidebar={<DatasetSidebarContainer />}>
      <DatasetGate
        status={status}
        error={error}
        dataset={dataset}
      >
        <GlobalSceneView
          dataset={dataset}
          sceneBounds={sceneBounds}
          selectedTargetId={null}
          hoveredTargetId={hoveredTargetId}
          onSelectTarget={handleSelectTarget}
          gridSettings={gridSettings}
          clusterByShotIdByTargetId={
            clusterByShotIdByTargetId
          }
          excludedCount={excludedCount}
        />
      </DatasetGate>
    </AppLayout>
  );
}
