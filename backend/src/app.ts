import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { type BackendStore, NotFoundError } from './db/store.js';
import { createApiRouter } from './routes/api.js';

export interface AppOptions {
  corsOrigin?: string;
}

export function createApp(store: BackendStore, options: AppOptions = {}): Express {
  const app = express();

  app.use(helmet());
  const allowedOrigins = options.corsOrigin
    ? options.corsOrigin
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : null;

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || !allowedOrigins) {
          callback(null, true);
          return;
        }
        const isLocalLoopback = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
        if (isLocalLoopback || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: false,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', createApiRouter(store));

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof NotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }

    const message =
      err instanceof Error ? err.message : 'An unexpected error occurred on the server.';
    console.error('[talenttap-api] Unhandled error:', err);
    res.status(500).json({ error: message });
  });

  return app;
}
