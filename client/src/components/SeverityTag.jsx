import { SEVERITY_META } from '../constants/incident.js';
import styles from './SeverityTag.module.css';

/** "SEV1 Critical" label, coloured by severity. */
export default function SeverityTag({ severity, compact = false }) {
  const meta = SEVERITY_META[severity];
  if (!meta) return null;

  return (
    <span className={styles.tag} data-severity={severity} title={meta.hint}>
      <span className={styles.code}>{meta.code}</span>
      {compact ? <span className="visually-hidden">{meta.label}</span> : <span>{meta.label}</span>}
    </span>
  );
}
