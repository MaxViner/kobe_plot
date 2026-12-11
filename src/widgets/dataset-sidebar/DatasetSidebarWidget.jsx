import { CsvUploader } from '../../components/data/csvuploader/CsvUploader.jsx';
import { DatasetInfoCard } from '../../components/data/datasetinfo/DatasetInfoCard.jsx';
import { TargetList } from '../../components/data/targetlist/TargetList.jsx';
import { Sidebar } from '../../components/layout/Sidebar.jsx';
import styles from './DatasetSidebarWidget.module.scss';

export function DatasetSidebarWidget({
  dataset,
  selectedTargetId,
  hoveredTargetId,
  error,
  onLoadCsv,
  onLoadMock,
  onDownloadTemplate,
  onSelectTarget,
  onHoverTarget,
  onLeaveTarget,
  className,
}) {
  return (
    <Sidebar className={className}>
      <CsvUploader
        onLoadCsv={onLoadCsv}
        onLoadMock={onLoadMock}
        onDownloadTemplate={onDownloadTemplate}
      />

      {error && <p className={styles.error}>{error}</p>}

      <DatasetInfoCard dataset={dataset} />

      {dataset && (
        <TargetList
          targetIds={dataset.targetIds}
          selectedTargetId={selectedTargetId}
          hoveredTargetId={hoveredTargetId}
          onSelect={onSelectTarget}
          onHover={onHoverTarget}
          onLeave={onLeaveTarget}
        />
      )}
    </Sidebar>
  );
}