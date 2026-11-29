import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, posix, relative, sep } from 'node:path';
import { zipSync } from 'fflate';
import { createResourceCache, memoize } from './note-assets.mjs';
import { inside } from '../../tools/lib/paths.mjs';

export function checkedManifest(data, fail) {
  if (!data || typeof data !== 'object' || Array.isArray(data)
    || Object.keys(data).some(key => !['version', 'files', 'download'].includes(key))
    || data.version !== 1 || !Array.isArray(data.files) || !data.files.length
    || (Object.hasOwn(data, 'download') && typeof data.download !== 'boolean')) {
    fail('expected version: 1, a nonempty files array and optional boolean download');
  }
  if (!data.files.includes('index.html')) fail('files must include index.html');
  const seen = new Set();
  for (const file of data.files) {
    if (typeof file !== 'string' || /[\\:%?#\u0000-\u001f\u007f]/.test(file)
      || file.split('/').some(part => !part || part === '.' || part === '..')) fail(`invalid relative file path: ${JSON.stringify(file)}`);
    if (seen.has(file)) fail(`duplicate file: ${file}`);
    seen.add(file);
    if (file.toLowerCase() === 'manifest.json' || /\.(md|mdx|astro)$/i.test(file)) fail(`build metadata or source cannot be published: ${file}`);
  }
  const manifest = { version: 1, files: [...data.files] };
  if (Object.hasOwn(data, 'download')) manifest.download = data.download;
  return manifest;
}

// Check actual entries using per-build directory and lstat caches.
export async function checkedFile(root, file, fail, cache = createResourceCache()) {
  const name = relative(root, file);
  if (isAbsolute(name) || name === '..' || name.startsWith(`..${sep}`)) fail('file escapes notesDir');
  let parent = root;
  const parts = name.split(sep);
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index];
    const entries = await memoize(cache.readdir, parent, async () => new Set(await readdir(parent)));
    if (!entries.has(part)) fail(`missing file or incorrect path case: ${name}`);
    parent = join(parent, part);
    const info = await memoize(cache.lstat, parent, () => lstat(parent));
    if (info.isSymbolicLink()) fail(`symbolic links are not supported: ${name}`);
    if (index === parts.length - 1 ? !info.isFile() : !info.isDirectory()) fail(`not a regular file: ${name}`);
  }
  return file;
}

/** Expand one explicitly referenced package, caching verified directory manifests per build. */
export async function expandToolPackage({ entry, root, target }, cache = createResourceCache()) {
  const directory = dirname(entry);
  const manifest = join(directory, 'manifest.json');
  try { await memoize(cache.lstat, manifest, () => lstat(manifest)); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  const fail = (message) => { throw new Error(`Invalid tool package ${manifest}: ${message}`); };
  if (basename(entry) !== 'index.html') fail('a package must be referenced through index.html');
  const pkg = await memoize(cache.packages, directory, async () => {
    await checkedFile(root, manifest, fail, cache);
    let data;
    try { data = JSON.parse((await readFile(manifest, 'utf8')).replace(/^\uFEFF/, '')); }
    catch (error) { fail(`expected valid JSON: ${error.message}`); }
    const selection = checkedManifest(data, fail);
    const members = await Promise.all(selection.files.map(async (file) => ({
      file,
      source: await checkedFile(root, join(directory, ...file.split('/')), fail, cache),
    })));
    return { manifest: selection, members };
  });
  return {
    assets: pkg.members.map(({ file, source }) => ({ source, target: posix.join(posix.dirname(target), file) })),
    manifest: pkg.manifest,
  };
}

/** Generate deterministic ZIP bytes from pre-indexed source paths. */
export async function createToolArchive(archive, assetSources, root) {
  const entryDir = posix.dirname(archive.entry);
  const entries = await Promise.all([...archive.manifest.files].sort().map(async (file) => {
    const source = await realpath(assetSources.get(posix.join(entryDir, file)));
    if (!inside(root, source)) throw new Error(`Cannot create tool archive ${archive.target}: file escapes notesDir`);
    return [file, await readFile(source)];
  }));
  const manifestSource = await realpath(join(dirname(assetSources.get(archive.entry)), 'manifest.json'));
  if (!inside(root, manifestSource)) throw new Error(`Cannot create tool archive ${archive.target}: manifest escapes notesDir`);
  const files = Object.create(null);
  for (const [file, bytes] of entries) files[file] = bytes;
  files['manifest.json'] = await readFile(manifestSource);
  return zipSync(files, { level: 6, mtime: new Date(1980, 0, 1) });
}
