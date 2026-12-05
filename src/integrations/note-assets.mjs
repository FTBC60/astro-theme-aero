import { constants, createReadStream } from 'node:fs';
import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unified } from '@astrojs/markdown-remark';
import {
  createResourceCache,
  getNoteAssetsState,
  setNoteAssetsState,
} from '../lib/note-assets.mjs';
import { resolveNotesDir } from '../../tools/lib/paths.mjs';
import { noteAssetsIntegrationName, remarkNoteAssets } from '../lib/note-compilation.mjs';
import { createToolArchive } from '../lib/tool-package.mjs';
import { siteConfig } from '../config/site.config.ts';
import { getUi } from '../i18n/ui.ts';

const types = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4' };
Object.assign(types, { '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm' });

export default function noteAssets(settings) {
  let config;
  const serveAssets = (packagesOnly = false) => async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    try {
      const url = new URL(req.url, 'http://localhost');
      const prefix = config.base.replace(/\/$/, '');
      const path = decodeURIComponent(url.pathname);
      // Vite may already have removed the deployment base before this middleware.
      const target = (prefix && path.startsWith(`${prefix}/`) ? path.slice(prefix.length) : path).replace(/^\//, '');
      if (packagesOnly && !target.startsWith('posts/')) return next();
      const state = getNoteAssetsState();
      if (!state?.delivery) return next();
      const output = state.delivery.resolve(target, packagesOnly);
      if (!output) return next();
      if (output.kind === 'archive') {
        const bytes = await createToolArchive(output, state.delivery.assetSources());
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Length', bytes.byteLength);
        if (req.method === 'HEAD') return res.end();
        return res.end(bytes);
      }
      res.setHeader('Content-Type', types[extname(output.source).toLowerCase()] || 'application/octet-stream');
      res.setHeader('Content-Length', (await stat(output.source)).size);
      if (req.method === 'HEAD') return res.end();
      createReadStream(output.source).on('error', next).pipe(res);
    } catch (error) { next(error); }
  };
  return {
    name: noteAssetsIntegrationName,
    hooks: {
      'astro:config:setup': async ({ config: current, addWatchFile, updateConfig }) => {
        addWatchFile(new URL('src/config/content.config.ts', current.root));
        const projectRoot = process.env.THEME_DIR || fileURLToPath(current.root);
        const notesRoot = await resolveNotesDir(projectRoot, settings.notesDir);
        const ui = getUi(siteConfig.lang);
        const cache = createResourceCache();
        const errors = new Map();
        const collected = new Map();
        setNoteAssetsState({
          notesRoot,
          base: current.base,
          cache,
          errors,
          collected,
          delivery: null,
        });
        const options = current.markdown.processor.options;
        updateConfig({
          markdown: {
            processor: unified({
              ...options,
              remarkPlugins: [
                ...options.remarkPlugins,
                [remarkNoteAssets, {
                  notesRoot,
                  base: current.base,
                  downloadLabels: { html: ui.downloadHtml, zip: ui.downloadZip },
                  cache,
                  errors,
                  collected,
                }],
              ],
            }),
          },
          vite: {
            plugins: [{
              name: 'aero-tool-package-dev',
              apply: 'serve',
              enforce: 'post',
              configureServer(server) {
                // Run after Astro installs its Sec-Fetch guard, including Vite restarts.
                // Only explicitly planned files under package entries are handled here.
                return () => server.middlewares.stack.unshift({ route: '', handle: serveAssets(true) });
              },
            }],
          },
        });
      },
      'astro:config:done': ({ config: resolved }) => {
        config = resolved;
      },
      'astro:build:done': async ({ dir }) => {
        const state = getNoteAssetsState();
        const delivery = state?.delivery;
        if (!delivery) throw new Error('Note asset plan was not built; check src/content.config.ts');
        const assetSources = delivery.assetSources();
        const out = fileURLToPath(dir);

        for (const output of delivery.outputs()) {
          const destination = resolve(out, output.target);
          await mkdir(dirname(destination), { recursive: true });
          try {
            if (output.kind === 'archive') {
              await writeFile(destination, await createToolArchive(output, assetSources), { flag: 'wx' });
            } else {
              await copyFile(output.source, destination, constants.COPYFILE_EXCL);
            }
          } catch (error) {
            if (error.code === 'EEXIST') {
              throw new Error(`Attachment collides with a generated page or public file: ${output.target}`, { cause: error });
            }
            throw error;
          }
        }
      },
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(serveAssets());
      },
    },
  };
}
