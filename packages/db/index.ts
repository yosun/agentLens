import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export * from './schema';

let pool: Pool | null = null;

export function getDb(connectionString: string) {
  if (!pool) {
    pool = new Pool({ connectionString });
  }
  return drizzle(pool, { schema });
}
