import pino from 'pino';
import { loadConfig } from './config.js';
import { firebaseServices } from './firebase.js';
import { createApp } from './app.js';

const logger = pino();
try {
  const config = loadConfig();
  const server = createApp({ config, ...firebaseServices(config), logger }).listen(
    config.PORT,
    config.local ? '127.0.0.1' : '0.0.0.0',
    () => {
      logger.info({ event: 'server_started', port: config.PORT, environment: config.APP_ENV });
    },
  );
  server.requestTimeout = 30000;
  server.headersTimeout = 10000;
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => server.close(() => process.exit(0)));
} catch {
  logger.fatal({
    event: 'configuration_error',
    message: 'Invalid server configuration. Review environment requirements.',
  });
  process.exitCode = 1;
}
