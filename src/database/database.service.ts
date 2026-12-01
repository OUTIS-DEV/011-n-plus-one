import { setTimeout as delay } from 'node:timers/promises';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import { loadConfig } from '../config';
import { DATABASE_POOL } from './database.constants';
import { currentQueryStats } from './query-stats';

/**
 * Thin wrapper around the connection pool. Every query goes through here so the
 * API can report how many statements a request sent and how long they took.
 */
@Injectable()
export class Database {
  private readonly logger = new Logger('SQL');
  private readonly roundTripMs: number;
  private readonly logSql: boolean;

  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {
    const config = loadConfig();
    this.roundTripMs = config.dbRoundTripMs;
    this.logSql = config.logSql;
  }

  async query<T extends QueryResultRow>(text: string, params: unknown[] = []): Promise<QueryResult<T>> {
    const stats = currentQueryStats();
    const started = performance.now();
    // Stand-in for the network hop to the managed database in production.
    if (this.roundTripMs > 0) await delay(this.roundTripMs);
    const result = await this.pool.query<T>(text, params);
    const elapsed = performance.now() - started;
    if (stats) {
      stats.queries += 1;
      stats.dbMs += elapsed;
    }
    if (this.logSql) {
      const sql = text.replace(/\s+/g, ' ').trim();
      this.logger.log(`#${stats?.queries ?? '-'} ${sql} ${JSON.stringify(params)} → ${result.rowCount} row(s) in ${elapsed.toFixed(1)} ms`);
    }
    return result;
  }
}
