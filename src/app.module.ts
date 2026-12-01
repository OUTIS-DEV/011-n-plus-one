import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { QueryStatsInterceptor } from './common/query-stats.interceptor';
import { QueryStatsMiddleware } from './common/query-stats.middleware';
import { DashboardController } from './dashboard/dashboard.controller';
import { DashboardService } from './dashboard/dashboard.service';
import { DatabaseModule } from './database/database.module';
import { ProjectsController } from './projects/projects.controller';
import { ProjectsService } from './projects/projects.service';
import { TeamsController } from './teams/teams.controller';
import { TeamsService } from './teams/teams.service';

@Module({
  imports: [DatabaseModule],
  controllers: [TeamsController, DashboardController, ProjectsController],
  providers: [
    TeamsService,
    DashboardService,
    ProjectsService,
    { provide: APP_INTERCEPTOR, useClass: QueryStatsInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(QueryStatsMiddleware).forRoutes('*');
  }
}
