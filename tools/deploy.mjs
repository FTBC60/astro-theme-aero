import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publish } from './lib/publisher.mjs';

const runtimeRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(process.env.THEME_DIR || runtimeRoot);
const dataDir = resolve(process.env.PUBLISHER_DATA_DIR || join(runtimeRoot, '.astro/publisher'));
const args = process.argv.slice(2);
const modes = { '--dry-run': 'dry-run', '--build-only': 'build-only' };

if (args.length > 1 || (args.length === 1 && !modes[args[0]])) {
  console.error('Usage: node tools/deploy.mjs [--dry-run | --build-only]');
  process.exitCode = 1;
} else if (process.platform === 'linux' && process.env.AERO_PUBLISHER_LOCKED !== '1') {
  mkdirSync(dataDir, { recursive: true });
  const result = spawnSync(
    'flock',
    ['-n', join(dataDir, 'publish.lock'), process.execPath, fileURLToPath(import.meta.url), ...args],
    { cwd: runtimeRoot, env: { ...process.env, AERO_PUBLISHER_LOCKED: '1' }, stdio: 'inherit' },
  );
  if (result.error) {
    console.error(`[publisher] ${result.error.message}`);
    process.exitCode = 1;
  } else if (result.status !== 0) {
    console.error(`[publisher] flock exited with ${result.signal || result.status}`);
    process.exitCode = result.status ?? 1;
  }
} else {
  try {
    await publish({ root, runtimeRoot, dataDir, mode: modes[args[0]] || 'deploy' });
  } catch (error) {
    console.error(`[publisher] ${error.message}`);
    process.exitCode = 1;
  }
}
