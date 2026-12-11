import {
  CircleCheck,
  Database,
  TriangleAlert,
} from 'lucide-react';
import { Card, CardHeader, CardTitle } from '../../ui/card/Card.jsx';
import styles from './DatasetInfoCard.module.scss';

const MAX_VISIBLE_ISSUES = 12;

const formatValue = (value) =>
  value === null || value === undefined || value === ''
    ? '—'
    : value;

export function DatasetInfoCard({ dataset }) {
  if (!dataset) {
    return null;
  }

  const metadata = dataset.metadata ?? {};
  const issues = Array.isArray(dataset.issues)
    ? dataset.issues
    : [];

  const visibleIssues = issues.slice(0, MAX_VISIBLE_ISSUES);
  const hiddenIssues = issues.length - visibleIssues.length;

  const metrics = [
    {
      id: 'shots',
      label: 'Точек',
      value: dataset.shots?.length ?? 0,
    },
    {
      id: 'targets',
      label: 'Мишеней',
      value: dataset.targetIds?.length ?? 0,
    },
    {
      id: 'grid',
      label: 'Сетка',
      value: `${formatValue(metadata.gridCols)} × ${formatValue(
        metadata.gridRows,
      )}`,
    },
    {
      id: 'per-target',
      label: 'Выстрелов / мишень',
      value: formatValue(metadata.shotsPerTarget),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle
          icon={
            <Database
              size={16}
              className={styles.icon}
            />
          }
        >
          Параметры датасета
        </CardTitle>
      </CardHeader>

      <dl className={styles.grid}>
        {metrics.map((metric) => (
          <div key={metric.id} className={styles.metric}>
            <dt>{metric.label}</dt>
            <dd>{metric.value}</dd>
          </div>
        ))}
      </dl>

      {dataset.fileName && (
        <p className={styles.file} title={dataset.fileName}>
          {dataset.fileName}
        </p>
      )}

      {issues.length === 0 ? (
        <p className={styles.ok}>
          <CircleCheck size={13} />
          Файл разобран без ошибок
        </p>
      ) : (
        <details className={styles.issues}>
          <summary className={styles.issueSummary}>
            <TriangleAlert size={13} />
            Предупреждений: {issues.length}
          </summary>

          <ul className={styles.issueList}>
            {visibleIssues.map((issue, index) => (
              <li key={`${issue.row}-${index}`}>
                {issue.row
                  ? `Строка ${issue.row}: `
                  : ''}
                {issue.message}
              </li>
            ))}

            {hiddenIssues > 0 && (
              <li className={styles.issueMore}>
                и ещё {hiddenIssues}
              </li>
            )}
          </ul>
        </details>
      )}
    </Card>
  );
}
