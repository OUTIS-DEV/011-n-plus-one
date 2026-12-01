import type { IncomingMessage, ServerResponse } from 'node:http';
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { runWithQueryStats, type QueryStats } from '../database/query-stats';

/** Starts a query counter for each request and logs a one-line summary when it finishes. */
@Injectable()
export class QueryStatsMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: IncomingMessage & { originalUrl?: string }, response: ServerResponse, next: () => void): void {
    const stats: QueryStats = { queries: 0, dbMs: 0 };
    const started = performance.now();
    response.on('finish', () => {
      const total = performance.now() - started;
      this.logger.log(
        `${request.method} ${request.originalUrl ?? request.url} → ${response.statusCode}`
        + ` · ${stats.queries} queries · db ${stats.dbMs.toFixed(0)} ms · total ${total.toFixed(0)} ms`,
      );
    });
    runWithQueryStats(stats, next);
  }
}
