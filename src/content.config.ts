import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { escapePath } from 'tinyglobby';
import { contentConfig } from './config/content.config';
import { applyCollectedResources, clearResourceCache, getNoteAssetsState, noteId, validatePostId } from './lib/note-assets.mjs';
import { resolveNotesDir } from '../tools/lib/paths.mjs';
import { normalizeObsidianText, noteAssetsIntegrationName } from './lib/note-compilation.mjs';

const projectRoot = process.env.THEME_DIR || fileURLToPath(new URL('..', import.meta.url));
const notesRoot = await resolveNotesDir(projectRoot, contentConfig.notesDir);
const manifestFile = process.env.PUBLISHED_NOTES_FILE;
const publishedNotes: string[] = manifestFile
  ? JSON.parse(readFileSync(manifestFile, 'utf8'))
  : (await import('../tools/lib/note-publication.mjs')).scanPublishedNotes(notesRoot);

const obsidianText = z.union([
  z.string(),
  z.date().transform((value) => value.toISOString().slice(0, 10)),
]);

const baseLoader = glob({
  pattern: publishedNotes.map((file) => escapePath(file)),
  base: pathToFileURL(notesRoot),
  generateId({ entry, data }) {
    const slug = normalizeObsidianText(data.slug);
    const id = noteId(entry, { ...data, slug });
    validatePostId(id);
    return id;
  },
});

const posts = defineCollection({
  loader: {
    name: 'aero-notes',
    async load(context) {
      if (!context.config.integrations.some(({ name }) => name === noteAssetsIntegrationName)) {
        throw new Error('Note compilation requires the noteAssets integration in astro.config.mjs');
      }
      const state = getNoteAssetsState();
      clearResourceCache(state.cache);
      state.errors.clear();
      state.collected.clear();
      // Force full Markdown re-rendering so external dependencies never read stale cached HTML.
      context.store.clear();
      let syncing = true;
      const store = new Proxy(context.store, {
        get(target, prop, receiver) {
          if (prop === 'set') {
            return (entry: Parameters<typeof context.store.set>[0]) => {
              const existing = target.get(entry.id);
              if (existing && existing.filePath && entry.filePath && existing.filePath !== entry.filePath) {
                throw new Error(`Duplicate note ID "${entry.id}" in ${entry.filePath}`);
              }
              if (state.errors.size > 0) {
                const [first] = state.errors.values();
                state.errors.clear();
                throw first;
              }
              const changed = target.set(entry);
              if (!syncing) applyCollectedResources(state);
              return changed;
            };
          }
          if (prop === 'delete') {
            return (key: string) => {
              target.delete(key);
              for (const [file, item] of state.collected) {
                if (item.id === key) state.collected.delete(file);
              }
              if (!syncing) applyCollectedResources(state);
            };
          }
          const value = Reflect.get(target, prop, receiver);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
      try {
        await baseLoader.load({ ...context, store });
      } finally {
        syncing = false;
      }
      applyCollectedResources(state);
    },
  },
  schema: z.object({
    title: obsidianText.pipe(z.string().min(1)),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    description: obsidianText.optional(),
    excerpt: obsidianText.optional(),
    cover: obsidianText.optional(),
    tags: z.array(z.string().trim().min(1)).default([]),
    publish: z.boolean().default(false),
  }),
});

export const collections = { posts };
