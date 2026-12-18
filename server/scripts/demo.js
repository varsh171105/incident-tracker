/**
 * Demo mode: runs the API against a throw-away in-memory MongoDB filled with
 * sample data. Useful to try the app without installing MongoDB.
 * Everything is lost when the process stops.
 *
 *   npm run dev:demo   (from the repository root, also starts the React app)
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { startServer } from '../src/server.js';
import { seedDatabase } from './sampleData.js';

console.log('Starting in-memory MongoDB (the first run downloads a MongoDB binary)...');
const mongod = await MongoMemoryServer.create();

// Always port 4000: that is where the React dev server's proxy sends /api calls,
// even if the shell has a PORT variable set for something else.
await startServer({ mongoUri: mongod.getUri('incident-tracker'), port: 4000 });
const count = await seedDatabase();
console.log(`Demo mode: in-memory MongoDB with ${count} sample incidents. Data resets on restart.`);
