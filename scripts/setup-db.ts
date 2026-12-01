import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { loadConfig } from '../src/config';
import { setupDatabase } from '../src/database/setup';

dotenv.config({ path: resolve(__dirname, '../.env') });

async function main(): Promise<void> {
  const pool = new Pool({ connectionString: loadConfig().databaseUrl });
  try {
    await setupDatabase(pool);
    const teams = await pool.query<{ slug: string; projects: number; tasks: number }>(
      `SELECT t.slug, COUNT(DISTINCT p.id)::int AS projects, COUNT(k.id)::int AS tasks
       FROM challenge_011.teams AS t
       LEFT JOIN challenge_011.projects AS p ON p.team_id = t.id AND p.archived_at IS NULL
       LEFT JOIN challenge_011.tasks AS k ON k.project_id = p.id
       GROUP BY t.id
       ORDER BY t.id`,
    );
    console.log('Teams ready (active projects, tasks):');
    for (const team of teams.rows) {
      console.log(`  ${team.slug.padEnd(12)} ${String(team.projects).padStart(3)} projects ${String(team.tasks).padStart(4)} tasks`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
