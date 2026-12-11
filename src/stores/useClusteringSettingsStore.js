import { create } from 'zustand';
import {
  createJSONStorage,
  persist,
} from 'zustand/middleware';

export const DEFAULT_CLUSTERING_SETTINGS = {
  clusteringAlgorithm: 'capacity-kmeans',
  maxClusterSize: 24,
  dbscanEpsilon: 20,
  dbscanMinSamples: 3,
};

export const useClusteringSettingsStore = create(
  persist(
    (set) => ({
      ...DEFAULT_CLUSTERING_SETTINGS,

      updateClusteringSettings: (nextSettings) =>
        set((state) => ({
          ...state,
          ...nextSettings,
        })),

      resetClusteringSettings: () =>
        set({ ...DEFAULT_CLUSTERING_SETTINGS }),
    }),
    {
      name: 'kobe-clustering-settings',
      storage: createJSONStorage(
        () => localStorage,
      ),
      skipHydration: true,
      partialize: (state) => ({
        clusteringAlgorithm:
          state.clusteringAlgorithm,
        maxClusterSize: state.maxClusterSize,
        dbscanEpsilon: state.dbscanEpsilon,
        dbscanMinSamples: state.dbscanMinSamples,
      }),
    },
  ),
);
