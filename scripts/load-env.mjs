import { config } from 'dotenv';

// Load before Drizzle CLI preloads .env, preserving shell > .env.local > .env.
config({ path: ['.env.local', '.env'], quiet: true });
