import { describe, expect, it } from 'vitest';
import { validateIncident } from './validation.js';

const valid = {
  title: 'Checkout API returning 502 errors',
  service: 'payments-api',
  severity: 'critical',
  description: 'Customers cannot pay since 14:05.',
  assignee: '',
  reportedBy: 'Priya',
};

describe('validateIncident', () => {
  it('accepts a complete incident', () => {
    expect(validateIncident(valid)).toEqual({});
  });

  it('reports every missing required field', () => {
    const errors = validateIncident({
      title: '',
      service: ' ',
      severity: '',
      description: '',
      assignee: '',
      reportedBy: '',
    });
    expect(Object.keys(errors).sort()).toEqual(
      ['description', 'reportedBy', 'service', 'severity', 'title'].sort(),
    );
  });

  it('ignores surrounding spaces when checking length', () => {
    expect(validateIncident({ ...valid, title: '   abc   ' }).title).toMatch(/at least 5/);
  });

  it('rejects an unknown severity', () => {
    expect(validateIncident({ ...valid, severity: 'urgent' }).severity).toBe('Choose a severity');
  });

  it('does not require a reporter when editing', () => {
    expect(validateIncident({ ...valid, reportedBy: '' }, { requireReporter: false })).toEqual({});
  });
});
