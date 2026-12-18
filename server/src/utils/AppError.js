/**
 * An error we expect and know how to describe to the client
 * (bad input, missing record, invalid workflow step...).
 *
 * The error handler turns it into `{ error: { message, details } }`
 * with the given HTTP status. Anything that is NOT an AppError is treated
 * as an unexpected bug and returned as a generic 500.
 */
export class AppError extends Error {
  /**
   * @param {number} statusCode HTTP status to send
   * @param {string} message safe, user-facing message
   * @param {Array<{field: string, message: string}>} [details] per-field problems
   */
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(message, details) {
    return new AppError(400, message, details);
  }

  static notFound(message = 'Resource not found') {
    return new AppError(404, message);
  }

  static conflict(message) {
    return new AppError(409, message);
  }
}
