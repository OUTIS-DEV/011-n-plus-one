import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Database } from '../database/database.service';
import { emptyTaskCounts, ProjectsService } from '../projects/projects.service';
import type { ProjectSummary } from '../projects/projects.types';
import type { TeamDashboard } from './dashboard.types';

type TeamProjectRow = {
  teamSlug: string;
  teamName: string;
  id: number | null;
  name: string | null;
  dueOn: string | null;
  ownerId: number | null;
};

@Injectable()
export class DashboardService {
  constructor(
    @Inject(Database) private readonly db: Database,
    @Inject(ProjectsService) private readonly projects: ProjectsService,
  ) {}

  /** Every active project of a team, soonest due first, with its owner and task counts. */
  async forTeam(slug: string): Promise<TeamDashboard> {
    // LEFT JOIN so a team without projects still returns its own row.
    const result = await this.db.query<TeamProjectRow>(
      `SELECT t.slug AS "teamSlug", t.name AS "teamName",
              p.id, p.name, p.due_on::text AS "dueOn", p.owner_id AS "ownerId"
       FROM challenge_011.teams AS t
       LEFT JOIN challenge_011.projects AS p
         ON p.team_id = t.id AND p.archived_at IS NULL
       WHERE t.slug = $1
       ORDER BY p.due_on, p.id`,
      [slug],
    );
    if (result.rowCount === 0) throw new NotFoundException(`Unknown team ${slug}`);

    const summaries: ProjectSummary[] = [];
    for (const row of result.rows) {
      if (row.id === null) continue;
      summaries.push({
        id: row.id,
        name: row.name as string,
        dueOn: row.dueOn as string,
        owner: await this.projects.findOwner(row.ownerId as number),
        tasks: await this.projects.countTasks(row.id),
      });
    }

    const totals = { projects: summaries.length, ...emptyTaskCounts() };
    for (const project of summaries) {
      totals.todo += project.tasks.todo;
      totals.inProgress += project.tasks.inProgress;
      totals.done += project.tasks.done;
      totals.total += project.tasks.total;
    }

    return {
      team: { slug: result.rows[0].teamSlug, name: result.rows[0].teamName },
      projects: summaries,
      totals,
    };
  }
}
