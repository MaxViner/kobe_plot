import { useMemo } from 'react';
import { transformDataset } from '../../math/coordinates.js';
import { useDatasetStore } from '../../stores/useDatasetStore.js';
import { useGridSettingsStore } from '../../stores/useGridSettingsStore.js';

/**
 * Превращает разобранный CSV в рабочую модель сцены.
 * Курс захода — часть настроек сетки, поэтому смена слайдера
 * пересобирает координаты без повторного чтения файла.
 */
export function useBallisticsDataset() {
  const status = useDatasetStore((state) => state.status);
  const error = useDatasetStore((state) => state.error);
  const parsedDataset = useDatasetStore(
    (state) => state.parsedDataset,
  );

  const approachCourse = useGridSettingsStore(
    (state) => state.approachCourse,
  );

  const dataset = useMemo(
    () =>
      parsedDataset
        ? transformDataset(parsedDataset, {
            approachCourse,
          })
        : null,
    [parsedDataset, approachCourse],
  );

  const targets = useMemo(
    () =>
      dataset
        ? [...dataset.targetsById.entries()].map(
            ([targetId, shots]) => ({
              targetId,
              shots,
            }),
          )
        : [],
    [dataset],
  );

  return {
    status,
    error,
    parsedDataset,
    dataset,
    targets,
  };
}
