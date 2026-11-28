import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { ENV } from './config/env.js';
import { standardRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRouter } from './routes/index.js';
import { sendError } from './utils/response.js';

export function createApp(): Application {
  const app = express();

  // Security HTTP Headers
  app.use(helmet());

  // CORS configuration
  app.use(
    cors({
      origin: ENV.CORS_ORIGIN === '*' ? true : ENV.CORS_ORIGIN.split(','),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Device-Id', 'X-Device-Signature'],
    })
  );

  // Rate Limiting
  app.use(standardRateLimiter);

  // Request Body Parsers
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // HTTP Request Logging
  if (ENV.NODE_ENV !== 'test') {
    app.use(morgan('short'));
  }

  // API v1 Routes
  app.use(ENV.API_PREFIX, apiRouter);

  // 404 Route Handler
  app.use((req: Request, res: Response) => {
    sendError(res, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`, 404);
  });

  // Global Centralized Error Handler
  app.use(errorHandler);

  return app;
}
