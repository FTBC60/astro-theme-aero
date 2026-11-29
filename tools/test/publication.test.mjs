import assert from 'node:assert/strict';
import test from 'node:test';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'astro/zod';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { noteId } from '../../src/lib/note-assets.mjs';
import { inside } from '../lib/paths.mjs';
import { isPublishedNote, parseNoteFrontmatter, scanPublishedNotes } from '../lib/note-publication.mjs';
import { publish, runProcess } from '../lib/publisher.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const cache = join(project, '.astro');
const put = async (path, content) => { await mkdir(resolve(path, '..'), { recursive: true }); await writeFile(path, content); };

test('note frontmatter preserves date-shaped strings through Obsidian YAML rewrites', () => {
  const quoted = 'title: "2026-10-29"\ndate: "2026-10-29"\nupdated: "2026-11-01"\npublish: true\nslug: "2026-10-29"\ntags: [日记]\ndescription: "日记一篇"\nexcerpt: "2026-10-29 日记"';
  const rewritten = 'title: 2026-10-29\ndate: 2026-10-29\nupdated: 2026-11-01\npublish: true\nslug: 2026-10-29\ntags:\n  - 日记\ndescription: 日记一篇\nexcerpt: 2026-10-29 日记';
  const expected = parseNoteFrontmatter(`---\n${quoted}\n---\nLine one\nLine two`, 'quoted.md');
  for (const eol of ['\n', '\r\n']) {
    for (const prefix of ['', '\uFEFF', '\n']) {
      const contents = prefix + `---\n${rewritten}\n---\nLine one\nLine two`.replaceAll('\n', eol);
      const parsed = parseNoteFrontmatter(contents, 'rewritten.md');
      assert.deepEqual(parsed.frontmatter, expected.frontmatter);
      assert.equal(parsed.rawFrontmatter, parseFrontmatter(contents).rawFrontmatter);
      assert.equal(parsed.content, parseFrontmatter(contents).content);
      assert.equal(typeof parsed.frontmatter.title, 'string');
      assert.equal(typeof parsed.frontmatter.slug, 'string');
      assert.equal(isPublishedNote(parsed.frontmatter), true);
    }
  }
  const parsed = expected.frontmatter;
  const dates = z.object({ date: z.coerce.date(), updated: z.coerce.date() }).parse(parsed);
  assert.equal(dates.date.toISOString(), '2026-10-29T00:00:00.000Z');
  assert.equal(dates.updated.toISOString(), '2026-11-01T00:00:00.000Z');
});

test('note frontmatter retains plain notes, YAML merges and TOML framing', () => {
  for (const source of ['Plain note\nSecond line', '---\n---\nBody', '+++\ntitle = "2026-10-29"\nslug = "2026-10-29"\ndate = 2026-10-29\npublish = true\n+++\nBody']) {
    assert.deepEqual(parseNoteFrontmatter(source, 'note.md'), parseFrontmatter(source));
  }
  const { frontmatter } = parseNoteFrontmatter('---\ndefaults: &defaults\n  tags: [日记]\n<<: *defaults\ntitle: 2026-10-29\nslug: 2026-10-29\npublish: TRUE\n---\nBody', 'merged.md');
  assert.deepEqual(frontmatter.tags, ['日记']);
  assert.equal(frontmatter.title, '2026-10-29');
  assert.equal(frontmatter.slug, '2026-10-29');
  assert.equal(isPublishedNote(frontmatter), true);
});

test('note IDs reject non-string slug values before coercion', () => {
  for (const slug of [[], ['day'], {}, { day: true }, new Date('2026-10-29'), 123, true, false, null]) {
    assert.throws(() => noteId('folder/day.md', { slug }), /slug.*string/i);
  }
  assert.equal(noteId('folder/day.md', {}), 'folder/day');
  assert.equal(noteId('folder/day.md', { slug: '' }), 'folder/day');
  assert.equal(noteId('folder/day.md', { slug: '2026-10-29' }), '2026-10-29');
  assert.equal(noteId('folder/day.md', { slug: '中文/第二篇' }), '中文/第二篇');
});

test('scanPublishedNotes skips unpublished, hidden, and non-boolean publish values and fails on broken frontmatter', async () => {
  await mkdir(cache, { recursive: true });
  const notes = await mkdtemp(join(cache, 'scan-notes-test-'));
  try {
    await put(join(notes, '00-plain.md'), 'PRIVATE_PLAIN\n![missing](missing.png)');
    const rejected = ['publish: false', 'publish: False', 'publish: FALSE', '', 'publish: "true"', 'publish: "True"', 'publish: "TRUE"', 'publish: 1', 'publish: yes', 'Publish: true'];
    for (const [index, field] of rejected.entries()) {
      await put(join(notes, `01-private-${index}.md`), `---\n${field}\nslug: shared\ncover: missing.png\n---\nPRIVATE_NOTE`);
    }
    for (const [index, value] of ['true', 'True', 'TRUE'].entries()) {
      await put(join(notes, `published-${index}.md`), `---\ntitle: Published\ndate: "2026-10-29"\npublish: ${value}\n---\nPUBLIC_BODY`);
    }
    await put(join(notes, '.hidden/published.md'), '---\npublish: true\n---\nHIDDEN_NOTE');
    assert.deepEqual(scanPublishedNotes(notes), ['published-0.md', 'published-1.md', 'published-2.md']);

    const broken = join(notes, 'broken.md');
    for (const content of ['---\npublish: [true\n---\nBROKEN', '---\npublish: false\npublish: true\n---\nBROKEN', '---\npublish: true\ntitle: Incomplete']) {
      await put(broken, content);
      assert.throws(() => scanPublishedNotes(notes), (error) => {
        assert.match(error.message, /frontmatter/i);
        assert(error.message.includes(broken));
        return true;
      });
    }
  } finally { assert(inside(cache, notes)); await rm(notes, { recursive: true, force: true }); }
});

