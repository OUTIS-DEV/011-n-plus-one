import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Database } from '../database/database.service';
import type { Owner, ProjectSummary, TaskCounts } from './projects.types';

type ProjectRow = {
  id: number;
  name: string;
  dueOn: string;
  ownerId: number;
};

type StatusCountRow = {
  status: 'todo' | 'in_progress' | 'done';
  count: number;
};

export function emptyTaskCounts(): TaskCounts {
  return { todo: 0, inProgress: 0, done: 0, total: 0 };
}

@Injectable()
export class ProjectsService {
  constructor(@Inject(Database) private readonly db: Database) {}

  /** One project with its owner and task counts (the project page). */
  async get(id: number): Promise<ProjectSummary> {
    const result = await this.db.query<ProjectRow>(
      `SELECT id, name, due_on::text AS "dueOn", owner_id AS "ownerId"
       FROM challenge_011.projects
       WHERE id = $1 AND archived_at IS NULL`,
      [id],
    );
    if (result.rowCount === 0) throw new NotFoundException(`Unknown project ${id}`);
    const project = result.rows[0];
    return {
      id: project.id,
      name: project.name,
      dueOn: project.dueOn,
      owner: await this.findOwner(project.ownerId),
      tasks: await this.countTasks(project.id),
    };
  }

  async findOwner(userId: number): Promise<Owner> {
    const result = await this.db.query<Owner>(
      'SELECT id, name, email FROM challenge_011.users WHERE id = $1',
      [userId],
    );
    return result.rows[0];
  }

  async countTasks(projectId: number): Promise<TaskCounts> {
    const result = await this.db.query<StatusCountRow>(
      `SELECT status, COUNT(*)::int AS count
       FROM challenge_011.tasks
       WHERE project_id = $1
       GROUP BY status`,
      [projectId],
    );
    const counts = emptyTaskCounts();
    for (const row of result.rows) {
      if (row.status === 'todo') counts.todo = row.count;
      if (row.status === 'in_progress') counts.inProgress = row.count;
      if (row.status === 'done') counts.done = row.count;
      counts.total += row.count;
    }
    return counts;
  }
}
