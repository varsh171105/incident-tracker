import { useState } from 'react';
import { LIMITS } from '../constants/incident.js';

/**
 * Adds a free-text update to the timeline.
 * @param {{ onSubmit: (message: string) => Promise<unknown> }} props
 */
export default function CommentForm({ onSubmit }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!message.trim()) {
      setError('Write an update before posting');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSubmit(message.trim());
      setMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="field">
      <label htmlFor="comment" className="field__label">
        Post an update
      </label>
      <textarea
        id="comment"
        className="textarea"
        rows={3}
        maxLength={LIMITS.noteMax}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Findings, actions taken, who was contacted…"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'comment-error' : undefined}
      />
      {error && (
        <p id="comment-error" className="field__error" role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="submit" className="button button--primary" disabled={saving}>
          {saving ? 'Posting…' : 'Post update'}
        </button>
      </div>
    </form>
  );
}
