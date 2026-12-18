import { LIMITS, SEVERITIES } from '../constants/incident.js';

/**
 * Client-side checks for the incident form. They give instant feedback;
 * the API validates again because the browser can never be trusted.
 *
 * @param {object} values form values
 * @param {{ requireReporter?: boolean }} [options]
 * @returns {Record<string, string>} field -> message (empty object when valid)
 */
export function validateIncident(values, { requireReporter = true } = {}) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (title.length < LIMITS.titleMin) {
    errors.title = `Write a title of at least ${LIMITS.titleMin} characters`;
  } else if (title.length > LIMITS.titleMax) {
    errors.title = `Keep the title under ${LIMITS.titleMax} characters`;
  }

  if (description.length < LIMITS.descriptionMin) {
    errors.description = `Describe the impact in at least ${LIMITS.descriptionMin} characters`;
  } else if (description.length > LIMITS.descriptionMax) {
    errors.description = `Keep the description under ${LIMITS.descriptionMax} characters`;
  }

  if (!SEVERITIES.includes(values.severity)) {
    errors.severity = 'Choose a severity';
  }

  if (!values.service.trim()) {
    errors.service = 'Name the affected service';
  } else if (values.service.trim().length > LIMITS.serviceMax) {
    errors.service = `Keep the service name under ${LIMITS.serviceMax} characters`;
  }

  if (values.assignee.trim().length > LIMITS.personMax) {
    errors.assignee = `Keep the name under ${LIMITS.personMax} characters`;
  }

  if (requireReporter && !values.reportedBy.trim()) {
    errors.reportedBy = 'Enter who is reporting this';
  }

  return errors;
}
