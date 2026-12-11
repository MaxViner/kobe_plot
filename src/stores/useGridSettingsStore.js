import { create } from 'zustand';
import {
  createJSONStorage,
  persist,
} from 'zustand/middleware';

export const DEFAULT_GRID_SETTINGS = {
  dx: 200,
  dy: 500,
  targetRadius: 50,
  shotRadius: 6,
  approachCourse: 270,
};

export const useGridSettingsStore = create(
  persist(
    (set) => ({
      ...DEFAULT_GRID_SETTINGS,

      updateGridSettings: (nextSettings) =>
        set((state) => ({
          ...state,
          ...nextSettings,
        })),

      resetGridSettings: () =>
        set({ ...DEFAULT_GRID_SETTINGS }),
    }),
    {
      name: 'kobe-grid-settings',
      storage: createJSONStorage(
        () => localStorage,
      ),
      skipHydration: true,
      partialize: (state) => ({
        dx: state.dx,
        dy: state.dy,
        targetRadius: state.targetRadius,
        shotRadius: state.shotRadius,
        approachCourse: state.approachCourse,
      }),
    },
  ),
);
