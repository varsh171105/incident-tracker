/**
 * Domain constants for incidents.
 *
 * Everything that describes "what an incident can be" lives here so the
 * Mongoose model, the request validators and the service layer all agree.
 */

/** Severity levels, ordered from most to least urgent (index = rank). */
export const SEVERITIES = ['critical', 'high', 'medium', 'low'];

/**
 * Lifecycle of an incident. The names follow the common status-page
 * convention: a problem is reported, investigated, its cause identified,
 * a fix is monitored, and finally the incident is resolved.
 */
export const STATUSES = ['open', 'investigating', 'identified', 'monitoring', 'resolved'];

/** Every status except "resolved" means someone still has work to do. */
export const ACTIVE_STATUSES = STATUSES.filter((status) => status !== 'resolved');

/**
 * Which status an incident may move to from its current status.
 * Anything not listed here is rejected by the API with 409 Conflict.
 * A resolved incident can be re-opened if the problem comes back.
 */
export const STATUS_TRANSITIONS = Object.freeze({
  open: ['investigating', 'resolved'],
  investigating: ['identified', 'monitoring', 'resolved'],
  identified: ['investigating', 'monitoring', 'resolved'],
  monitoring: ['investigating', 'resolved'],
  resolved: ['open'],
});

/** Kinds of entries recorded on an incident's timeline. */
export const TIMELINE_TYPES = ['created', 'status_change', 'comment', 'updated'];

/** Sort options accepted by GET /api/incidents. */
export const SORT_OPTIONS = Object.freeze({
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  severity: { severityRank: 1, createdAt: -1 },
  updated: { updatedAt: -1 },
});

/** Field length limits shared by the model and the validators. */
export const LIMITS = Object.freeze({
  titleMin: 5,
  titleMax: 120,
  descriptionMin: 10,
  descriptionMax: 5000,
  serviceMax: 60,
  personMax: 80,
  noteMax: 2000,
});

/**
 * @param {string} from current status
 * @param {string} to requested status
 * @returns {boolean} true when the workflow allows moving from `from` to `to`
 */
export function canTransition(from, to) {
  return STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}
