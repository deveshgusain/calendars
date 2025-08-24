import { createServer } from 'http';

import { app } from './app';
import { env } from './settings/env';
import { logger } from './utils/logger';

// Start HTTP server
const port: number = env.PORT;
const server = createServer(app);

server.listen(port, () => {
  logger.info({ port, env: env.NODE_ENV }, 'Server started');
});

// Graceful shutdown
const shutdown = (signal: string): void => {
  logger.info({ signal }, 'Shutting down');
  server.close((err?: Error) => {
    if (err) {
      logger.error({ err }, 'Error closing server');
      process.exit(1);
    }
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
