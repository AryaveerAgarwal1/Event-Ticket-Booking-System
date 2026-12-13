/**
 * Seeds an admin account and a handful of sample events.
 * Safe to re-run: existing admin email and event codes are skipped.
 *
 *   npm run seed
 */
import { loadConfig } from '../config';
import { buildContainer } from '../container';
import { createDatabase } from '../db/database';
import { systemClock } from '../domain/clock';
import { AppError } from '../domain/errors';
import type { EventInput } from '../services/eventService';

const daysFromNow = (days: number, hourUtc: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hourUtc, 30, 0, 0);
  return d.toISOString();
};

const sampleEvents: EventInput[] = [
  { code: 'SUNBURN-26', name: 'Sunburn Arena: Midnight Pulse', venue: 'Jio World Garden, Mumbai', category: 'concert', startsAt: daysFromNow(9, 13), price: 2499, seatsAvailable: 350 },
  { code: 'DEVFEST-BLR', name: 'DevFest Bengaluru', venue: 'KTPO Convention Centre, Bengaluru', category: 'conference', startsAt: daysFromNow(14, 3), price: 1499, seatsAvailable: 800 },
  { code: 'IPL-MIvCSK', name: 'Mumbai vs Chennai — T20 Classic', venue: 'Wankhede Stadium, Mumbai', category: 'sports', startsAt: daysFromNow(21, 14), price: 1200, seatsAvailable: 2000 },
  { code: 'HAMLET-PRT', name: 'Hamlet (in Hindustani)', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', startsAt: daysFromNow(5, 14), price: 750, seatsAvailable: 4 },
  { code: 'STANDUP-DEL', name: 'Late Night Stand-up Special', venue: 'The Laugh Store, New Delhi', category: 'comedy', startsAt: daysFromNow(3, 15), price: 599, seatsAvailable: 0 },
  { code: 'NH7-PUNE', name: 'NH7 Weekender', venue: 'Mahalakshmi Lawns, Pune', category: 'festival', startsAt: daysFromNow(30, 10), price: 3999, seatsAvailable: 1500 },
  { code: 'REACT-WS', name: 'Hands-on React Testing Workshop', venue: 'Incubyte HQ, Ahmedabad', category: 'workshop', startsAt: daysFromNow(12, 5), price: 0, seatsAvailable: 40 },
  { code: 'JAZZ-GOA', name: 'Jazz by the Beach', venue: 'Anjuna Beach, Goa', category: 'concert', startsAt: daysFromNow(18, 13), price: 1799.5, seatsAvailable: 220 },
];

async function seed() {
  const config = loadConfig();
  const db = createDatabase(config.databasePath);
  const { authService, eventService } = buildContainer({
    db,
    clock: systemClock,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });

  const skipKnownConflicts = async (label: string, work: () => unknown) => {
    try {
      await work();
      console.log(`  + ${label}`);
    } catch (err) {
      if (err instanceof AppError && err.status === 409) console.log(`  = ${label} (already exists)`);
      else throw err;
    }
  };

  console.log(`Seeding ${config.databasePath}`);
  await skipKnownConflicts(`admin ${config.adminEmail}`, () =>
    authService.createUser({ name: 'Admin', email: config.adminEmail, password: config.adminPassword }, 'admin'),
  );
  for (const event of sampleEvents) {
    await skipKnownConflicts(`event ${event.code}`, () => eventService.create(event));
  }
  db.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
