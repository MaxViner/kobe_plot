'use client';

import { useRouter } from 'next/navigation';
import { AppLayout } from '@/widgets/app-layout/AppLayout.jsx';
import { DatasetGate } from '@/widgets/app-layout/DatasetGate.jsx';
import { DatasetSidebarContainer } from '@/widgets/dataset-sidebar/DatasetSidebarContainer.jsx';
import { StatisticsScene } from '@/components/scenes/statistics/StatisticsScene.jsx';
import { useBallisticsDataset } from '@/features/dataset/useBallisticsDataset.js';
import { useClusterResults } from '@/features/clustering/useClusterResults.js';
import { useUiStore } from '@/stores/useUiStore.js';
import { useClusteringSettingsStore } from '@/stores/useClusteringSettingsStore.js';
import { useExcludedShotsStore } from '@/stores/useExcludedShotsStore.js';

export default function StatisticsPage() {
  const router = useRouter();
  const { dataset, status, error, targets } =
    useBallisticsDataset();

  const clusterCountsByTargetId = useUiStore(
    (state) => state.clusterCountsByTargetId,
  );
  const clusteringSettings =
    useClusteringSettingsStore();
  const excludedByTargetId = useExcludedShotsStore(
    (state) => state.excludedByTargetId,
  );

  const { resultsByTargetId } = useClusterResults({
    dataset,
    clusteringSettings,
    clusterCountsByTargetId,
    excludedByTargetId,
  });

  const handleOpenTarget = (targetId) => {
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
        <StatisticsScene
          targets={targets}
          clusterResultsByTargetId={
            resultsByTargetId
          }
          selectedTargetId={null}
          onSelectTarget={handleOpenTarget}
        />
      </DatasetGate>
    </AppLayout>
  );
}
