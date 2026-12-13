import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../../src/app';
import { buildContainer, type Container } from '../../src/container';
import { createDatabase } from '../../src/db/database';
import { FakeClock } from './fakeClock';

/**
 * Spins up an isolated application backed by its own SQLite file in the OS temp dir,
 * so every test file talks to a real database (not an in-memory one) without sharing state.
 */
export interface TestContext {
  app: Express;
  clock: FakeClock;
  container: Container;
  dbPath: string;
  close: () => void;
}

export const JWT_SECRET = 'test-secret';

export function createTestContext(now = new Date('2030-01-01T10:00:00.000Z')): TestContext {
  const dbPath = path.join(
    os.tmpdir(),
    `etb-test-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`,
  );
  const db = createDatabase(dbPath);
  const clock = new FakeClock(now);
  const container = buildContainer({ db, clock, jwtSecret: JWT_SECRET, jwtExpiresIn: '1h', bcryptRounds: 4 });
  const app = createApp(container);

  return {
    app,
    clock,
    container,
    dbPath,
    close: () => {
      db.close();
      fs.rmSync(dbPath, { force: true });
    },
  };
}

export const api = (ctx: TestContext) => request(ctx.app);
