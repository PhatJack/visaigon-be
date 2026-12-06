import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    // Prefer Supabase's direct connection for migrations; fall back to the app URL.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL!,
  },
});
