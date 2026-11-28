import { createApp } from './app.js';
import { ENV } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  logger.info(`Starting RJ MsgRecover Backend [${ENV.NODE_ENV}]...`);

  // Attempt database connection
  try {
    await connectDatabase();
  } catch (err: any) {
    logger.warn('Database initialization deferred or offline:', { error: err.message });
  }

  const app = createApp();

  const server = app.listen(ENV.PORT, () => {
    logger.info(`RJ MsgRecover API server running on port ${ENV.PORT}`, {
      prefix: ENV.API_PREFIX,
      environment: ENV.NODE_ENV,
      healthEndpoint: `http://localhost:${ENV.PORT}${ENV.API_PREFIX}/health`,
    });
  });

  // Graceful shutdown handling
  const handleShutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      logger.info('HTTP server closed.');
      await disconnectDatabase();
      process.exit(0);
    });

    // Force exit if shutdown hangs beyond 10s
    setTimeout(() => {
      logger.error('Forceful shutdown triggered after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

bootstrap().catch((error) => {
  logger.error('Fatal startup error:', { error: error.message, stack: error.stack });
  process.exit(1);
});
