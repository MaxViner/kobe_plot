'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  notFound,
  useParams,
  useRouter,
} from 'next/navigation';
import { AppLayout } from '@/widgets/app-layout/AppLayout.jsx';
import { DatasetGate } from '@/widgets/app-layout/DatasetGate.jsx';
import { DatasetSidebarContainer } from '@/widgets/dataset-sidebar/DatasetSidebarContainer.jsx';
import { TargetInspectorSidebarWidget } from '@/widgets/target-inspector-sidebar/TargetInspectorSidebarWidget.jsx';
import { TargetDetailView } from '@/components/scenes/target/TargetDetailView.jsx';
import { useBallisticsDataset } from '@/features/dataset/useBallisticsDataset.js';
import { useClusterResults } from '@/features/clustering/useClusterResults.js';
import {
  resolveMaxClusterSize,
} from '@/math/clustering/computeClusterResults.js';
import { useUiStore } from '@/stores/useUiStore.js';
import { useGridSettingsStore } from '@/stores/useGridSettingsStore.js';
import { useClusteringSettingsStore } from '@/stores/useClusteringSettingsStore.js';
import {
  EMPTY_EXCLUDED_SHOT_IDS,
  useExcludedShotsStore,
} from '@/stores/useExcludedShotsStore.js';

const EMPTY_MAP = new Map();

export default function TargetPage() {
  const router = useRouter();
  const params = useParams();

  const rawTargetId = params?.targetId;
  const targetId = Array.isArray(rawTargetId)
    ? rawTargetId[0]
    : rawTargetId;

  const { dataset, status, error } = useBallisticsDataset();

  const hoveredShotId = useUiStore(
    (state) => state.hoveredShotId,
  );
  const setHoveredShotId = useUiStore(
    (state) => state.setHoveredShotId,
  );
  const clusterCountsByTargetId = useUiStore(
    (state) => state.clusterCountsByTargetId,
  );
  const setClusterCount = useUiStore(
    (state) => state.setClusterCount,
  );

  const clusteringSettings =
    useClusteringSettingsStore();
  const targetRadius = useGridSettingsStore(
    (state) => state.targetRadius,
  );
  const excludedByTargetId = useExcludedShotsStore(
    (state) => state.excludedByTargetId,
  );
  const excludedShotIds = useExcludedShotsStore(
    (state) =>
      state.excludedByTargetId[targetId] ??
      EMPTY_EXCLUDED_SHOT_IDS,
  );
  const toggleShot = useExcludedShotsStore(
    (state) => state.toggleShot,
  );
  const clearTarget = useExcludedShotsStore(
    (state) => state.clearTarget,
  );

  const {
    resultsByTargetId,
    clusterByShotIdByTargetId,
  } = useClusterResults({
    dataset,
    clusteringSettings,
    clusterCountsByTargetId,
    excludedByTargetId,
  });

  const shots = useMemo(
    () =>
      dataset?.targetsById.get(targetId) ?? [],
    [dataset, targetId],
  );

  const clusterResult =
    resultsByTargetId.get(targetId) ?? null;

  const clusterByShotId =
    clusterByShotIdByTargetId.get(targetId) ??
    EMPTY_MAP;

  const includedShotCount =
    clusterResult?.includedShotCount ??
    Math.max(0, shots.length - excludedShotIds.length);

  const safeMaxClusterSize = resolveMaxClusterSize(
    clusteringSettings.maxClusterSize,
  );

  const minClusterCount = Math.max(
    1,
    Math.ceil(
      Math.max(includedShotCount, 1) /
        safeMaxClusterSize,
    ),
  );

  const maxClusterCount = Math.max(
    1,
    includedShotCount,
  );

  const clusterCount = Math.min(
    Math.max(
      clusterCountsByTargetId[targetId] ??
        minClusterCount,
      minClusterCount,
    ),
    maxClusterCount,
  );

  if (
    status === 'ready' &&
    dataset &&
    !dataset.targetsById.has(targetId)
  ) {
    notFound();
  }

  const handleSelectTarget = (nextTargetId) => {
    if (!nextTargetId) {
      return;
    }

    router.push(
      `/target/${encodeURIComponent(nextTargetId)}`,
    );
  };

  const handleBack = () => router.push('/');

  const handleToggleShot = (shotId) => {
    toggleShot(targetId, shotId);
  };

  const handleClusterCountChange = (
    nextClusterCount,
  ) => {
    setClusterCount(targetId, nextClusterCount);
  };

  const hasTarget =
    Boolean(dataset) && shots.length > 0;

  return (
    <AppLayout
      sidebar={
        hasTarget ? (
          <TargetInspectorSidebarWidget
            targetId={targetId}
            shots={shots}
            targetIds={dataset.targetIds}
            clusterResult={clusterResult}
            clusterByShotId={clusterByShotId}
            excludedShotIds={excludedShotIds}
            hoveredShotId={hoveredShotId}
            onHoverShot={setHoveredShotId}
            onLeaveShot={() =>
              setHoveredShotId(null)
            }
            onToggleShot={handleToggleShot}
            onClearTarget={() =>
              clearTarget(targetId)
            }
            onSelectTarget={handleSelectTarget}
            onBack={handleBack}
          />
        ) : (
          <DatasetSidebarContainer />
        )
      }
    >
      <DatasetGate
        status={status}
        error={error}
        dataset={dataset}
        emptyMessage={
          status === 'ready'
            ? 'В датасете нет мишеней.'
            : undefined
        }
      >
        {hasTarget ? (
          <TargetDetailView
            dataset={dataset}
            targetId={targetId}
            clusterCount={clusterCount}
            minClusterCount={minClusterCount}
            maxClusterCount={maxClusterCount}
            clusteringAlgorithm={
              clusteringSettings.clusteringAlgorithm
            }
            clusterResult={clusterResult}
            clusterByShotId={clusterByShotId}
            excludedShotIds={excludedShotIds}
            hoveredShotId={hoveredShotId}
            onClusterCountChange={
              handleClusterCountChange
            }
            targetRadius={targetRadius}
            onHoverShot={setHoveredShotId}
            onLeaveShot={() =>
              setHoveredShotId(null)
            }
            onToggleShot={handleToggleShot}
          />
        ) : (
          <div>
            <p>Мишень не найдена.</p>
            <Link href="/">Вернуться на панораму</Link>
          </div>
        )}
      </DatasetGate>
    </AppLayout>
  );
}
