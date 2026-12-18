import { describe, expect, it } from 'vitest';
import { formatAge, formatDuration, minutesBetween } from './time.js';

describe('formatDuration', () => {
  it.each([
    [null, '—'],
    [undefined, '—'],
    [0.2, '<1m'],
    [45, '45m'],
    [59.6, '1h'], // rounds to whole minutes before splitting into hours
    [60, '1h'],
    [95, '1h 35m'],
    [1440, '1d'],
    [1440 * 3 + 4 * 60 + 10, '3d 4h'],
  ])('formats %s minutes as "%s"', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });

  it('never shows a negative duration (e.g. small clock differences)', () => {
    expect(formatDuration(-5)).toBe('<1m');
  });
});

describe('minutesBetween / formatAge', () => {
  it('measures elapsed minutes between two dates', () => {
    expect(minutesBetween('2026-01-01T10:00:00Z', '2026-01-01T11:30:00Z')).toBe(90);
  });

  it('formats how long ago something happened', () => {
    const now = new Date('2026-01-01T12:00:00Z');
    expect(formatAge('2026-01-01T09:15:00Z', now)).toBe('2h 45m');
  });
});
