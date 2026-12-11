import { Download, FileUp, FlaskConical } from 'lucide-react';
import { Button } from '../../ui/button/Button.jsx';
import { Card, CardHeader, CardTitle } from '../../ui/card/Card.jsx';
import { FileDropzone } from '../../ui/filedropzone/FileDropzone.jsx';
import styles from './CsvUploader.module.scss';

export function CsvUploader({
  onLoadCsv,
  onLoadMock,
  onDownloadTemplate,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle icon={<FileUp size={16} className={styles.icon} />}>
          Источник данных
        </CardTitle>

        <div className={styles.headerActions}>
          <Button
            size="sm"
            variant="ghost"
            onClick={onLoadMock}
            title="Загрузить демонстрационный набор"
          >
            <FlaskConical size={14} />
            Демо
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={onDownloadTemplate}
            title="Скачать CSV-шаблон"
          >
            <Download size={14} />
            Шаблон
          </Button>
        </div>
      </CardHeader>

      <FileDropzone
        title="Перетащите CSV или нажмите для выбора"
        description="target_id, azimuth_deg, range_m; метаданные — # key=value"
        onFile={onLoadCsv}
      />
    </Card>
  );
}