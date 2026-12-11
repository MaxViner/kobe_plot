'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { DatasetSidebarWidget } from './DatasetSidebarWidget.jsx';
import { useBallisticsDataset } from '../../features/dataset/useBallisticsDataset.js';
import { downloadCsvTemplate } from '../../features/csv/csvMock.js';
import { useDatasetStore } from '../../stores/useDatasetStore.js';
import { useUiStore } from '../../stores/useUiStore.js';

export function DatasetSidebarContainer({
  selectedTargetId = null,
  className,
}) {
  const router = useRouter();
  const { dataset } = useBallisticsDataset();

  const error = useDatasetStore((state) => state.error);
  const loadFromFile = useDatasetStore(
    (state) => state.loadFromFile,
  );
  const loadMock = useDatasetStore(
    (state) => state.loadMock,
  );

  const hoveredTargetId = useUiStore(
    (state) => state.hoveredTargetId,
  );
  const setHoveredTargetId = useUiStore(
    (state) => state.setHoveredTargetId,
  );

  const handleLoadCsv = useCallback(
    (file) => loadFromFile(file),
    [loadFromFile],
  );

  const handleDownloadTemplate = useCallback(
    () => downloadCsvTemplate(),
    [],
  );

  const handleSelectTarget = useCallback(
    (targetId) => {
      if (!targetId) {
        return;
      }

      router.push(
        `/target/${encodeURIComponent(targetId)}`,
      );
    },
    [router],
  );

  return (
    <DatasetSidebarWidget
      className={className}
      dataset={dataset}
      selectedTargetId={selectedTargetId}
      hoveredTargetId={hoveredTargetId}
      error={error}
      onLoadCsv={handleLoadCsv}
      onLoadMock={loadMock}
      onDownloadTemplate={handleDownloadTemplate}
      onSelectTarget={handleSelectTarget}
      onHoverTarget={setHoveredTargetId}
      onLeaveTarget={() => setHoveredTargetId(null)}
    />
  );
}
