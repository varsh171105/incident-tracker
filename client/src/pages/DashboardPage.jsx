import { Link } from 'react-router';
import { getIncidentStats, listIncidents } from '../api/incidents.js';
import { EmptyState, ErrorBanner, Loading } from '../components/Feedback.jsx';
import SeverityTag from '../components/SeverityTag.jsx';
import { ACTIVE_STATUSES, SEVERITIES, SEVERITY_META, STATUS_META } from '../constants/incident.js';
import { useApi } from '../hooks/useApi.js';
import { formatAge, formatDuration, minutesBetween } from '../utils/time.js';
import styles from './DashboardPage.module.css';

/**
 * "What is broken right now?" — a headline built from live numbers, the
 * active incidents laid out by lifecycle stage, and the latest resolutions.
 */
export default function DashboardPage() {
  const { data, error, loading, reload } = useApi(async (signal) => {
    // Three independent requests, sent in parallel.
    const [stats, active, resolved] = await Promise.all([
      getIncidentStats({ signal }),
      listIncidents({ status: 'active', sort: 'severity', limit: 100 }, { signal }),
      listIncidents({ status: 'resolved', sort: 'updated', limit: 4 }, { signal }),
    ]);
    return { stats, active: active.data, resolved: resolved.data };
  }, []);

  if (!data) {
    return (
      <>
        <title>Dashboard · Incident Tracker</title>
        {loading ? (
          <Loading label="Loading dashboard…" />
        ) : (
          <ErrorBanner error={error} onRetry={reload} />
        )}
      </>
    );
  }

  const { stats, active, resolved } = data;

  return (
    <div className={styles.page}>
      <title>Dashboard · Incident Tracker</title>
      <ErrorBanner error={error} onRetry={reload} />

      <section className={styles.hero} aria-labelledby="headline">
        <p className="eyebrow">Right now</p>
        <Headline id="headline" active={stats.active} critical={stats.activeBySeverity.critical} />
        <dl className={styles.facts}>
          <div>
            <dt>Mean time to resolve</dt>
            <dd>{formatDuration(stats.meanTimeToResolveMinutes)}</dd>
          </div>
          <div>
            <dt>Resolved</dt>
            <dd>{stats.resolved}</dd>
          </div>
          <div>
            <dt>Logged in total</dt>
            <dd>{stats.total}</dd>
          </div>
        </dl>
        {stats.active > 0 && <SeverityBar counts={stats.activeBySeverity} total={stats.active} />}
      </section>

      <section aria-labelledby="board-heading">
        <div className={styles.sectionHead}>
          <h2 id="board-heading" className="section-title">
            Active incidents by stage
          </h2>
          <Link to="/incidents?status=active">See all active</Link>
        </div>
        {stats.active === 0 ? (
          <EmptyState
            title="Nothing is broken right now."
            action={
              <Link to="/incidents/new" className="button button--primary">
                Report incident
              </Link>
            }
          >
            When something breaks, report it here so the team can track it to resolution.
          </EmptyState>
        ) : (
          <Board incidents={active} />
        )}
      </section>

      {resolved.length > 0 && (
        <section aria-labelledby="resolved-heading">
          <div className={styles.sectionHead}>
            <h2 id="resolved-heading" className="section-title">
              Recently resolved
            </h2>
            <Link to="/incidents?status=resolved">See all resolved</Link>
          </div>
          <ul className={styles.resolvedList}>
            {resolved.map((incident) => (
              <li key={incident.id} className={`panel ${styles.resolvedItem}`}>
                <div className={styles.resolvedTop}>
                  <SeverityTag severity={incident.severity} compact />
                  <span className={styles.resolvedIn}>
                    Resolved in{' '}
                    {formatDuration(minutesBetween(incident.createdAt, incident.resolvedAt))}
                  </span>
                </div>
                <Link to={`/incidents/${incident.id}`} className={styles.cardTitle}>
                  {incident.title}
                </Link>
                {incident.resolutionNote && (
                  <p className={styles.note}>{incident.resolutionNote}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Headline({ id, active, critical }) {
  if (active === 0) {
    return (
      <h1 id={id} className={styles.headline}>
        All clear. <span className={styles.quiet}>No open incidents.</span>
      </h1>
    );
  }
  return (
    <h1 id={id} className={styles.headline}>
      {active} {active === 1 ? 'incident needs' : 'incidents need'} attention.{' '}
      {critical > 0 ? (
        <span className={styles.critical}>
          {critical} {critical === 1 ? 'is' : 'are'} critical.
        </span>
      ) : (
        <span className={styles.quiet}>None are critical.</span>
      )}
    </h1>
  );
}

/** One stacked bar showing how the active incidents split by severity. */
function SeverityBar({ counts, total }) {
  return (
    <div className={styles.severity}>
      <div className={styles.bar} role="img" aria-label={describeCounts(counts)}>
        {SEVERITIES.filter((severity) => counts[severity] > 0).map((severity) => (
          <span
            key={severity}
            data-severity={severity}
            style={{ flexGrow: counts[severity] / total }}
          />
        ))}
      </div>
      <ul className={styles.legend} aria-hidden="true">
        {SEVERITIES.map((severity) => (
          <li key={severity} data-severity={severity} data-empty={counts[severity] === 0}>
            <span className="mono">{SEVERITY_META[severity].code}</span>{' '}
            {SEVERITY_META[severity].label} <strong>{counts[severity]}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function describeCounts(counts) {
  return `Active incidents by severity: ${SEVERITIES.map(
    (severity) => `${counts[severity]} ${SEVERITY_META[severity].label.toLowerCase()}`,
  ).join(', ')}`;
}

/** Active incidents in one column per lifecycle stage (they arrive sorted by severity). */
function Board({ incidents }) {
  return (
    <div className={styles.board}>
      {ACTIVE_STATUSES.map((status) => {
        const inColumn = incidents.filter((incident) => incident.status === status);
        return (
          <section key={status} className={styles.column} aria-labelledby={`column-${status}`}>
            <h3 id={`column-${status}`} className={styles.columnHead}>
              <span>{STATUS_META[status].label}</span>
              <span className={styles.count}>{inColumn.length}</span>
            </h3>
            {inColumn.length === 0 ? (
              <p className={styles.columnEmpty}>None</p>
            ) : (
              <ul className={styles.cards}>
                {inColumn.map((incident) => (
                  <li key={incident.id} className={styles.card} data-severity={incident.severity}>
                    <SeverityTag severity={incident.severity} compact />
                    <Link to={`/incidents/${incident.id}`} className={styles.cardTitle}>
                      {incident.title}
                    </Link>
                    <p className={styles.cardMeta}>
                      <span className="mono">{incident.service}</span>
                    </p>
                    <p className={styles.cardFoot}>
                      <span>{incident.assignee ?? 'Unassigned'}</span>
                      <span className="mono" title="Open for">
                        {formatAge(incident.createdAt)}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
