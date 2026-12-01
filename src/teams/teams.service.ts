import { Inject, Injectable } from '@nestjs/common';
import { Database } from '../database/database.service';

export type TeamListItem = {
  slug: string;
  name: string;
  activeProjects: number;
};

@Injectable()
export class TeamsService {
  constructor(@Inject(Database) private readonly db: Database) {}

  async list(): Promise<TeamListItem[]> {
    const result = await this.db.query<TeamListItem>(
      `SELECT t.slug, t.name, COUNT(p.id)::int AS "activeProjects"
       FROM challenge_011.teams AS t
       LEFT JOIN challenge_011.projects AS p
         ON p.team_id = t.id AND p.archived_at IS NULL
       GROUP BY t.id
       ORDER BY t.name`,
    );
    return result.rows;
  }
}
