import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const npm = process.env.npm_execpath;
if (!npm) throw new Error('Start validation with npm run validate.');
const cwd = fileURLToPath(new URL('../', import.meta.url));
const env = { ...process.env };
const integrationEnv = {
  ...env,
  NODE_ENV: 'test',
  MONGO_INTEGRATION_URI: env.MONGO_INTEGRATION_URI ?? 'mongodb://127.0.0.1:27017/',
};
const validations = [
  [['ls', '--depth=0', '--prefix', 'backend']],
  [['ls', '--depth=0', '--prefix', 'frontend']],
  [['run', 'check:syntax', '--prefix', 'backend']],
  [['run', 'lint', '--prefix', 'frontend']],
  [['run', 'test', '--prefix', 'backend']],
  [['run', 'test:integration', '--prefix', 'backend'], integrationEnv],
  [['run', 'build', '--prefix', 'frontend']],
  [['run', 'check:production-bundle', '--prefix', 'backend']],
  [['run', 'test:e2e', '--prefix', 'frontend'], integrationEnv],
  [['audit', '--prefix', 'backend']],
  [['audit', '--prefix', 'frontend']],
  [['audit', '--omit=dev', '--prefix', 'backend']],
  [['audit', '--omit=dev', '--prefix', 'frontend']],
];

const failures = [];
for (const [args, commandEnv = env] of validations) {
  const command = `npm ${args.join(' ')}`;
  console.log(`\n> ${command}`);
  const result = spawnSync(process.execPath, [npm, ...args], { cwd, env: commandEnv, stdio: 'inherit' });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) failures.push(command);
}
if (failures.length) {
  console.error(`\nValidation failed:\n${failures.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log('\nAll local validation gates passed.');
}
