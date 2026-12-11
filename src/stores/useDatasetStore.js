import { create } from 'zustand';
import { parseBallisticsCsv } from '../features/csv/csvParser.js';
import { createMockDataset } from '../features/csv/csvMock.js';
import { useUiStore } from './useUiStore.js';
import { useExcludedShotsStore } from './useExcludedShotsStore.js';

const resetDatasetDependentState = (signature) => {
  // Выбранная мишень, hover и ручные количества кластеров
  // относятся к прошлому файлу и не должны переезжать в новый.
  useUiStore.getState().resetDatasetState();

  // Исключения живут дольше перезагрузки страницы, но только
  // для того же самого датасета: подпись не даёт «чужим»
  // id выстрелов примениться к новому файлу.
  useExcludedShotsStore.getState().syncDataset(signature);
};

// Дешёвая, но стабильная подпись датасета: имя файла, число
// выстрелов и граничные id. При повторной загрузке того же
// shots.csv подпись совпадает и исключения не теряются.
const buildDatasetSignature = (
  parsedDataset,
  fileName,
) => {
  const shots = parsedDataset?.shots ?? [];

  return [
    fileName ?? '',
    shots.length,
    shots[0]?.id ?? '',
    shots[shots.length - 1]?.id ?? '',
  ].join('|');
};

export const useDatasetStore = create((set, get) => ({
  status: 'idle',
  parsedDataset: null,
  error: null,

  loadFromFile: async (file) => {
    if (!file?.name?.toLowerCase().endsWith('.csv')) {
      set({ error: 'Поддерживаются только CSV-файлы.' });
      return;
    }

    set({ status: 'loading', error: null });

    try {
      const text = await file.text();
      const parsedDataset = parseBallisticsCsv(text, file.name);

      if (!parsedDataset.shots.length) {
        set({
          status: get().parsedDataset ? 'ready' : 'error',
          error: 'Файл не содержит валидных измерений.',
        });
        return;
      }

      resetDatasetDependentState(
        buildDatasetSignature(parsedDataset, file.name),
      );

      set({
        status: 'ready',
        parsedDataset,
        error: null,
      });
    } catch {
      set({
        status: get().parsedDataset ? 'ready' : 'error',
        error: 'Не удалось прочитать CSV-файл.',
      });
    }
  },

  loadMock: () => {
    const parsedDataset = createMockDataset();

    resetDatasetDependentState(
      buildDatasetSignature(parsedDataset, 'mock'),
    );

    set({
      status: 'ready',
      parsedDataset,
      error: null,
    });
  },

  loadDefault: async () => {
    const { status } = get();

    if (status === 'loading' || status === 'ready') {
      return;
    }

    set({ status: 'loading', error: null });

    try {
      const response = await fetch('/shots.csv');

      if (!response.ok) {
        throw new Error(
          `Не удалось загрузить shots.csv: ${response.status}`,
        );
      }

      const parsedDataset = parseBallisticsCsv(
        await response.text(),
        'shots.csv',
      );

      resetDatasetDependentState(
        buildDatasetSignature(parsedDataset, 'shots.csv'),
      );

      set({
        status: 'ready',
        parsedDataset,
        error: null,
      });
    } catch (loadError) {
      console.error(loadError);

      set({
        status: 'error',
        parsedDataset: null,
        error:
          'Не удалось загрузить shots.csv по умолчанию.',
      });
    }
  },

  reset: () => {
    // Полный сброс: исключения тоже больше не к чему привязать.
    useUiStore.getState().resetDatasetState();
    useExcludedShotsStore.getState().clearAll();

    set({
      status: 'idle',
      parsedDataset: null,
      error: null,
    });
  },
}));
