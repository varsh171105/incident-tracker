import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { databaseState } from './config/db.js';
import { env, isTest } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import incidentRoutes from './routes/incidentRoutes.js';

/**
 * Builds the Express application without starting it. Keeping "build" and
 * "listen" separate lets the tests drive the app with Supertest against an
 * in-memory database.
 */
export function createApp() {
  const app = express();

  app.use(helmet()); // sensible security headers
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json({ limit: '100kb' }));
  if (!isTest) app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => {
    const database = databaseState();
    res.status(database === 'connected' ? 200 : 503).json({ status: 'ok', database });
  });

  app.use('/api/incidents', incidentRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
