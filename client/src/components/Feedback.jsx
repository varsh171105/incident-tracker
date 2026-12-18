import styles from './Feedback.module.css';

/** Shown when a request fails. Offers a retry when the caller provides one. */
export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className={styles.error} role="alert">
      <p>
        <strong>Something went wrong.</strong> {error.message}
      </p>
      {onRetry && (
        <button type="button" className="button button--small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <p className={styles.loading} role="status">
      {label}
    </p>
  );
}

/** Empty list placeholder with an optional call to action. */
export function EmptyState({ title, children, action }) {
  return (
    <div className={styles.empty}>
      <p className={styles.emptyTitle}>{title}</p>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}

/** Short confirmation message, e.g. after an incident is reported or deleted. */
export function Notice({ children }) {
  if (!children) return null;
  return (
    <p className={styles.notice} role="status">
      {children}
    </p>
  );
}
