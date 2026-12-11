// Мягкая, но контрастная палитра: точки и кластеры
// остаются различимыми на тёмном фоне и не «слепят».
export const CLUSTER_COLORS = [
  '#7dd3fc',
  '#f9a8d4',
  '#bef264',
  '#fcd34d',
  '#c4b5fd',
  '#fda4af',
  '#6ee7b7',
  '#93c5fd',
  '#fdba74',
  '#67e8f9',
  '#e9d5ff',
  '#a7f3d0',
];

export const MAX_ITERATIONS = 100;
export const CONVERGENCE_TOLERANCE = 1e-6;

export const clusterColor = (clusterIndex) =>
  CLUSTER_COLORS[
    Math.abs(Math.trunc(Number(clusterIndex) || 0)) %
      CLUSTER_COLORS.length
  ];
