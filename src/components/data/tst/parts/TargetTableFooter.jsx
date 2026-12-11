import styles from '../TargetShotsTable.module.scss';

export function TargetTableFooter({ shotCount }) {
  return (
    <tfoot className={styles.tableFooter}>
      <tr>
        <td colSpan={6}>
          Всего выстрелов в группе: {shotCount}
        </td>
      </tr>
    </tfoot>
  );
}
