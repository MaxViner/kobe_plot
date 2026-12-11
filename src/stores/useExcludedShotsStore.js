import { create } from 'zustand';
import {
  createJSONStorage,
  persist,
} from 'zustand/middleware';

export const EMPTY_EXCLUDED_SHOT_IDS = [];

const withoutShot = (shotIds, shotId) =>
  shotIds.filter((id) => id !== shotId);

export const useExcludedShotsStore = create(
  persist(
    (set) => ({
      // { [targetId]: string[] } — в JSON не бывает Set,
      // поэтому храним стабильные id выстрелов массивом.
      excludedByTargetId: {},

      // Подпись датасета, к которому относятся исключения.
      // Позволяет пережить перезагрузку shots.csv, но не
      // переносить исключения на другой файл.
      datasetSignature: null,

      syncDataset: (signature) =>
        set((state) => {
          if (
            !signature ||
            state.datasetSignature === signature
          ) {
            return state;
          }

          return {
            datasetSignature: signature,
            excludedByTargetId: {},
          };
        }),

      toggleShot: (targetId, shotId) =>
        set((state) => {
          if (!targetId || !shotId) {
            return state;
          }

          const current =
            state.excludedByTargetId[targetId] ?? [];

          const nextShotIds = current.includes(shotId)
            ? withoutShot(current, shotId)
            : [...current, shotId];

          const nextByTarget = {
            ...state.excludedByTargetId,
          };

          if (nextShotIds.length === 0) {
            delete nextByTarget[targetId];
          } else {
            nextByTarget[targetId] = nextShotIds;
          }

          return { excludedByTargetId: nextByTarget };
        }),

      clearTarget: (targetId) =>
        set((state) => {
          if (!state.excludedByTargetId[targetId]) {
            return state;
          }

          const nextByTarget = {
            ...state.excludedByTargetId,
          };

          delete nextByTarget[targetId];

          return { excludedByTargetId: nextByTarget };
        }),

      clearAll: () => set({ excludedByTargetId: {} }),
    }),
    {
      name: 'kobe-excluded-shots',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        excludedByTargetId: state.excludedByTargetId,
        datasetSignature: state.datasetSignature,
      }),
    },
  ),
);

export const selectExcludedShotIds = (targetId) => (state) =>
  state.excludedByTargetId[targetId] ??
  EMPTY_EXCLUDED_SHOT_IDS;

export const selectExcludedCount = (targetId) => (state) =>
  (state.excludedByTargetId[targetId] ?? []).length;

export const selectTotalExcludedCount = (state) =>
  Object.values(state.excludedByTargetId).reduce(
    (total, shotIds) => total + shotIds.length,
    0,
  );

export const isShotExcluded = (
  state,
  targetId,
  shotId,
) =>
  (state.excludedByTargetId[targetId] ?? []).includes(
    shotId,
  );
