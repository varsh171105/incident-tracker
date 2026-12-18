import { useState } from 'react';
import { ApiError } from '../api/http.js';
import { LIMITS, SEVERITIES, SEVERITY_META } from '../constants/incident.js';
import { validateIncident } from '../utils/validation.js';
import styles from './IncidentForm.module.css';

/** Fields in the order they appear, to focus the first one with an error. */
const FIELD_ORDER = ['title', 'service', 'assignee', 'severity', 'description', 'reportedBy'];

const EMPTY = {
  title: '',
  service: '',
  severity: '',
  description: '',
  assignee: '',
  reportedBy: '',
};

/**
 * Form used both to report a new incident and to edit an existing one.
 *
 * Validates on submit (and re-validates a field as soon as it is corrected),
 * then calls `onSubmit` with trimmed values. If the API rejects the data,
 * its per-field messages are shown next to the matching inputs.
 *
 * @param {{
 *   initialValues?: Partial<typeof EMPTY>,
 *   mode: 'create' | 'edit',
 *   onSubmit: (values: object) => Promise<unknown>,
 *   onCancel: () => void,
 * }} props
 */
export default function IncidentForm({ initialValues, mode, onSubmit, onCancel }) {
  const [values, setValues] = useState({ ...EMPTY, ...initialValues });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const isCreate = mode === 'create';

  function update(field, value) {
    const next = { ...values, [field]: value };
    setValues(next);
    // Once a field has an error, re-check it while the user fixes it.
    if (errors[field]) {
      const fieldErrors = validateIncident(next, { requireReporter: isCreate });
      setErrors((previous) => ({ ...previous, [field]: fieldErrors[field] }));
    }
  }

  async function submit(event) {
    event.preventDefault();
    setFormError('');

    const form = event.currentTarget;
    const found = validateIncident(values, { requireReporter: isCreate });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('Fix the highlighted fields and try again.');
      focusFirstError(form, found);
      return;
    }

    const payload = {
      title: values.title.trim(),
      service: values.service.trim(),
      severity: values.severity,
      description: values.description.trim(),
      assignee: values.assignee.trim(),
    };
    if (isCreate) payload.reportedBy = values.reportedBy.trim();

    setSaving(true);
    try {
      await onSubmit(payload);
    } catch (error) {
      if (error instanceof ApiError && error.details.length > 0) {
        setErrors(error.fieldErrors);
        setFormError('The server rejected some fields. Fix them and try again.');
        focusFirstError(form, error.fieldErrors);
      } else {
        setFormError(error.message);
      }
      setSaving(false);
    }
  }

  const fieldProps = (field) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (event) => update(field, event.target.value),
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  const errorFor = (field) =>
    errors[field] ? (
      <p id={`${field}-error`} className="field__error">
        {errors[field]}
      </p>
    ) : null;

  return (
    <form className={`panel ${styles.form}`} onSubmit={submit} noValidate>
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <div className="field">
        <label className="field__label" htmlFor="title">
          Title
        </label>
        <input
          className="input"
          maxLength={LIMITS.titleMax}
          placeholder="e.g. Checkout API returning 502 errors"
          {...fieldProps('title')}
        />
        {errorFor('title')}
      </div>

      <div className={styles.row}>
        <div className="field">
          <label className="field__label" htmlFor="service">
            Affected service
          </label>
          <input
            className="input"
            maxLength={LIMITS.serviceMax}
            placeholder="e.g. payments-api"
            {...fieldProps('service')}
          />
          {errorFor('service')}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="assignee">
            Assignee <span className="muted">(optional)</span>
          </label>
          <input
            className="input"
            maxLength={LIMITS.personMax}
            placeholder="Who is handling it?"
            {...fieldProps('assignee')}
          />
          {errorFor('assignee')}
        </div>
      </div>

      <fieldset
        className={styles.severity}
        aria-describedby={errors.severity ? 'severity-error' : undefined}
      >
        <legend className="field__label">Severity</legend>
        <div className={styles.severityOptions}>
          {SEVERITIES.map((severity) => {
            const meta = SEVERITY_META[severity];
            return (
              <label key={severity} className={styles.severityOption} data-severity={severity}>
                <input
                  type="radio"
                  name="severity"
                  value={severity}
                  checked={values.severity === severity}
                  onChange={() => update('severity', severity)}
                />
                <span className={styles.severityCode}>{meta.code}</span>
                <span className={styles.severityLabel}>{meta.label}</span>
                <span className={styles.severityHint}>{meta.hint}</span>
              </label>
            );
          })}
        </div>
        {errorFor('severity')}
      </fieldset>

      <div className="field">
        <label className="field__label" htmlFor="description">
          What is happening?
        </label>
        <p className="field__hint" id="description-hint">
          Who is affected, since when, and anything already tried.
        </p>
        <textarea
          className="textarea"
          rows={6}
          maxLength={LIMITS.descriptionMax}
          {...fieldProps('description')}
          aria-describedby={errors.description ? 'description-error' : 'description-hint'}
        />
        {errorFor('description')}
      </div>

      {isCreate && (
        <div className={`field ${styles.reporter}`}>
          <label className="field__label" htmlFor="reportedBy">
            Reported by
          </label>
          <input className="input" maxLength={LIMITS.personMax} {...fieldProps('reportedBy')} />
          {errorFor('reportedBy')}
        </div>
      )}

      <div className={styles.actions}>
        <button type="submit" className="button button--primary" disabled={saving}>
          {saving ? 'Saving…' : isCreate ? 'Report incident' : 'Save changes'}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Moves keyboard focus to the first field that has an error. */
function focusFirstError(form, errors) {
  const field = FIELD_ORDER.find((name) => errors[name]);
  if (!field) return;
  const selector = field === 'severity' ? 'input[name="severity"]' : `#${field}`;
  form.querySelector(selector)?.focus();
}
