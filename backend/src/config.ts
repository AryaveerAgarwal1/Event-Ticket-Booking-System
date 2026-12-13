import 'dotenv/config';

/** Reads runtime configuration from environment variables (see .env.example). */
export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  const jwtSecret = env.JWT_SECRET;
  if (!jwtSecret && env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }

  return {
    port: Number(env.PORT ?? 4000),
    databasePath: env.DATABASE_PATH ?? './data/app.db',
    jwtSecret: jwtSecret ?? 'dev-only-insecure-secret',
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '8h',
    corsOrigin: env.CORS_ORIGIN ? env.CORS_ORIGIN.split(',').map((o) => o.trim()) : undefined,
    adminEmail: env.ADMIN_EMAIL ?? 'admin@example.com',
    adminPassword: env.ADMIN_PASSWORD ?? 'Admin@12345',
  };
}

export type Config = ReturnType<typeof loadConfig>;
