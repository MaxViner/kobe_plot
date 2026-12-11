import { create } from 'zustand';

export const useUiStore = create((set) => ({
  hoveredShotId: null,
  hoveredTargetId: null,
  clusterCountsByTargetId: {},

  setHoveredShotId: (hoveredShotId) =>
    set({ hoveredShotId }),

  setHoveredTargetId: (hoveredTargetId) =>
    set({ hoveredTargetId }),

  setClusterCount: (targetId, clusterCount) =>
    set((state) => ({
      clusterCountsByTargetId: {
        ...state.clusterCountsByTargetId,
        [targetId]: clusterCount,
      },
    })),

  resetDatasetState: () =>
    set({
      hoveredShotId: null,
      hoveredTargetId: null,
      clusterCountsByTargetId: {},
    }),
}));
