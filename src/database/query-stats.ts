import { AsyncLocalStorage } from 'node:async_hooks';

/** Per-request database statistics, collected by Database.query(). */
export type QueryStats = {
  queries: number;
  dbMs: number;
};

const storage = new AsyncLocalStorage<QueryStats>();

export function runWithQueryStats<T>(stats: QueryStats, callback: () => T): T {
  return storage.run(stats, callback);
}

/** The statistics of the request being handled, or undefined outside a request. */
export function currentQueryStats(): QueryStats | undefined {
  return storage.getStore();
}
