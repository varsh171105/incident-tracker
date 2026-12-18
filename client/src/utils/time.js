const MINUTE = 60_000;

/** Minutes elapsed between two dates (defaults to "now"). */
export function minutesBetween(from, to = new Date()) {
  return (new Date(to).getTime() - new Date(from).getTime()) / MINUTE;
}

/**
 * Compact human duration used across the app: "45m", "1h 35m", "3d 4h".
 * @param {number | null | undefined} minutes
 */
export function formatDuration(minutes) {
  if (minutes == null || Number.isNaN(minutes)) return '—';
  const total = Math.max(0, Math.round(minutes));
  if (total < 1) return '<1m';

  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const mins = total % 60;

  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return `${mins}m`;
}

/** How long ago something happened: "35m", "2d 1h". */
export function formatAge(date, now = new Date()) {
  return formatDuration(minutesBetween(date, now));
}

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** "18 Dec, 14:05" */
export function formatDateTime(date) {
  return dateTimeFormat.format(new Date(date));
}
