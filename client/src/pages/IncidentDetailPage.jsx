import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { addComment, changeIncidentStatus, deleteIncident, getIncident } from '../api/incidents.js';
import CommentForm from '../components/CommentForm.jsx';
import { ErrorBanner, Loading, Notice } from '../components/Feedback.jsx';
import SeverityTag from '../components/SeverityTag.jsx';
import StatusControl from '../components/StatusControl.jsx';
import Timeline from '../components/Timeline.jsx';
import { STATUS_META } from '../constants/incident.js';
import { useCurrentUser } from '../context/CurrentUser.jsx';
import { useApi } from '../hooks/useApi.js';
import { formatAge, formatDateTime, formatDuration, minutesBetween } from '../utils/time.js';
import styles from './IncidentDetailPage.module.css';
import pageStyles from './Page.module.css';

/** Everything about one incident: status workflow, description, timeline and updates. */
export default function IncidentDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { name } = useCurrentUser();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const {
    data: incident,
    error,
    loading,
    reload,
    setData,
  } = useApi((signal) => getIncident(id, { signal }), [id]);

  if (!incident) {
    return (
      <>
        <title>Incident · Incident Tracker</title>
        <Link to="/incidents" className={pageStyles.back}>
          ← All incidents
        </Link>
        {loading && <Loading label="Loading incident…" />}
        {error?.status === 404 ? (
          <p>This incident doesn’t exist. It may have been deleted.</p>
        ) : (
          <ErrorBanner error={error} onRetry={reload} />
        )}
      </>
    );
  }

  // Sent with every change so the timeline shows who did it.
  const author = name.trim() || undefined;

  // Each handler replaces the page data with the updated incident the API returns.
  const handleStatusChange = async ({ status, note }) => {
    setData(await changeIncidentStatus(id, { status, note: note || undefined, author }));
  };

  const handleComment = async (message) => {
    setData(await addComment(id, { message, author }));
  };

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteIncident(id);
      navigate('/incidents', { state: { notice: `Deleted “${incident.title}”.` } });
    } catch (err) {
      setDeleteError(err);
    }
  };

  const isResolved = incident.status === 'resolved';

  return (
    <article className={styles.page}>
      <title>{`${incident.title} · Incident Tracker`}</title>
      <Link to="/incidents" className={pageStyles.back}>
        ← All incidents
      </Link>

      <Notice>{location.state?.notice}</Notice>

      <header className={styles.header}>
        <div className={styles.headerText}>
          <p className="eyebrow">
            Incident <span title={incident.id}>#{incident.id.slice(-6)}</span> · {incident.service}
          </p>
          <h1 className={styles.title}>{incident.title}</h1>
          <p className={styles.byline}>
            <SeverityTag severity={incident.severity} />
            <span>
              Reported by <strong>{incident.reportedBy}</strong>,{' '}
              <time dateTime={incident.createdAt}>{formatDateTime(incident.createdAt)}</time>
            </span>
          </p>
        </div>
        <div className={styles.actions}>
          <Link to={`/incidents/${incident.id}/edit`} className="button">
            Edit
          </Link>
          <button
            type="button"
            className="button button--danger"
            onClick={() => setConfirmingDelete(true)}
            disabled={confirmingDelete}
          >
            Delete
          </button>
        </div>
      </header>

      {confirmingDelete && (
        <div className={styles.confirm} role="alertdialog" aria-labelledby="confirm-text">
          <p id="confirm-text">
            <strong>Delete this incident and its whole timeline?</strong> This can’t be undone.
          </p>
          <div className={styles.confirmButtons}>
            <button type="button" className="button button--danger-solid" onClick={handleDelete}>
              Delete incident
            </button>
            <button type="button" className="button" onClick={() => setConfirmingDelete(false)}>
              Keep it
            </button>
          </div>
          <ErrorBanner error={deleteError} />
        </div>
      )}

      <StatusControl
        status={incident.status}
        visited={incident.timeline.map((entry) => entry.toStatus).filter(Boolean)}
        onChange={handleStatusChange}
      />

      <div className={styles.columns}>
        <div className={styles.main}>
          {isResolved && incident.resolutionNote && (
            <section className={`panel ${styles.resolution}`} aria-labelledby="resolution-heading">
              <h2 id="resolution-heading" className="section-title">
                Resolution
              </h2>
              <p className={styles.prose}>{incident.resolutionNote}</p>
            </section>
          )}

          <section className={`panel ${styles.block}`} aria-labelledby="description-heading">
            <h2 id="description-heading" className="section-title">
              What happened
            </h2>
            <p className={styles.prose}>{incident.description}</p>
          </section>

          <section className={`panel ${styles.block}`} aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="section-title">
              Timeline
            </h2>
            <Timeline entries={incident.timeline} />
            <CommentForm onSubmit={handleComment} />
          </section>
        </div>

        <aside className={`panel ${styles.facts}`} aria-label="Incident details">
          <dl>
            <Fact label="Status">{STATUS_META[incident.status].label}</Fact>
            <Fact label="Severity">
              <SeverityTag severity={incident.severity} />
            </Fact>
            <Fact label="Service">
              <span className="mono">{incident.service}</span>
            </Fact>
            <Fact label="Assignee">
              {incident.assignee ?? <span className="muted">Unassigned</span>}
            </Fact>
            <Fact label="Reported by">{incident.reportedBy}</Fact>
            <Fact label="Opened">{formatDateTime(incident.createdAt)}</Fact>
            {isResolved ? (
              <>
                <Fact label="Resolved">{formatDateTime(incident.resolvedAt)}</Fact>
                <Fact label="Time to resolve">
                  <span className="mono">
                    {formatDuration(minutesBetween(incident.createdAt, incident.resolvedAt))}
                  </span>
                </Fact>
              </>
            ) : (
              <Fact label="Open for">
                <span className="mono">{formatAge(incident.createdAt)}</span>
              </Fact>
            )}
            <Fact label="Last update">{formatDateTime(incident.updatedAt)}</Fact>
          </dl>
        </aside>
      </div>
    </article>
  );
}

function Fact({ label, children }) {
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
