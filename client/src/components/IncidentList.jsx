import { Link } from 'react-router';
import { formatAge, formatDuration, minutesBetween } from '../utils/time.js';
import styles from './IncidentList.module.css';
import SeverityTag from './SeverityTag.jsx';
import StatusRail from './StatusRail.jsx';

/**
 * Incident rows for the list page. The title is the link; it stretches over
 * the whole row so any part of the row can be clicked.
 */
export default function IncidentList({ incidents }) {
  return (
    <div className={`panel ${styles.list}`}>
      <div className={styles.head} aria-hidden="true">
        <span>Incident</span>
        <span>Status</span>
        <span>Assignee</span>
        <span>Time open</span>
      </div>
      <ul className={styles.rows}>
        {incidents.map((incident) => (
          <li key={incident.id} className={styles.row} data-severity={incident.severity}>
            <div className={styles.main}>
              <SeverityTag severity={incident.severity} compact />
              <div className={styles.titleBlock}>
                <Link to={`/incidents/${incident.id}`} className={styles.title}>
                  {incident.title}
                </Link>
                <span className={styles.meta}>
                  <span className="mono">{incident.service}</span> · reported by{' '}
                  {incident.reportedBy}
                </span>
              </div>
            </div>
            <StatusRail status={incident.status} compact />
            <span className={incident.assignee ? styles.assignee : `${styles.assignee} muted`}>
              {incident.assignee ?? 'Unassigned'}
            </span>
            <Age incident={incident} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** How long the incident has been open; for resolved ones, how long it was open (time to resolve). */
function Age({ incident }) {
  if (incident.resolvedAt) {
    return (
      <span className={styles.age} title="Time to resolve">
        <span className="visually-hidden">Resolved in </span>
        {formatDuration(minutesBetween(incident.createdAt, incident.resolvedAt))}
      </span>
    );
  }
  return (
    <span className={styles.age} title="Open for">
      <span className="visually-hidden">Open for </span>
      {formatAge(incident.createdAt)}
    </span>
  );
}
