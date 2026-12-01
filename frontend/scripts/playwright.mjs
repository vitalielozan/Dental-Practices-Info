import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const env = { ...process.env, PLAYWRIGHT_BROWSERS_PATH: '0' };
if (args[0] === 'test') {
  env.NODE_ENV = 'test';
  env.MONGO_INTEGRATION_URI ??= 'mongodb://127.0.0.1:27017/';
}
const result = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), ...args], {
  env,
  stdio: 'inherit',
});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
