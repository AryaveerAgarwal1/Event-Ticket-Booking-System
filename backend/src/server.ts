import { createApp } from './app';
import { loadConfig } from './config';
import { buildContainer } from './container';
import { createDatabase } from './db/database';
import { systemClock } from './domain/clock';

const config = loadConfig();
const db = createDatabase(config.databasePath);
const container = buildContainer({
  db,
  clock: systemClock,
  jwtSecret: config.jwtSecret,
  jwtExpiresIn: config.jwtExpiresIn,
});
const app = createApp(container, { corsOrigin: config.corsOrigin });

const server = app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});

const shutdown = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
