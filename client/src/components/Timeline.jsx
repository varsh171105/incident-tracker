import { STATUS_META } from '../constants/incident.js';
import { formatDateTime } from '../utils/time.js';
import styles from './Timeline.module.css';

/** One sentence describing what happened in a timeline entry. */
function describe(entry) {
  switch (entry.type) {
    case 'created':
      return 'reported the incident';
    case 'status_change':
      return (
        <>
          moved it from <strong>{STATUS_META[entry.fromStatus]?.label}</strong> to{' '}
          <strong>{STATUS_META[entry.toStatus]?.label}</strong>
        </>
      );
    case 'comment':
      return 'added an update';
    case 'updated':
      return 'edited the incident';
    default:
      return 'made a change';
  }
}

/**
 * The incident's history in the order it happened, like a log.
 * For "created" entries the message is generated, so only the author line is shown.
 */
export default function Timeline({ entries }) {
  return (
    <ol className={styles.timeline}>
      {entries.map((entry) => (
        <li key={entry.id} className={styles.entry} data-type={entry.type} data-to={entry.toStatus}>
          <time className={styles.time} dateTime={entry.createdAt}>
            {formatDateTime(entry.createdAt)}
          </time>
          <span className={styles.marker} aria-hidden="true" />
          <div className={styles.body}>
            <p>
              <strong>{entry.author}</strong> {describe(entry)}
            </p>
            {entry.message && entry.type !== 'created' && (
              <p className={styles.message}>{entry.message}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
