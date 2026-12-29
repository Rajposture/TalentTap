import 'dotenv/config';
import mongoose from 'mongoose';
import { MongoBackendStore } from '../db/store.js';

async function runSeed() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error('MONGODB_URI is required to seed MongoDB.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  const store = new MongoBackendStore();
  const dataset = await store.resetSampleData();
  console.info(
    `Seeded TalentTap MongoDB: ${dataset.jobs.length} jobs, ${dataset.candidates.length} candidates, ${dataset.applications.length} applications.`
  );
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
