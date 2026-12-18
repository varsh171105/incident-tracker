import { Link, useNavigate, useParams } from 'react-router';
import { getIncident, updateIncident } from '../api/incidents.js';
import { ErrorBanner, Loading } from '../components/Feedback.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import { useCurrentUser } from '../context/CurrentUser.jsx';
import { useApi } from '../hooks/useApi.js';
import styles from './Page.module.css';

export default function EditIncidentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { name } = useCurrentUser();
  const {
    data: incident,
    error,
    loading,
    reload,
  } = useApi((signal) => getIncident(id, { signal }), [id]);

  async function handleSubmit(values) {
    // The API compares with the stored values and only logs fields that changed.
    await updateIncident(id, { ...values, author: name.trim() || undefined });
    navigate(`/incidents/${id}`, { state: { notice: 'Changes saved.' } });
  }

  return (
    <>
      <title>Edit incident · Incident Tracker</title>
      <Link to={`/incidents/${id}`} className={styles.back}>
        ← Back to incident
      </Link>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">Edit incident</p>
          <h1 className={styles.title}>Edit details</h1>
          <p className={styles.intro}>
            Status is changed from the incident page, so every move is recorded on the timeline.
          </p>
        </div>
      </header>

      {loading && !incident && <Loading label="Loading incident…" />}
      {error?.status === 404 ? (
        <p>This incident doesn’t exist. It may have been deleted.</p>
      ) : (
        <ErrorBanner error={error} onRetry={reload} />
      )}

      {incident && (
        <IncidentForm
          mode="edit"
          initialValues={{
            title: incident.title,
            service: incident.service,
            severity: incident.severity,
            description: incident.description,
            assignee: incident.assignee ?? '',
          }}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/incidents/${id}`)}
        />
      )}
    </>
  );
}
