import postgres from 'postgres';

// Single connection pool shared across the process.
// Next.js hot-reload in dev can re-import this module; the global cache
// prevents creating a new pool on every reload.
declare global {
  // eslint-disable-next-line no-var
  var _pgPool: ReturnType<typeof postgres> | undefined;
}

function createPool() {
  return postgres(process.env.DATABASE_URL!, {
    max: 10,
    idle_timeout: 30,
    connect_timeout: 10,
    transform: {
      // snake_case DB columns → camelCase JS properties
      column: postgres.toCamel,
    },
  });
}

export const db = globalThis._pgPool ?? createPool();

if (process.env.NODE_ENV !== 'production') {
  globalThis._pgPool = db;
}
