import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { type BackendStore, MemoryBackendStore, MongoBackendStore } from './db/store.js';

const PORT = Number(process.env.PORT ?? 4000);
const MONGODB_URI = process.env.MONGODB_URI?.trim();
const CORS_ORIGIN = process.env.CORS_ORIGIN?.trim();

async function bootstrap() {
  let store: BackendStore;

  if (MONGODB_URI) {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    store = new MongoBackendStore();
    console.info('[talenttap-api] Connected to MongoDB.');
  } else {
    store = new MemoryBackendStore();
    console.info(
      '[talenttap-api] MONGODB_URI not set — running with seeded in-memory store for local development.'
    );
  }

  await store.ensureSeeded();

  const app = createApp(store, { corsOrigin: CORS_ORIGIN });
  const server = app.listen(PORT, () => {
    console.info(`[talenttap-api] Listening on http://localhost:${PORT}/api`);
  });

  const shutdown = async () => {
    server.close(async () => {
      if (MONGODB_URI) {
        await mongoose.disconnect();
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

bootstrap().catch((error) => {
  console.error('[talenttap-api] Failed to start server:', error);
  process.exit(1);
});
