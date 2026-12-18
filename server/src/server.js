import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

/**
 * Starts the API: connect to MongoDB first, then accept HTTP requests.
 * Also used by scripts/demo.js, which passes an in-memory database URI.
 *
 * @param {{ mongoUri?: string, port?: number }} [options]
 */
export async function startServer({ mongoUri = env.mongoUri, port = env.port } = {}) {
  try {
    await connectDatabase(mongoUri);
  } catch (error) {
    console.error(`Could not connect to MongoDB at ${mongoUri}: ${error.message}`);
    console.error('Is MongoDB running? See README > Setup, or try `npm run dev:demo`.');
    process.exit(1);
  }

  const server = createApp().listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });

  // Close connections cleanly on Ctrl+C or when a host stops the process.
  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}
