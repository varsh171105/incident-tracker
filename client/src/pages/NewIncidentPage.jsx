import { useNavigate } from 'react-router';
import { createIncident } from '../api/incidents.js';
import IncidentForm from '../components/IncidentForm.jsx';
import { useCurrentUser } from '../context/CurrentUser.jsx';
import styles from './Page.module.css';

export default function NewIncidentPage() {
  const navigate = useNavigate();
  const { name } = useCurrentUser();

  async function handleSubmit(values) {
    const incident = await createIncident(values);
    navigate(`/incidents/${incident.id}`, {
      state: { notice: 'Incident reported. It now shows on the dashboard.' },
    });
  }

  return (
    <>
      <title>Report incident · Incident Tracker</title>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">New incident</p>
          <h1 className={styles.title}>Report an incident</h1>
          <p className={styles.intro}>
            Describe what is broken and how bad it is. The incident starts as <strong>Open</strong>{' '}
            and appears on the dashboard until it is resolved.
          </p>
        </div>
      </header>
      <IncidentForm
        mode="create"
        initialValues={{ reportedBy: name }}
        onSubmit={handleSubmit}
        onCancel={() => navigate(-1)}
      />
    </>
  );
}
