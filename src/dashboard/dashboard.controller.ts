import { Controller, Get, Inject, Param } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('teams/:slug/dashboard')
export class DashboardController {
  constructor(@Inject(DashboardService) private readonly dashboard: DashboardService) {}

  @Get()
  get(@Param('slug') slug: string) {
    return this.dashboard.forTeam(slug);
  }
}
