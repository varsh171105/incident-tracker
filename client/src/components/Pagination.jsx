import styles from './Pagination.module.css';

/** "Page 2 of 4 · 36 incidents" with previous/next buttons. */
export default function Pagination({ page, totalPages, total, onPageChange }) {
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <p className={styles.summary}>
        Page {page} of {totalPages} · {total} {total === 1 ? 'incident' : 'incidents'}
      </p>
      <div className={styles.buttons}>
        <button
          type="button"
          className="button button--small"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </button>
        <button
          type="button"
          className="button button--small"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
