import { AppError } from '../utils/AppError.js';

/**
 * Builds a middleware that validates parts of the request with Zod schemas.
 *
 * Usage: validate({ params: idParamSchema, body: createIncidentSchema })
 *
 * On success the parsed (trimmed, defaulted, type-converted) values are put on
 * `req.validated.params|query|body`; controllers read from there, never from
 * the raw request. On failure every problem is collected into one
 * 400 response so the client can show all field errors at once.
 *
 * @param {{ params?: import('zod').ZodType, query?: import('zod').ZodType, body?: import('zod').ZodType }} schemas
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const validated = {};
    const details = [];

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: fieldName(issue, part), message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      return next(AppError.badRequest('Validation failed', details));
    }

    req.validated = validated;
    return next();
  };
}

/** Which field an issue is about, e.g. "title" or, for unknown keys, the key itself. */
function fieldName(issue, part) {
  if (issue.code === 'unrecognized_keys') return issue.keys.join(', ');
  return issue.path.length > 0 ? issue.path.join('.') : part;
}
