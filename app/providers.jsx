'use client';

import { useEffect } from 'react';
import { useGridSettingsStore } from '@/stores/useGridSettingsStore';
import { useClusteringSettingsStore } from '@/stores/useClusteringSettingsStore';
import { useExcludedShotsStore } from '@/stores/useExcludedShotsStore';
import { useDatasetStore } from '@/stores/useDatasetStore';

export function Providers({ children }) {
  useEffect(() => {
    // persist-сторы создаются с skipHydration, чтобы серверный
    // HTML и первый клиентский рендер совпадали. localStorage
    // подключаем только после монтирования.
    useGridSettingsStore.persist?.rehydrate();
    useClusteringSettingsStore.persist?.rehydrate();
    useExcludedShotsStore.persist?.rehydrate();

    useDatasetStore.getState().loadDefault();
  }, []);

  return children;
}
