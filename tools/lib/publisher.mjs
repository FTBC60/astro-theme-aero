import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, readlink, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveNotesDir } from './paths.mjs';
import { scanPublishedNotes } from './note-publication.mjs';

export async function runProcess(script, args, { cwd, env, nodeArgs = [] }) {
  const result = spawnSync(process.execPath, [...nodeArgs, script, ...args], { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${basename(script)} ${args[0] || ''} failed (${result.signal || result.status})`);
  }
}

async function ensureSymlink(target, linkPath, type) {
  try {
    const info = await lstat(linkPath);
    if (info.isSymbolicLink() && resolve(await readlink(linkPath)) === resolve(target)) return;
    await rm(linkPath, { recursive: true, force: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await symlink(target, linkPath, type);
}

async function prepareWorkspace(root, runtimeRoot, workspace, distDir) {
  await mkdir(workspace, { recursive: true });
  const dirType = process.platform === 'win32' ? 'junction' : 'dir';
  await ensureSymlink(join(root, 'src'), join(workspace, 'src'), dirType);
  await ensureSymlink(join(root, 'public'), join(workspace, 'public'), dirType);
  await ensureSymlink(join(runtimeRoot, 'tools'), join(workspace, 'tools'), dirType);
  await ensureSymlink(join(runtimeRoot, 'node_modules'), join(workspace, 'node_modules'), dirType);
  // Unlink any pre-existing symlinks before copying/writing so read-only /theme targets are never opened for write.
  for (const name of ['tsconfig.json', 'package.json']) {
    const dest = join(workspace, name);
    await rm(dest, { recursive: true, force: true });
    await copyFile(join(root, name), dest);
  }
  // Add explicit .ts extensions in the workspace copy so Node --preserve-symlinks loads astro.config.mjs without Vite's symlink-dereferencing fallback.
  const projectConfig = (await readFile(join(root, 'astro.config.mjs'), 'utf8')).replace(
    /(['"])(\.[^'"]+)\1/g,
    (match, quote, spec) => (existsSync(join(root, `${spec}.ts`)) ? `${quote}${spec}.ts${quote}` : match),
  );
  await rm(join(workspace, 'astro.project.config.mjs'), { recursive: true, force: true });
  await writeFile(join(workspace, 'astro.project.config.mjs'), projectConfig);
  await rm(join(workspace, 'astro.config.mjs'), { recursive: true, force: true });
  await writeFile(
    join(workspace, 'astro.config.mjs'),
    `import config from './astro.project.config.mjs';\n`
      + `export default {\n`
      + `  ...config,\n`
      + `  root: ${JSON.stringify(workspace)},\n`
      + `  publicDir: './public/',\n`
      + `  outDir: ${JSON.stringify(distDir)},\n`
      + `  cacheDir: ${JSON.stringify(join(workspace, '.astro/cache'))},\n`
      + `  vite: { ...config.vite, resolve: { ...config.vite?.resolve, preserveSymlinks: true } },\n`
      + `};\n`,
  );
}

/** Execute the 3-step static publication pipeline: scan manifest, Astro build, Wrangler deploy. */
export async function publish(
  {
    root,
    runtimeRoot = fileURLToPath(new URL('../../', import.meta.url)),
    dataDir,
    mode = 'deploy',
    env = process.env,
  },
  run = runProcess,
) {
  if (!['deploy', 'dry-run', 'build-only'].includes(mode)) throw new Error(`Unknown publish mode: ${mode}`);
  root = await realpath(root);
  runtimeRoot = await realpath(runtimeRoot);
  dataDir = resolve(dataDir);
  await mkdir(dataDir, { recursive: true });
  dataDir = await realpath(dataDir);

  console.log(`[publisher] Starting ${mode} (theme: ${root}).`);
  const { contentConfig } = await import(pathToFileURL(join(root, 'src/config/content.config.ts')).href);
  const notesDir = await resolveNotesDir(root, contentConfig.notesDir);

  // Task 1: scan notesDir Frontmatter for publish: true and write manifest JSON.
  const files = scanPublishedNotes(notesDir);
  const manifestPath = join(dataDir, 'published-notes.json');
  await writeFile(manifestPath, JSON.stringify(files, null, 2) + '\n');
  console.log(`[publisher] Manifest written (${files.length} published note(s)): ${manifestPath}`);

  // Task 2: build static dist via zero-copy symlinked workspace.
  const workspace = join(dataDir, 'workspace');
  const distDir = join(dataDir, 'dist');
  await rm(distDir, { recursive: true, force: true });
  await prepareWorkspace(root, runtimeRoot, workspace, distDir);

  const buildEnv = {
    ...env,
    CI: 'true',
    WRANGLER_SEND_METRICS: 'false',
    THEME_DIR: root,
    PUBLISHED_NOTES_FILE: manifestPath,
  };
  delete buildEnv.CLOUDFLARE_API_TOKEN;
  delete buildEnv.CLOUDFLARE_ACCOUNT_ID;

  console.log('[publisher] Running astro build.');
  await run(join(runtimeRoot, 'node_modules/astro/bin/astro.mjs'), ['build', '--root', workspace], {
    cwd: workspace,
    env: buildEnv,
    nodeArgs: ['--preserve-symlinks'],
  });

  // Task 3: deploy dist to Cloudflare Worker with Wrangler.
  if (mode !== 'build-only') {
    const wranglerArgs = [
      'deploy',
      '--config', join(root, 'wrangler.json'),
      '--assets', distDir,
      ...(mode === 'dry-run' ? ['--dry-run'] : []),
    ];
    console.log(`[publisher] Running wrangler ${mode === 'dry-run' ? 'dry-run' : 'deploy'}.`);
    await run(join(runtimeRoot, 'node_modules/wrangler/bin/wrangler.js'), wranglerArgs, {
      cwd: workspace,
      env: { ...env, CI: 'true' },
    });
  }

  console.log(`[publisher] Finished ${mode}.`);
  return { mode, manifestPath, distDir, notesCount: files.length };
}
