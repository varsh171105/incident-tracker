/**
 * Fills the database configured in MONGODB_URI with sample incidents.
 * WARNING: removes all existing incidents first.
 *
 *   npm run seed
 */
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { seedDatabase } from './sampleData.js';

try {
  await connectDatabase(env.mongoUri);
  const count = await seedDatabase();
  console.log(`Seeded ${count} sample incidents into ${env.mongoUri}`);
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
