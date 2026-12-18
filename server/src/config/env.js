import dotenv from 'dotenv';

dotenv.config({ quiet: true });

/**
 * Central place to read configuration from environment variables.
 * The rest of the code imports `env` instead of touching process.env,
 * which keeps defaults in one file and makes tests easy to configure.
 */
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/incident-tracker',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
});

export const isProduction = env.nodeEnv === 'production';
export const isTest = env.nodeEnv === 'test';
