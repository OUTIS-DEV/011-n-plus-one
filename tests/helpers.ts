import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Client, type Pool } from 'pg';
import { AppModule } from '../src/app.module';
import { DATABASE_POOL } from '../src/database/database.constants';
import { setupDatabase } from '../src/database/setup';

export type RunningApi = {
  baseUrl: string;
  pool: Pool;
  close: () => Promise<void>;
};

export async function startApi(): Promise<RunningApi> {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env and start PostgreSQL.');
  }
  const app: INestApplication = await NestFactory.create(AppModule, { logger: ['error'] });
  app.setGlobalPrefix('api');
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}/api`,
    pool: app.get<Pool>(DATABASE_POOL),
    close: () => app.close(),
  };
}

/** Restores the seeded teams, people, projects and tasks. */
export async function resetTeams(api: RunningApi): Promise<void> {
  await setupDatabase(api.pool);
}

/**
 * Adds `count` active projects to a team, each with an owner from the seeded
 * people and between 0 and 9 tasks, so a test can watch the team grow.
 */
export async function growTeam(api: RunningApi, slug: string, count: number): Promise<void> {
  await api.pool.query(
    `WITH added AS (
       INSERT INTO challenge_011.projects (team_id, name, owner_id, due_on)
       SELECT t.id, format('%s growth project %s', t.name, g), 1 + (g * 3) % 12, DATE '2027-03-01' + g
       FROM challenge_011.teams AS t, generate_series(1, $2::int) AS g
       WHERE t.slug = $1
       RETURNING id
     )
     INSERT INTO challenge_011.tasks (project_id, title, status)
     SELECT added.id, format('Growth task %s', i), (ARRAY['todo', 'in_progress', 'done'])[1 + (added.id + i) % 3]
     FROM added CROSS JOIN LATERAL generate_series(1, added.id % 10) AS i`,
    [slug, count],
  );
}

export async function getJson(url: string): Promise<{ status: number; body: any; headers: Headers }> {
  const response = await fetch(url);
  return { status: response.status, body: await response.json(), headers: response.headers };
}

/**
 * Counts every statement sent to PostgreSQL while `work` runs, at the driver
 * level, however the code reaches the database.
 */
export async function countQueries<T>(work: () => Promise<T>): Promise<{ result: T; queries: number }> {
  const original = Client.prototype.query;
  let queries = 0;
  Client.prototype.query = function countedQuery(this: Client, ...args: unknown[]) {
    queries += 1;
    return (original as (...params: unknown[]) => unknown).apply(this, args);
  } as typeof original;
  try {
    const result = await work();
    return { result, queries };
  } finally {
    Client.prototype.query = original;
  }
}

/** Loads a team's dashboard and counts the queries it needed. */
export async function loadDashboard(api: RunningApi, slug: string) {
  const { result, queries } = await countQueries(() => getJson(`${api.baseUrl}/teams/${slug}/dashboard`));
  return { ...result, queries };
}
