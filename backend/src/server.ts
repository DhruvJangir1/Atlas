import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';

import { env } from './config/env';
import { errorHandler } from './lib/http';
import { authRouter } from './routes/auth';
import { eventRouter } from './routes/eventHandler';

function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;

  if (origin && env.webOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PATCH, DELETE, OPTIONS',
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization',
    );
  }

  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }

  next();
}

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(corsMiddleware);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api', eventRouter);

  app.use(errorHandler);

  return app;
}

export function startServer() {
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`Atlas backend running at http://localhost:${env.port}`);
  });

  return app;
}
