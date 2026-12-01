import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getJson, growTeam, resetTeams, startApi, type RunningApi } from './helpers';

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

const eilidh = { id: 5, name: 'Eilidh Fraser', email: 'eilidh.fraser@trailhead.test' };
const ben = { id: 2, name: 'Ben Whitlock', email: 'ben.whitlock@trailhead.test' };

describe('team dashboard contract', () => {
  it('lists the teams with their active project counts', async () => {
    const { status, body } = await getJson(`${api.baseUrl}/teams`);

    expect(status).toBe(200);
    expect(body).toEqual([
      { slug: 'billing', name: 'Billing', activeProjects: 10 },
      { slug: 'pathfinders', name: 'Pathfinders', activeProjects: 3 },
      { slug: 'platform', name: 'Platform', activeProjects: 48 },
      { slug: 'research', name: 'Research', activeProjects: 0 },
    ]);
  });

  it('shows every active project with its owner and task counts, soonest due first', async () => {
    const { status, body } = await getJson(`${api.baseUrl}/teams/pathfinders/dashboard`);

    expect(status).toBe(200);
    expect(body).toEqual({
      team: { slug: 'pathfinders', name: 'Pathfinders' },
      projects: [
        { id: 1, name: 'Trail map redesign', dueOn: '2027-01-15', owner: eilidh, tasks: { todo: 4, inProgress: 2, done: 3, total: 9 } },
        { id: 3, name: 'Accessibility audit', dueOn: '2027-01-22', owner: eilidh, tasks: { todo: 0, inProgress: 0, done: 0, total: 0 } },
        { id: 2, name: 'Offline mode', dueOn: '2027-02-01', owner: ben, tasks: { todo: 2, inProgress: 1, done: 2, total: 5 } },
      ],
      totals: { projects: 3, todo: 6, inProgress: 3, done: 5, total: 14 },
    });
  });

  it('leaves archived projects out of the dashboard and the totals', async () => {
    const billing = await getJson(`${api.baseUrl}/teams/billing/dashboard`);
    const platform = await getJson(`${api.baseUrl}/teams/platform/dashboard`);

    expect(billing.body.projects).toHaveLength(10);
    expect(billing.body.projects.map((project: { name: string }) => project.name)).not.toContain('Legacy plans');
    expect(billing.body.totals).toEqual({ projects: 10, todo: 24, inProgress: 12, done: 24, total: 60 });
    expect(platform.body.projects).toHaveLength(48);
    expect(platform.body.totals).toEqual({ projects: 48, todo: 125, inProgress: 64, done: 126, total: 315 });
    expect(platform.body.projects[0]).toEqual({
      id: 15,
      name: 'Search migration',
      dueOn: '2027-01-04',
      owner: { id: 1, name: 'Amara Okafor', email: 'amara.okafor@trailhead.test' },
      tasks: { todo: 3, inProgress: 2, done: 3, total: 8 },
    });
  });

  it('keeps projects without tasks, with zero counts', async () => {
    const { body } = await getJson(`${api.baseUrl}/teams/platform/dashboard`);
    const empty = body.projects.filter((project: { tasks: { total: number } }) => project.tasks.total === 0);

    expect(empty.map((project: { id: number }) => project.id).sort((a: number, b: number) => a - b)).toEqual([26, 39, 52]);
    for (const project of empty) expect(project.tasks).toEqual({ todo: 0, inProgress: 0, done: 0, total: 0 });
  });

  it('includes projects a team adds later', async () => {
    await growTeam(api, 'pathfinders', 4);
    const { body } = await getJson(`${api.baseUrl}/teams/pathfinders/dashboard`);

    expect(body.projects).toHaveLength(7);
    expect(body.projects.at(-1)).toMatchObject({ name: 'Pathfinders growth project 4', dueOn: '2027-03-05' });
  });

  it('returns an empty dashboard for a team without projects and 404 for an unknown team', async () => {
    const research = await getJson(`${api.baseUrl}/teams/research/dashboard`);
    const unknown = await getJson(`${api.baseUrl}/teams/no-such-team/dashboard`);

    expect(research.status).toBe(200);
    expect(research.body).toEqual({
      team: { slug: 'research', name: 'Research' },
      projects: [],
      totals: { projects: 0, todo: 0, inProgress: 0, done: 0, total: 0 },
    });
    expect(unknown.status).toBe(404);
  });

  it('still serves a single project page', async () => {
    const { status, body } = await getJson(`${api.baseUrl}/projects/2`);

    expect(status).toBe(200);
    expect(body).toEqual({ id: 2, name: 'Offline mode', dueOn: '2027-02-01', owner: ben, tasks: { todo: 2, inProgress: 1, done: 2, total: 5 } });
  });
});
