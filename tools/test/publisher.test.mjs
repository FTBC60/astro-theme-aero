import assert from 'node:assert/strict';
import test from 'node:test';
import { cp, lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { publish, runProcess } from '../lib/publisher.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const systemTemp = tmpdir();
const put = async (path, value) => { await mkdir(resolve(path, '..'), { recursive: true }); await writeFile(path, value); };
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));

async function fixture(run) {
  // Isolate fixtures outside the repo so no ancestor node_modules can mask /theme resolution bugs.
  const workspace = await mkdtemp(join(systemTemp, 'aero-publisher-test-'));
  const root = join(workspace, 'theme');
  const runtimeRoot = join(workspace, 'runtime');
  const dataDir = join(workspace, 'data');
  const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: 'test-account', CLOUDFLARE_API_TOKEN: 'test-token' };
  try {
    await put(join(root, 'package.json'), '{"type":"module"}');
    await put(join(root, 'wrangler.json'), JSON.stringify({ name: 'test-diary', compatibility_date: '2026-10-25' }));
    await put(join(root, 'tsconfig.json'), JSON.stringify({ extends: 'astro/tsconfigs/strict' }));
    await put(join(root, 'astro.config.mjs'), "export default { output: 'static' };\n");
    await put(join(root, 'src/config/content.config.ts'), "export const contentConfig = { notesDir: './notes' };\n");
    await put(join(root, 'notes/.obsidian/hidden.md'), '---\npublish: true\n---\nhidden');
    await put(join(root, 'notes/draft.md'), '---\npublish: false\n---\ndraft');
    await put(join(root, 'notes/日记/day.md'), '---\ntitle: Day\ndate: "2026-01-01"\npublish: true\n---\nHello');
    await put(join(root, 'public/visible.txt'), 'visible');
    await mkdir(runtimeRoot, { recursive: true });
    await symlink(join(project, 'node_modules'), join(runtimeRoot, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
    await symlink(join(project, 'tools'), join(runtimeRoot, 'tools'), process.platform === 'win32' ? 'junction' : 'dir');
    await run({ root, runtimeRoot, dataDir, env });
  } finally {
    assert(workspace.startsWith(systemTemp));
    await rm(workspace, { recursive: true, force: true });
  }
}

function runner(events, fail) {
  return async (script, args, options) => {
    const operation = script.includes('wrangler') ? 'deploy' : args[0];
    events.push({ operation, args, cwd: options.cwd, env: options.env, nodeArgs: options.nodeArgs });
    if (operation === 'build') {
      assert.equal(options.env.CLOUDFLARE_API_TOKEN, undefined);
      assert.equal(options.env.CLOUDFLARE_ACCOUNT_ID, undefined);
      assert.deepEqual(await json(options.env.PUBLISHED_NOTES_FILE), ['日记/day.md']);
      await put(join(options.env.PUBLISHED_NOTES_FILE, '../dist/index.html'), '<html>built</html>');
    } else {
      assert.equal(options.env.CLOUDFLARE_API_TOKEN, 'test-token');
      assert.equal(options.env.CLOUDFLARE_ACCOUNT_ID, 'test-account');
    }
    if (operation === fail) throw new Error(`${operation} failed`);
  };
}

test('publisher scans publish:true manifest, builds in reused symlink workspace and deploys dist', async () => fixture(async (options) => {
  const events = [];
  const result = await publish(options, runner(events));
  assert.deepEqual(events.map((event) => event.operation), ['build', 'deploy']);
  assert.equal(result.notesCount, 1);
  assert.deepEqual(await json(result.manifestPath), ['日记/day.md']);
  const deployArgs = events[1].args;
  assert.equal(deployArgs[0], 'deploy');
  assert.equal(deployArgs[deployArgs.indexOf('--config') + 1], await realpathOrSame(join(options.root, 'wrangler.json')));
  assert.equal(deployArgs[deployArgs.indexOf('--assets') + 1], result.distDir);
  assert(!deployArgs.includes('--dry-run'));
  assert.deepEqual(events[0].nodeArgs, ['--preserve-symlinks']);
  assert((await lstat(join(options.dataDir, 'workspace/src'))).isSymbolicLink());
  assert((await lstat(join(options.dataDir, 'workspace/public'))).isSymbolicLink());
  assert((await lstat(join(options.dataDir, 'workspace/node_modules'))).isSymbolicLink());
  assert(!(await lstat(join(options.dataDir, 'workspace/tsconfig.json'))).isSymbolicLink());
  assert(!(await lstat(join(options.dataDir, 'workspace/package.json'))).isSymbolicLink());
}));

test('reused workspace replaces pre-existing manifest symlinks without writing through to read-only theme files', async () => fixture(async (options) => {
  const { chmod } = await import('node:fs/promises');
  const workspace = join(options.dataDir, 'workspace');
  await mkdir(workspace, { recursive: true });
  const target = join(options.root, 'tsconfig.json');
  await chmod(target, 0o444);
  try {
    let linked = true;
    try { await symlink(target, join(workspace, 'tsconfig.json'), 'file'); }
    catch (error) { if (error.code === 'EPERM') linked = false; else throw error; }
    await publish(options, runner([]));
    if (linked) assert(!(await lstat(join(workspace, 'tsconfig.json'))).isSymbolicLink());
    assert.equal(await readFile(join(workspace, 'tsconfig.json'), 'utf8'), await readFile(target, 'utf8'));
  } finally {
    await chmod(target, 0o644);
  }
}));

async function realpathOrSame(path) {
  const { realpath } = await import('node:fs/promises');
  return realpath(path);
}

test('dry-run passes --dry-run to wrangler and build-only skips wrangler', async () => fixture(async (options) => {
  const dryEvents = [];
  await publish({ ...options, mode: 'dry-run' }, runner(dryEvents));
  assert.deepEqual(dryEvents.map((event) => event.operation), ['build', 'deploy']);
  assert(dryEvents[1].args.includes('--dry-run'));

  const buildEvents = [];
  await publish({ ...options, mode: 'build-only' }, runner(buildEvents));
  assert.deepEqual(buildEvents.map((event) => event.operation), ['build']);
}));

test('malformed frontmatter or build/deploy failure exits immediately without proceeding', async () => fixture(async (options) => {
  await put(join(options.root, 'notes/broken.md'), '---\npublish: [true\n---\nbroken');
  const events = [];
  await assert.rejects(publish(options, runner(events)), /Invalid frontmatter/);
  assert.deepEqual(events, []);

  await rm(join(options.root, 'notes/broken.md'));
  const buildFailEvents = [];
  await assert.rejects(publish(options, runner(buildFailEvents, 'build')), /build failed/);
  assert.deepEqual(buildFailEvents.map((event) => event.operation), ['build']);
}));

test('real astro build compiles only published notes via native glob() and reused workspace', { timeout: 90000 }, async () => fixture(async (options) => {
  await cp(join(project, 'src'), join(options.root, 'src'), { recursive: true });
  await cp(join(project, 'public'), join(options.root, 'public'), { recursive: true });
  await cp(join(project, 'tools/lib'), join(options.root, 'tools/lib'), { recursive: true });
  await cp(join(project, 'astro.config.mjs'), join(options.root, 'astro.config.mjs'));
  await put(join(options.root, 'src/config/content.config.ts'), "export const contentConfig = { notesDir: './notes' };\n");
  await put(join(options.root, 'notes/draft.md'), '---\npublish: false\n---\nSECRET_DRAFT_CONTENT');
  await put(join(options.root, 'notes/日记/day.md'), '---\ntitle: Published Day\ndate: "2026-01-01"\npublish: true\n---\nPUBLIC_BODY');
  await put(join(options.root, 'notes/[2026]/note (1).md'), '---\ntitle: Special Glob Chars\ndate: "2026-01-02"\nslug: special-glob\npublish: true\n---\nESCAPED_GLOB_BODY');

  const result = await publish({ ...options, mode: 'build-only' });
  assert.equal(result.notesCount, 2);
  assert.deepEqual(await json(result.manifestPath), ['[2026]/note (1).md', '日记/day.md']);
  assert.match(await readFile(join(result.distDir, 'index.html'), 'utf8'), /Published Day/);
  assert.match(await readFile(join(result.distDir, 'posts/日记/day/index.html'), 'utf8'), /PUBLIC_BODY/);
  assert.match(await readFile(join(result.distDir, 'posts/special-glob/index.html'), 'utf8'), /ESCAPED_GLOB_BODY/);
  await assert.rejects(readFile(join(result.distDir, 'posts/draft/index.html')), /ENOENT/);
  await assert.rejects(readFile(join(options.root, 'node_modules/astro/package.json')), /ENOENT/);

  // Empty manifest produces an empty posts collection without failing.
  await put(join(options.root, 'notes/日记/day.md'), '---\npublish: false\n---\nWITHDRAWN');
  await put(join(options.root, 'notes/[2026]/note (1).md'), '---\npublish: false\n---\nWITHDRAWN');
  const emptyResult = await publish({ ...options, mode: 'build-only' });
  assert.equal(emptyResult.notesCount, 0);
  assert.doesNotMatch(await readFile(join(emptyResult.distDir, 'index.html'), 'utf8'), /Published Day/);
  await assert.rejects(readFile(join(emptyResult.distDir, 'posts/日记/day/index.html')), /ENOENT/);
}));

test('the synchronous process runner propagates non-zero exit codes', async () => fixture(async ({ root }) => {
  const script = join(root, 'fail.mjs');
  await put(script, 'process.exit(2);');
  await assert.rejects(runProcess(script, [], { cwd: root, env: process.env }), /failed \(2\)/);
}));

test('Compose settings and pinned Dockerfile configuration match one-shot DSM execution', async () => {
  const dockerignore = await readFile(join(project, '.dockerignore'), 'utf8');
  assert.doesNotMatch(dockerignore, /[^\x09\x0a\x0d\x20-\x7e]/);
  assert.match(dockerignore, /^tools\/test\/$/m);
  assert(dockerignore.indexOf('tools/test/') > dockerignore.indexOf('!tools/**'));
  const compose = YAML.parse(await readFile(join(project, 'examples/deployment/compose.yaml'), 'utf8'));
  const service = compose.services.publisher;
  assert.equal(service.restart, undefined);
  assert.equal(service.environment.CRON_SCHEDULE, undefined);
  assert.equal(service.environment.TZ, undefined);
  assert.equal(service.volumes[0].read_only, true);
  assert.equal(service.volumes[0].target, '/theme');
  assert.equal(service.volumes[1].target, '/theme/src/content/posts');
  assert.equal(service.volumes[1].read_only, true);
  const dockerfile = await readFile(join(project, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /FROM node:22\.22\.0-bookworm-slim/);
  assert.doesNotMatch(dockerfile, /supercronic|scheduler|CRON_SCHEDULE/i);
  assert.match(dockerfile, /command -v flock/);
  assert.match(dockerfile, /ENTRYPOINT \["node", "tools\/deploy\.mjs"\]/);
  assert.doesNotMatch(dockerfile, /COPY (src|public|astro\.config)/);
  assert.match(dockerfile, /^COPY tools\/lib \.\/tools\/lib$/m);
});

test('GitHub Actions publish workflow and example template stay synchronized and valid', async () => {
  const workflowText = await readFile(join(project, '.github/workflows/publish.yml'), 'utf8');
  const exampleText = await readFile(join(project, 'examples/deployment/publish.yml'), 'utf8');
  assert.equal(exampleText, workflowText);
  const workflow = YAML.parse(workflowText);
  assert.deepEqual(workflow.on.push.branches, ['main', 'master']);
  assert.equal(workflow.on.schedule[0].cron, '0 11 * * *');
  assert.equal(workflow.on.workflow_dispatch.inputs.dry_run.default, false);
  const publishStep = workflow.jobs.publish.steps.find((step) => step.name === 'Check, build, and publish');
  assert.match(publishStep.run, /npm run deploy:dry-run/);
  assert.match(publishStep.run, /npm run deploy\b/);
  assert.match(publishStep.run, /npm run build/);
});
