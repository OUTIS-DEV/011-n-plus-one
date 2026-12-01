import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { Observable, tap } from 'rxjs';
import { currentQueryStats } from '../database/query-stats';

/** Adds X-Query-Count and Server-Timing headers so the numbers show up in the browser's network tab. */
@Injectable()
export class QueryStatsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const response = context.switchToHttp().getResponse<ServerResponse>();
    const stats = currentQueryStats();
    return next.handle().pipe(
      tap(() => {
        if (!stats) return;
        response.setHeader('X-Query-Count', String(stats.queries));
        response.setHeader('Server-Timing', `db;desc="${stats.queries} queries";dur=${stats.dbMs.toFixed(1)}`);
      }),
    );
  }
}
