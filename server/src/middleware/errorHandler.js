import mongoose from 'mongoose';
import { isProduction, isTest } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Any request that did not match a route ends up here. */
export function notFound(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Converts any error into a consistent JSON response:
 *   { error: { message: string, details?: [{ field, message }] } }
 *
 * Express 5 forwards errors thrown in async handlers here automatically,
 * so controllers don't need try/catch blocks.
 */
// Express recognises error handlers by their four arguments, so `_next` must stay.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const { statusCode, body } = toResponse(err);

  if (statusCode >= 500 && !isTest) {
    console.error(err);
  }

  res.status(statusCode).json(body);
}

function toResponse(err) {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      body: { error: { message: err.message, ...(err.details && { details: err.details }) } },
    };
  }

  // Schema validation failed in Mongoose (input slipped past the request validators).
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return { statusCode: 400, body: { error: { message: 'Validation failed', details } } };
  }

  // A value could not be converted to the schema type, e.g. a malformed ObjectId.
  if (err instanceof mongoose.Error.CastError) {
    return { statusCode: 400, body: { error: { message: `Invalid value for ${err.path}` } } };
  }

  // Raised by express.json() for broken JSON or an oversized body.
  if (err.type === 'entity.parse.failed') {
    return { statusCode: 400, body: { error: { message: 'Request body is not valid JSON' } } };
  }
  if (err.type === 'entity.too.large') {
    return { statusCode: 413, body: { error: { message: 'Request body is too large' } } };
  }

  // Unknown error: a bug or an infrastructure problem. Don't leak internals in production.
  return {
    statusCode: 500,
    body: {
      error: { message: isProduction ? 'Internal server error' : err.message || 'Internal server error' },
    },
  };
}