test('publisher builds mixed Vaults with Obsidian date-shaped fields, attachments, withdrawals and fails fast', { timeout: 120000 }, async () => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(cache, 'publication-test-'));
  const notes = join(root, 'notes');
  try {
    for (const folder of ['src', 'public', 'tools/lib']) await cp(join(project, folder), join(root, folder), { recursive: true });
    for (const name of ['package.json', 'package-lock.json', 'tsconfig.json', 'astro.config.mjs', '.gitignore', 'wrangler.json']) await cp(join(project, name), join(root, name));
    await put(join(root, 'src/config/content.config.ts'), "export const contentConfig = { notesDir: './notes' };\n");
    const note = join(notes, '2026-10-29/2026-10-29.md');
    const photo = join(notes, '2026-10-29/photo.svg');
    const photoBytes = '<svg xmlns="http://www.w3.org/2000/svg"><text>Public photo</text></svg>';
    await put(note, '---\ntitle: 2026-10-29\ndate: 2026-10-29\nupdated: 2026-11-01\npublish: TRUE\nslug: 2026-10-29\ntags: [PublicTag]\ncover: ./photo.svg\n---\nPUBLIC_DIARY\n![photo](./photo.svg)\n[Other](../other.md)');
    await put(photo, photoBytes);
    await put(join(notes, 'other.md'), '---\ntitle: Other\ndate: "2026-10-28"\npublish: True\n---\nOTHER_PUBLIC_NOTE');
    await put(join(notes, 'plain.md'), 'PRIVATE_PLAIN_WITHOUT_METADATA');
    await put(join(notes, 'private.md'), '---\npublish: "true"\nslug: 2026-10-29\ntags: [PrivateTag]\ncover: missing.png\n---\nPRIVATE_BODY\n![missing](missing.png)');
    const dataDir = join(root, 'publisher-data');
    const options = { root, runtimeRoot: project, dataDir, env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: 'test-account', CLOUDFLARE_API_TOKEN: 'test-token' } };
    let uploads = 0;
    const run = async (script, args, command) => {
      if (!script.includes('wrangler')) return runProcess(script, args, command);
      uploads++;
      assert.equal(args[args.indexOf('--assets') + 1], join(dataDir, 'dist'));
    };
    await publish(options, run);
    assert.equal(uploads, 1);
    assert.equal(await readFile(join(dataDir, 'dist/posts/2026-10-29/photo.svg'), 'utf8'), photoBytes);
    const html = await readFile(join(dataDir, 'dist/posts/2026-10-29/index.html'), 'utf8');
    assert.match(html, /PUBLIC_DIARY/);
    assert.match(html, /href="\/posts\/other\/"/);
    assert.match(await readFile(join(dataDir, 'dist/index.html'), 'utf8'), /src="\/posts\/2026-10-29\/photo\.svg"/);
    for (const path of ['index.html', 'archives/index.html', 'posts/other/index.html']) {
      assert.doesNotMatch(await readFile(join(dataDir, 'dist', path), 'utf8'), /PRIVATE_|PrivateTag/);
    }
    await assert.rejects(readFile(join(dataDir, 'dist/tags/privatetag/index.html')), /ENOENT/);
    await put(note, '---\npublish: false\n---\nPRIVATE_AFTER_WITHDRAWAL');
    await publish(options, run);
    assert.equal(uploads, 2);
    await assert.rejects(readFile(join(dataDir, 'dist/posts/2026-10-29/index.html')), /ENOENT/);
    await assert.rejects(readFile(join(dataDir, 'dist/posts/2026-10-29/photo.svg')), /ENOENT/);
    await assert.rejects(readFile(join(dataDir, 'dist/tags/publictag/index.html')), /ENOENT/);
    assert.doesNotMatch(await readFile(join(dataDir, 'dist/archives/index.html'), 'utf8'), /2026-10-29/);
    await put(note, '---\npublish: true\ntitle: []\ndate: invalid\n---\nBROKEN_PUBLISHED');
    await assert.rejects(publish(options, run), /build failed/);
    assert.equal(uploads, 2);
  } finally { assert(inside(cache, root)); await rm(root, { recursive: true, force: true }); }
});
