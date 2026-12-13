import { spawnSync } from 'node:child_process';

const [envFile, command, ...args] = process.argv.slice(2);
if (!['.env', '.env.local'].includes(envFile) || !['generate', 'migrate', 'studio'].includes(command)) {
  throw new Error('Usage: node scripts/db.mjs <.env|.env.local> <generate|migrate|studio> [...args]');
}

console.log(`[drizzle] Environment file: ${envFile}`);
const result = spawnSync(process.execPath, ['./node_modules/drizzle-kit/bin.cjs', command, ...args], {
  stdio: 'inherit',
  env: { ...process.env, ADT_DB_ENV_FILE: envFile },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
