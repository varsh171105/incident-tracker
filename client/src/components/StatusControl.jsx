import { useState } from 'react';
import { LIMITS, STATUS_META, STATUS_TRANSITIONS } from '../constants/incident.js';
import styles from './StatusControl.module.css';
import StatusRail from './StatusRail.jsx';

/**
 * Lets the user move an incident to its next status.
 * Picking a stop on the rail opens a short form for an optional note
 * (required when resolving). `onChange` should return a promise; if it
 * rejects, the error message is shown and the form stays open.
 *
 * @param {{
 *   status: string,
 *   visited?: string[],
 *   onChange: (change: { status: string, note: string }) => Promise<unknown>,
 * }} props
 */
export default function StatusControl({ status, visited, onChange }) {
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const resolving = target === 'resolved';
  const reopening = status === 'resolved';

  function select(next) {
    setTarget(next === target ? null : next); // clicking the same stop again closes the form
    setError('');
  }

  function cancel() {
    setTarget(null);
    setNote('');
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    if (resolving && !note.trim()) {
      setError('Add a resolution note: what fixed it?');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onChange({ status: target, note: note.trim() });
      cancel();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  let submitLabel = `Move to ${STATUS_META[target]?.label ?? ''}`;
  if (resolving) submitLabel = 'Resolve incident';
  if (reopening) submitLabel = 'Re-open incident';

  return (
    <section className={`panel ${styles.control}`} aria-labelledby="status-heading">
      <div className={styles.heading}>
        <h2 id="status-heading" className="section-title">
          Status
        </h2>
        {!target && (
          <p className="muted">
            {reopening
              ? 'Problem back? Re-open the incident.'
              : 'Pick the next step on the rail to update the status.'}
          </p>
        )}
      </div>

      <StatusRail
        status={status}
        allowed={STATUS_TRANSITIONS[status]}
        visited={visited}
        selected={target}
        onSelect={select}
      />

      {target && (
        <form className={styles.form} onSubmit={submit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="status-note">
              {resolving ? 'Resolution note' : 'Note'}{' '}
              <span className="muted">{resolving ? '(required)' : '(optional)'}</span>
            </label>
            <textarea
              id="status-note"
              className="textarea"
              rows={3}
              maxLength={LIMITS.noteMax}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={
                resolving
                  ? 'What was the cause and what fixed it?'
                  : 'What changed? This goes on the timeline.'
              }
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'status-error' : undefined}
              autoFocus
            />
            {error && (
              <p id="status-error" className="field__error" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className={styles.buttons}>
            <button type="submit" className="button button--primary" disabled={saving}>
              {saving ? 'Saving…' : submitLabel}
            </button>
            <button type="button" className="button" onClick={cancel} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
