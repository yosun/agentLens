import { Pool } from 'pg';
import * as schema from './schema';
export * from './schema';
export declare function getDb(connectionString: string): import("drizzle-orm/node-postgres").NodePgDatabase<typeof schema> & {
    $client: Pool;
};
