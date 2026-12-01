export type AppConfig = {
  databaseUrl: string;
  port: number;
  dbRoundTripMs: number;
  logSql: boolean;
};

export function loadConfig(): AppConfig {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env and start PostgreSQL.');
  }
  return {
    databaseUrl,
    port: Number(process.env.API_PORT ?? 3011),
    dbRoundTripMs: Number(process.env.DB_ROUND_TRIP_MS ?? 2),
    logSql: process.env.LOG_SQL === '1',
  };
}
