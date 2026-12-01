import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { loadConfig } from '../config';
import { DATABASE_POOL } from './database.constants';
import { Database } from './database.service';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_POOL,
      useFactory: () => new Pool({ connectionString: loadConfig().databaseUrl, max: 10 }),
    },
    Database,
  ],
  exports: [DATABASE_POOL, Database],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}
