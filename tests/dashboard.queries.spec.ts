import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { growTeam, loadDashboard, resetTeams, startApi, type RunningApi } from './helpers';

let api: RunningApi;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api?.close();
});

beforeEach(async () => {
  await resetTeams(api);
});

// A dashboard needs the team's projects, their owners and their task counts:
// a handful of queries, however many projects the team has.
const QUERY_BUDGET = 4;

describe('team dashboard query budget', () => {
  it('loads the Platform dashboard (48 projects) within the query budget', async () => {
    const { status, queries } = await loadDashboard(api, 'platform');

    expect(status).toBe(200);
    expect(queries).toBeLessThanOrEqual(QUERY_BUDGET);
  });

  it('sends the same number of queries for a small team and a large one', async () => {
    const small = await loadDashboard(api, 'pathfinders');
    const large = await loadDashboard(api, 'platform');

    expect(small.body.projects).toHaveLength(3);
    expect(large.body.projects).toHaveLength(48);
    expect(large.queries).toBe(small.queries);
  });

  it('does not send more queries as a team grows', async () => {
    const before = await loadDashboard(api, 'billing');
    await growTeam(api, 'billing', 30);
    const after = await loadDashboard(api, 'billing');

    expect(after.body.projects).toHaveLength(40);
    expect(after.queries).toBe(before.queries);
  });
});
