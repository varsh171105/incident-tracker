import { STATUSES, STATUS_META } from '../constants/incident.js';
import styles from './StatusRail.module.css';

/** Hint under a stop, by its state; other states show the status description. */
const HINTS = { current: 'Current status', done: 'Done', skipped: 'Skipped' };

/**
 * The incident lifecycle drawn as a track:
 *   Open → Investigating → Identified → Monitoring → Resolved
 *
 * - `compact` (lists, cards): five small segments filled up to the current status.
 * - full (detail page): every stop is labelled. Stops listed in `allowed`
 *   become buttons, so the rail itself is the control for changing status and
 *   only shows moves the workflow permits. Earlier stops the incident never
 *   reached (not in `visited`) are marked "Skipped".
 */
export default function StatusRail({
  status,
  compact = false,
  allowed = [],
  visited,
  selected,
  onSelect,
}) {
  const currentIndex = STATUSES.indexOf(status);
  const isResolved = status === 'resolved';

  if (compact) {
    return (
      <span
        className={styles.compact}
        data-resolved={isResolved}
        role="img"
        aria-label={`Status: ${STATUS_META[status].label} (step ${currentIndex + 1} of ${STATUSES.length})`}
      >
        <span className={styles.segments} aria-hidden="true">
          {STATUSES.map((step, index) => (
            <i
              key={step}
              data-state={
                index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'ahead'
              }
            />
          ))}
        </span>
        <span className={styles.compactLabel}>{STATUS_META[status].label}</span>
      </span>
    );
  }

  // How much of the track is filled, from 0 (open) to 1 (resolved).
  const fill = currentIndex / (STATUSES.length - 1);

  return (
    <ol
      className={styles.rail}
      data-resolved={isResolved}
      style={{ '--fill': fill }}
      aria-label="Incident lifecycle"
    >
      {STATUSES.map((step, index) => {
        const meta = STATUS_META[step];
        const canMove = allowed.includes(step) && Boolean(onSelect);
        let state = index < currentIndex ? 'done' : 'ahead';
        if (index === currentIndex) state = 'current';
        else if (canMove) state = 'next';
        else if (state === 'done' && visited && !visited.includes(step)) state = 'skipped';

        return (
          <li
            key={step}
            className={styles.stop}
            data-state={state}
            data-selected={selected === step}
          >
            {canMove ? (
              <button
                type="button"
                className={styles.stopButton}
                onClick={() => onSelect(step)}
                aria-pressed={selected === step}
              >
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.label}>{meta.label}</span>
                <span className={styles.action}>
                  {isResolved ? 'Re-open' : step === 'resolved' ? 'Resolve' : 'Move here'}
                </span>
              </button>
            ) : (
              <div
                className={styles.stopStatic}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                <span className={styles.dot} aria-hidden="true" />
                <span className={styles.label}>{meta.label}</span>
                <span className={styles.hint}>{HINTS[state] ?? meta.hint}</span>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
