import { defineConfig } from 'drizzle-kit';
import { config, parse } from 'dotenv';
import { readFileSync } from 'node:fs';

let databaseEnv: Record<string, string | undefined>;
if (process.env.ADT_DB_ENV_FILE) {
  const envFile = process.env.ADT_DB_ENV_FILE;
  if (envFile !== '.env' && envFile !== '.env.local') {
    throw new Error('ADT_DB_ENV_FILE must be .env or .env.local');
  }
  // The explicit scripts use only this file, even if the CLI preloads .env.
  // A missing file throws instead of falling back to another database.
  databaseEnv = parse(readFileSync(envFile));
} else {
  config({ path: ['.env.local', '.env'] });
  databaseEnv = process.env;
}

const databaseUrl = databaseEnv.DIRECT_URL || databaseEnv.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('Configure DIRECT_URL or DATABASE_URL in the selected environment');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    // Prefer Supabase's direct connection for migrations; fall back to the app URL.
    url: databaseUrl,
  },
});
