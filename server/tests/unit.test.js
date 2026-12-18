import { describe, expect, it } from 'vitest';
import { STATUSES, STATUS_TRANSITIONS, canTransition } from '../src/constants/incident.js';
import { escapeRegex } from '../src/utils/escapeRegex.js';

describe('canTransition', () => {
  it('allows the normal lifecycle', () => {
    expect(canTransition('open', 'investigating')).toBe(true);
    expect(canTransition('investigating', 'identified')).toBe(true);
    expect(canTransition('identified', 'monitoring')).toBe(true);
    expect(canTransition('monitoring', 'resolved')).toBe(true);
  });

  it('allows re-opening a resolved incident', () => {
    expect(canTransition('resolved', 'open')).toBe(true);
  });

  it('rejects skipping back or jumping ahead in invalid ways', () => {
    expect(canTransition('open', 'monitoring')).toBe(false);
    expect(canTransition('resolved', 'monitoring')).toBe(false);
    expect(canTransition('open', 'open')).toBe(false);
  });

  it('returns false for unknown statuses', () => {
    expect(canTransition('nope', 'open')).toBe(false);
    expect(canTransition('open', 'nope')).toBe(false);
  });

  it('every transition target is a real status and no status points to itself', () => {
    for (const [from, targets] of Object.entries(STATUS_TRANSITIONS)) {
      expect(STATUSES).toContain(from);
      for (const to of targets) {
        expect(STATUSES).toContain(to);
        expect(to).not.toBe(from);
      }
    }
  });
});

describe('escapeRegex', () => {
  it('escapes every regex metacharacter', () => {
    const special = '.*+?^${}()|[]\\';
    expect(new RegExp(escapeRegex(special)).test(`abc${special}xyz`)).toBe(true);
  });

  it('leaves normal text unchanged', () => {
    expect(escapeRegex('payments api 502')).toBe('payments api 502');
  });
});
