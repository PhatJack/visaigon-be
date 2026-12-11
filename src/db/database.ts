import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type * as schema from '../db/schema.js';

export type Database = NodePgDatabase<typeof schema>;
