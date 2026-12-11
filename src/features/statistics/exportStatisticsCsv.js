const formatNumber = (value, digits = 3) =>
  typeof value === 'number' && Number.isFinite(value)
    ? value.toFixed(digits)
    : '';

const escapeCell = (value) => {
  const text = String(value ?? '');

  if (
    text.includes(';') ||
    text.includes('"') ||
    text.includes('\n')
  ) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
};

const toCsvRow = (cells) =>
  cells.map(escapeCell).join(';');

const HEADER = [
  'Мишень',
  'Кластер',
  'Точек',
  'Центр X, м',
  'Центр Z, м',
  'СКО X, м',
  'СКО Z, м',
  'CEP50, м',
  'Исключено, шт',
];

export const buildStatisticsCsv = (statistics) => {
  const rows = [toCsvRow(HEADER)];

  (statistics ?? []).forEach((target) => {
    rows.push(
      toCsvRow([
        `Мишень ${target.targetId}`,
        'Все точки',
        target.shotCount,
        formatNumber(target.meanX),
        formatNumber(target.meanZ),
        formatNumber(target.stdDevX),
        formatNumber(target.stdDevZ),
        '',
        target.excludedCount ?? 0,
      ]),
    );

    target.clusters.forEach((cluster) => {
      rows.push(
        toCsvRow([
          `Мишень ${target.targetId}`,
          `Кластер ${cluster.displayIndex + 1}`,
          cluster.memberCount,
          formatNumber(cluster.centroidX),
          formatNumber(cluster.centroidZ),
          formatNumber(cluster.stdX),
          formatNumber(cluster.stdZ),
          formatNumber(cluster.cep50),
          '',
        ]),
      );
    });

    if (target.noiseCount > 0) {
      rows.push(
        toCsvRow([
          `Мишень ${target.targetId}`,
          'Вне кластеров',
          target.noiseCount,
          '',
          '',
          '',
          '',
          '',
          '',
        ]),
      );
    }
  });

  return rows.join('\r\n');
};

export const downloadStatisticsCsv = (
  statistics,
  fileName = 'kobe-statistics.csv',
) => {
  const csv = `\uFEFF${buildStatisticsCsv(statistics)}`;

  const blob = new Blob([csv], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;
  link.click();

  URL.revokeObjectURL(url);
};
