import mongoose from 'mongoose';

/**
 * Opens the Mongoose connection. Throws if MongoDB cannot be reached so the
 * caller (server.js) can log a clear message and exit instead of serving
 * requests that would all fail.
 *
 * @param {string} uri MongoDB connection string
 */
export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

/** Human-readable connection state for the health check endpoint. */
export function databaseState() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] ?? 'unknown';
}
