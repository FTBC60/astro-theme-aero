import { relative } from 'node:path';
import { noteId, validatePostId } from './note-assets.mjs';
import { inside } from '../../tools/lib/paths.mjs';
import { createNoteResources } from './note-resources.mjs';

export const noteAssetsIntegrationName = 'aero-note-assets';

const encodedPath = (path) => path.split('/').map(encodeURIComponent).join('/');
const publishedAssetUrl = (url, note) => url.startsWith('./')
  ? `${note.base.replace(/\/$/, '')}/posts/${encodedPath(note.id)}/${url.slice(2)}` : url;
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** Restore YAML timestamp dates back to ISO date strings for Obsidian string fields. */
export function normalizeObsidianText(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

/**
 * Remark plugin that resolves Obsidian relative attachments, internal note links,
 * covers, and embedded HTML tools for notes under `notesRoot`.
 * Non-note Markdown pages (e.g. `about.md`) pass through untouched.
 */
export function remarkNoteAssets({
  notesRoot,
  base = '/',
  downloadLabels = { html: 'Download HTML', zip: 'Download ZIP' },
  cache,
  errors,
  collected,
}) {
  return async (tree, file) => {
    if (!file.path || !inside(notesRoot, file.path)) return;
    const frontmatter = file.data.astro?.frontmatter ?? {};
    if (frontmatter.publish !== true) {
      collected.delete(file.path);
      return;
    }
    try {
      const slug = normalizeObsidianText(frontmatter.slug);
      const id = noteId(relative(notesRoot, file.path).replaceAll('\\', '/'), { ...frontmatter, slug });
      validatePostId(id);
      const note = { id, root: notesRoot, file: file.path, base };
      const resources = createNoteResources(note, cache);
      const definitions = new Map();
      const collect = (node) => {
        if (node.type === 'definition') definitions.set(node.identifier.toLowerCase(), node);
        node.children?.forEach(collect);
      };
      collect(tree);
      const visit = async (node, insideLink = false) => {
        const additions = [];
        if (node.type === 'imageReference' || node.type === 'linkReference') {
          const definition = definitions.get(node.identifier.toLowerCase());
          if (definition) {
            node.type = node.type === 'imageReference' ? 'image' : 'link';
            node.url = definition.url;
            node.title = definition.title;
          } else if (node.type === 'imageReference' && node.alt?.startsWith('iframe:')) {
            throw new Error(`Missing iframe reference definition "${node.identifier}" in ${note.file}`);
          }
        }
        if (node.type === 'image' || node.type === 'link') {
          const tool = node.type === 'image' && node.alt?.startsWith('iframe:');
          const title = tool ? node.alt.slice('iframe:'.length).trim() : '';
          if (tool && !title) throw new Error(`Iframe title must not be empty in ${note.file}`);
          const resource = await resources.resolve(node.url, tool ? 'tool' : node.type);
          node.url = resource.url;
          const htmlLink = node.type === 'link' && node.url.startsWith('./') && /\.html$/i.test(node.url.split(/[?#]/, 1)[0]);
          const download = resource.download && {
            ...resource.download,
            label: downloadLabels[resource.download.kind],
          };
          if (download && (htmlLink || insideLink)) {
            additions.push({ type: 'text', value: ' ' }, {
              type: 'link',
              url: download.url,
              data: {
                hProperties: {
                  download: download.name,
                  className: ['aero-tool-download'],
                  'data-astro-reload': '',
                  'aria-label': `${download.label} ${download.name}`,
                },
              },
              children: [{ type: 'text', value: download.label }],
            });
          }
          if (htmlLink) {
            node.data ??= {};
            node.data.hProperties = {
              ...node.data.hProperties,
              target: '_blank',
              rel: 'noopener',
              'data-astro-reload': '',
            };
          }
          if (node.type === 'image') {
            // Images and frames must not resolve against the previous ClientRouter page.
            node.url = publishedAssetUrl(node.url, note);
            node.type = 'html';
            node.value = tool
              ? `<iframe src="${escapeHtml(node.url)}" title="${escapeHtml(title)}" sandbox="allow-scripts allow-downloads allow-same-origin" loading="lazy" referrerpolicy="no-referrer" class="aero-embedded-tool"></iframe>`
              : `<img src="${escapeHtml(node.url)}" alt="${escapeHtml(node.alt || '')}"${node.title ? ` title="${escapeHtml(node.title)}"` : ''} loading="lazy">`;
            if (tool && download && !insideLink) {
              const control = `<a class="aero-tool-download" href="${escapeHtml(download.url)}"`
                + ` download="${escapeHtml(download.name)}" data-astro-reload`
                + ` aria-label="${escapeHtml(download.label + ' ' + download.name)}">${escapeHtml(download.label)}</a>`;
              node.value = `<span class="aero-tool"><span class="aero-tool-toolbar"><span>${escapeHtml(title)}</span>${control}</span>${node.value}</span>`;
            }
            delete node.children;
          }
        }
        if (node.children) {
          const children = [];
          for (const child of node.children) {
            const after = await visit(child, insideLink || node.type === 'link');
            children.push(child);
            if (insideLink || node.type === 'link') additions.push(...after);
            else children.push(...after);
          }
          node.children = children;
        }
        return additions;
      };
      await visit(tree);
      if (frontmatter.cover) {
        const coverValue = normalizeObsidianText(frontmatter.cover);
        const { url: cover } = await resources.resolve(coverValue);
        frontmatter.cover = publishedAssetUrl(cover, note);
      }
      collected.set(file.path, { id, ...resources.finish() });
    } catch (error) {
      errors.set(file.path, error);
      throw error;
    }
  };
}
