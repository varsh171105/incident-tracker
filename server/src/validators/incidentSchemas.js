import { z } from 'zod';
import { LIMITS, SEVERITIES, SORT_OPTIONS, STATUSES } from '../constants/incident.js';

/**
 * Request validation schemas (Zod).
 *
 * These run before any controller code, so controllers and services can rely
 * on clean, typed input. Mongoose validation in the model is a second,
 * last-line-of-defence check on what reaches the database.
 */

const requiredText = (label, min, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min > 1 ? `${label} must be at least ${min} characters` : `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalPerson = (label) =>
  z
    .string({ error: `${label} must be text` })
    .trim()
    .max(LIMITS.personMax, `${label} must be at most ${LIMITS.personMax} characters`)
    // An empty string means "nobody", which we store as null.
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional();

const severity = z.enum(SEVERITIES, {
  error: `Severity must be one of: ${SEVERITIES.join(', ')}`,
});

const status = z.enum(STATUSES, {
  error: `Status must be one of: ${STATUSES.join(', ')}`,
});

/** Author of an action. Optional: the API falls back to "Anonymous". */
const author = z
  .string({ error: 'Author must be text' })
  .trim()
  .max(LIMITS.personMax, `Author must be at most ${LIMITS.personMax} characters`)
  .optional();

export const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid incident id'),
});

export const createIncidentSchema = z.strictObject({
  title: requiredText('Title', LIMITS.titleMin, LIMITS.titleMax),
  description: requiredText('Description', LIMITS.descriptionMin, LIMITS.descriptionMax),
  severity,
  service: requiredText('Affected service', 1, LIMITS.serviceMax),
  reportedBy: requiredText('Reporter', 1, LIMITS.personMax),
  assignee: optionalPerson('Assignee'),
});

/**
 * Editable fields. `status` is deliberately NOT editable here: status changes
 * go through PATCH /:id/status so the workflow rules are always enforced.
 * strictObject() rejects unknown keys such as `status` or `resolvedAt`.
 */
export const updateIncidentSchema = z
  .strictObject({
    title: requiredText('Title', LIMITS.titleMin, LIMITS.titleMax).optional(),
    description: requiredText(
      'Description',
      LIMITS.descriptionMin,
      LIMITS.descriptionMax,
    ).optional(),
    severity: severity.optional(),
    service: requiredText('Affected service', 1, LIMITS.serviceMax).optional(),
    assignee: optionalPerson('Assignee'),
    author,
  })
  .refine(
    ({ author: _author, ...fields }) => Object.keys(fields).length > 0,
    'Provide at least one field to update',
  );

export const statusChangeSchema = z
  .strictObject({
    status,
    note: z
      .string({ error: 'Note must be text' })
      .trim()
      .max(LIMITS.noteMax, `Note must be at most ${LIMITS.noteMax} characters`)
      .optional(),
    author,
  })
  .refine((body) => body.status !== 'resolved' || Boolean(body.note), {
    message: 'A resolution note is required when resolving an incident',
    path: ['note'],
  });

export const commentSchema = z.strictObject({
  message: requiredText('Comment', 1, LIMITS.noteMax),
  author,
});

export const listQuerySchema = z.object({
  // "active" is a shortcut for every status except resolved.
  status: z
    .enum([...STATUSES, 'active'], {
      error: `Status filter must be one of: ${[...STATUSES, 'active'].join(', ')}`,
    })
    .optional(),
  severity: severity.optional(),
  service: z.string().trim().max(LIMITS.serviceMax).optional(),
  search: z.string().trim().max(100, 'Search text must be at most 100 characters').optional(),
  sort: z
    .enum(Object.keys(SORT_OPTIONS), {
      error: `Sort must be one of: ${Object.keys(SORT_OPTIONS).join(', ')}`,
    })
    .default('newest'),
  page: z.coerce.number().int().min(1, 'Page must be 1 or greater').default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be between 1 and 100')
    .max(100, 'Limit must be between 1 and 100')
    .default(10),
});
