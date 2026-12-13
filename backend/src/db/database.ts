import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

export type DB = Database.Database;

/**
 * Ordered, append-only list of schema migrations. Each entry runs once and the
 * applied version is tracked with SQLite's `user_version` pragma.
 */
const migrations: string[] = [
  `CREATE TABLE users (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     name          TEXT    NOT NULL,
     email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
     password_hash TEXT    NOT NULL,
     role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
     created_at    TEXT    NOT NULL
   );`,
  `CREATE TABLE events (
     id              INTEGER PRIMARY KEY AUTOINCREMENT,
     code            TEXT    NOT NULL UNIQUE COLLATE NOCASE,
     name            TEXT    NOT NULL,
     venue           TEXT    NOT NULL,
     category        TEXT    NOT NULL,
     starts_at       TEXT    NOT NULL,
     price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
     seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
     created_at      TEXT    NOT NULL,
     updated_at      TEXT    NOT NULL
   );
   CREATE INDEX idx_events_starts_at ON events (starts_at);`,
  `CREATE TABLE bookings (
     id                INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id           INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
     event_id          INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
     tickets           INTEGER NOT NULL CHECK (tickets >= 1),
     total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
     status            TEXT    NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
     booked_at         TEXT    NOT NULL,
     cancelled_at      TEXT
   );
   CREATE INDEX idx_bookings_user ON bookings (user_id, booked_at);
   CREATE INDEX idx_bookings_event ON bookings (event_id);`,
];

function migrate(db: DB): void {
  const current = db.pragma('user_version', { simple: true }) as number;
  const pending = migrations.slice(current);
  if (pending.length === 0) return;

  db.transaction(() => {
    pending.forEach((sql) => db.exec(sql));
    db.pragma(`user_version = ${migrations.length}`);
  })();
}

/** Runs `work` atomically; any thrown error rolls the whole unit back. */
export type Transaction = <T>(work: () => T) => T;

export const transactionFor =
  (db: DB): Transaction =>
  (work) =>
    db.transaction(work)();

/** Opens (creating if needed) the SQLite database file and brings its schema up to date. */
export function createDatabase(filePath: string): DB {
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  const db = new Database(filePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}
