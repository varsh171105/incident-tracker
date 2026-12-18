/**
 * Incident vocabulary used by the UI.
 * Keep STATUSES, SEVERITIES, STATUS_TRANSITIONS and LIMITS in sync with
 * server/src/constants/incident.js — the server is the source of truth and
 * rejects anything these rules would not allow.
 */

export const SEVERITIES = ['critical', 'high', 'medium', 'low'];

export const SEVERITY_META = {
  critical: { code: 'SEV1', label: 'Critical', hint: 'Core feature down for many users' },
  high: { code: 'SEV2', label: 'High', hint: 'Major feature broken or badly degraded' },
  medium: { code: 'SEV3', label: 'Medium', hint: 'Partial impact, a workaround exists' },
  low: { code: 'SEV4', label: 'Low', hint: 'Minor issue, nothing urgent' },
};

export const STATUSES = ['open', 'investigating', 'identified', 'monitoring', 'resolved'];
export const ACTIVE_STATUSES = STATUSES.filter((status) => status !== 'resolved');

export const STATUS_META = {
  open: { label: 'Open', hint: 'Reported, not picked up yet' },
  investigating: { label: 'Investigating', hint: 'Looking for the cause' },
  identified: { label: 'Identified', hint: 'Cause found, fix in progress' },
  monitoring: { label: 'Monitoring', hint: 'Fix applied, watching it' },
  resolved: { label: 'Resolved', hint: 'Fixed and closed' },
};

export const STATUS_TRANSITIONS = {
  open: ['investigating', 'resolved'],
  investigating: ['identified', 'monitoring', 'resolved'],
  identified: ['investigating', 'monitoring', 'resolved'],
  monitoring: ['investigating', 'resolved'],
  resolved: ['open'],
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'severity', label: 'Most severe first' },
  { value: 'updated', label: 'Recently updated' },
];

export const LIMITS = {
  titleMin: 5,
  titleMax: 120,
  descriptionMin: 10,
  descriptionMax: 5000,
  serviceMax: 60,
  personMax: 80,
  noteMax: 2000,
};
