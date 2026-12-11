'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/widgets/app-layout/AppLayout.jsx';
import { DatasetGate } from '@/widgets/app-layout/DatasetGate.jsx';
import { DatasetSidebarContainer } from '@/widgets/dataset-sidebar/DatasetSidebarContainer.jsx';
import { useBallisticsDataset } from '@/features/dataset/useBallisticsDataset.js';

export default function TargetIndexPage() {
  const router = useRouter();
  const { dataset, status, error } =
    useBallisticsDataset();

  const firstTargetId = dataset?.targetIds?.[0] ?? null;

  useEffect(() => {
    if (status !== 'ready' || !firstTargetId) {
      return;
    }

    router.replace(
      `/target/${encodeURIComponent(firstTargetId)}`,
    );
  }, [firstTargetId, router, status]);

  return (
    <AppLayout sidebar={<DatasetSidebarContainer />}>
      <DatasetGate
        status={status}
        error={error}
        dataset={dataset}
        emptyMessage="В датасете нет мишеней."
      >
        <div>
          Открываем первую мишень
          {firstTargetId
            ? ` · ${firstTargetId}`
            : ''}
          …
        </div>
      </DatasetGate>
    </AppLayout>
  );
}
