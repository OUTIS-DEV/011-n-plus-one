import type { ProjectSummary, TaskCounts } from '../projects/projects.types';

export type TeamDashboard = {
  team: { slug: string; name: string };
  projects: ProjectSummary[];
  totals: TaskCounts & { projects: number };
};
