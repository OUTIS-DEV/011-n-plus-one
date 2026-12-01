import { resolve } from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: resolve(__dirname, '../.env') });

/**
 * Loads every team's dashboard from the running API a few times and prints the
 * number of queries and the response time for each.
 *
 *   npm run load-dashboards            # 5 requests per team
 *   npm run load-dashboards -- 20      # 20 requests per team
 */
const baseUrl = `http://127.0.0.1:${process.env.API_PORT ?? 3011}/api`;
const rounds = Number(process.argv[2] ?? 5);

type Team = { slug: string; name: string; activeProjects: number };

async function timeDashboard(slug: string): Promise<{ ms: number; queries: string }> {
  const started = performance.now();
  const response = await fetch(`${baseUrl}/teams/${slug}/dashboard`);
  await response.json();
  if (!response.ok) throw new Error(`GET /teams/${slug}/dashboard → ${response.status}`);
  return { ms: performance.now() - started, queries: response.headers.get('x-query-count') ?? '?' };
}

async function main(): Promise<void> {
  const teams = (await (await fetch(`${baseUrl}/teams`)).json()) as Team[];
  teams.sort((a, b) => a.activeProjects - b.activeProjects);
  console.log(`team          projects  queries  median ms  (${rounds} requests each)`);
  for (const team of teams) {
    const timings: number[] = [];
    let queries = '?';
    for (let round = 0; round < rounds; round += 1) {
      const result = await timeDashboard(team.slug);
      timings.push(result.ms);
      queries = result.queries;
    }
    timings.sort((a, b) => a - b);
    const median = timings[Math.floor(timings.length / 2)];
    console.log(
      `${team.slug.padEnd(14)}${String(team.activeProjects).padStart(8)}${queries.padStart(9)}${median.toFixed(0).padStart(11)}`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  console.error('Is the API running? Start it with: npm run api');
  process.exitCode = 1;
});
