import { posix } from 'node:path';
import { slug } from 'github-slugger';

const stateKey = Symbol.for('aero.noteAssetsState');

/** Shared state bridging the Astro integration and content loader within one process. */
export function getNoteAssetsState() {
  return globalThis[stateKey];
}

export function setNoteAssetsState(state) {
  globalThis[stateKey] = state;
}

/** Create per-sync caches to avoid redundant filesystem reads and parsing. */
export function createResourceCache() {
  return {
    realpath: new Map(),
    stat: new Map(),
    lstat: new Map(),
    readdir: new Map(),
    notes: new Map(),
    packages: new Map(),
  };
}

export function clearResourceCache(cache) {
  for (const map of Object.values(cache)) map.clear();
}

export function memoize(map, key, compute) {
  let pending = map.get(key);
  if (!pending) {
    pending = compute().catch((error) => {
      map.delete(key);
      throw error;
    });
    map.set(key, pending);
  }
  return pending;
}

export function noteId(path, frontmatter) {
  if (frontmatter.slug !== undefined && typeof frontmatter.slug !== 'string') {
    throw new Error(`Invalid slug in "${path}": expected a string`);
  }
  return frontmatter.slug || path.replace(/\.md$/, '').split('/').map((part) => slug(part)).join('/').replace(/\/index$/, '');
}

export function validatePostId(id) {
  if (!id || /[\\%?#\u0000-\u001f]/.test(id) || id.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new Error(`Invalid post ID "${id}": use ordinary path segments without %, #, ? or backslashes`);
  }
}

/** Check the complete plan before writing any attachments. */
export function assetPlan(assets, postIds, generatedTargets = []) {
  const targets = new Map();
  const pages = postIds.map((id) => `posts/${id}/index.html`);
  const generated = generatedTargets.map(target => ({ target, source: '<generated>' }));
  for (const asset of [...pages.map((target) => ({ target, source: '<article>' })), ...assets, ...generated]) {
    const parts = asset.target.split('/');
    if (parts.some((part) => !part || part === '.' || part === '..' || part.includes('\\'))) throw new Error(`Invalid attachment output: ${asset.target}`);
    const key = asset.target.normalize('NFC').toLowerCase();
    const existing = targets.get(key);
    if (existing && (existing.source !== asset.source || existing.target !== asset.target)) throw new Error(`Attachment output collision: ${asset.target}`);
    targets.set(key, asset);
  }
  for (const [target] of targets) {
    const parts = target.split('/');
    for (let i = 1; i < parts.length; i++) if (targets.has(parts.slice(0, i).join('/'))) throw new Error(`Attachment file/directory collision: ${target}`);
  }
  return [...targets.values()].filter((asset) => asset.source !== '<article>' && asset.source !== '<generated>');
}

/** Deduplicate batch tool metadata and validate cross-note output collisions once before saving. */
export function finalizeResourcePlan({ assets, toolEntries, archives, postIds }) {
  const selectedEntries = new Map();
  for (const record of toolEntries) {
    const previous = selectedEntries.get(record.entry);
    if (previous && JSON.stringify(previous.files) !== JSON.stringify(record.files)) {
      throw new Error(`Invalid attachment plan: conflicting tool membership: ${record.entry}`);
    }
    selectedEntries.set(record.entry, record);
  }
  const selectedArchives = new Map();
  for (const archive of archives) {
    const previous = selectedArchives.get(archive.target);
    if (previous && JSON.stringify(previous) !== JSON.stringify(archive)) {
      throw new Error(`Invalid tool archive: conflicting selections: ${archive.target}`);
    }
    selectedArchives.set(archive.target, archive);
  }
  const archiveList = [...selectedArchives.values()];
  return {
    assets: assetPlan(assets, postIds, archiveList.map(archive => archive.target)),
    toolEntries: [...selectedEntries.values()],
    archives: archiveList,
  };
}

/** Build the active delivery plan from resources collected during the current compilation. */
export function applyCollectedResources(state) {
  const entries = [...state.collected.values()];
  state.plan = finalizeResourcePlan({
    assets: entries.flatMap(entry => entry.assets),
    toolEntries: entries.flatMap(entry => entry.toolEntries),
    archives: entries.flatMap(entry => entry.archives),
    postIds: entries.map(entry => entry.id),
  });
  state.delivery = resourceDelivery(state.plan);
}

/** Query verified resources for Dev routing and enumerate the identical Build outputs. */
export function resourceDelivery(plan) {
  const entries = new Set(plan.toolEntries.map(record => record.entry));
  const packageTargets = new Set(plan.toolEntries.flatMap(record => record.files.map(file =>
    posix.join(posix.dirname(record.entry), file))));
  const outputs = [
    ...plan.assets.map(asset => ({ ...asset, kind: 'file', packageMember: packageTargets.has(asset.target) })),
    ...plan.archives.map(archive => ({ ...archive, kind: 'archive' })),
  ];
  const byTarget = new Map(outputs.map(output => [output.target, output]));
  const assetSources = new Map(plan.assets.map(asset => [asset.target, asset.source]));
  return {
    resolve(target, packagesOnly = false) {
      const entry = target.endsWith('/') ? `${target}index.html` : null;
      const mapped = entry && entries.has(entry) ? entry : target;
      const output = byTarget.get(mapped);
      if (!output || (packagesOnly && output.kind === 'file' && !output.packageMember)) return undefined;
      return output;
    },
    outputs() { return outputs; },
    assetSources() { return assetSources; },
  };
}
