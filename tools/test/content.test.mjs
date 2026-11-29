import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, readFile, writeFile, cp, rm, symlink } from 'node:fs/promises';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createMarkdownProcessor, parseFrontmatter } from '@astrojs/markdown-remark';
import { assetPlan, noteId } from '../../src/lib/note-assets.mjs';
import { inside, resolveNotesDir } from '../lib/paths.mjs';
import { remarkNoteAssets } from '../../src/lib/note-compilation.mjs';
import { createNoteResources } from '../../src/lib/note-resources.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const cache = join(project, '.astro');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const put = async (path, content) => { await mkdir(resolve(path, '..'), { recursive: true }); await writeFile(path, content); };
const exists = async (path) => readFile(path).then(() => true, () => false);

async function renderWithAssets({ notesRoot, base = '/blog/', file, markdown }) {
  const errors = new Map();
  const collected = new Map();
  const processor = await createMarkdownProcessor({
    remarkPlugins: [[remarkNoteAssets, { notesRoot, base, errors, collected }]],
  });
  const { frontmatter, content } = parseFrontmatter(markdown);
  const { code, metadata } = await processor.render(content, {
    frontmatter,
    fileURL: pathToFileURL(file),
  });
  return { html: code, metadata, resources: collected.get(file) };
}

test('attachment resolution, Markdown references, covers and output conflicts', async () => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(cache, 'asset-test-'));
  try {
    const file = join(root, 'day/day.md');
    await put(file, '');
    await put(join(root, 'day/图 片.png'), png);
    await put(join(root, 'shared/file.txt'), 'shared');
    const note = { root, file, id: '日记/day', base: '/blog/' };
    const resources = createNoteResources(note);
    assert.equal((await resources.resolve('./图%20片.png')).url, './%E5%9B%BE%20%E7%89%87.png');
    assert.equal((await resources.resolve('../shared/file.txt#section')).url, './_attachments/shared/file.txt#section');
    assert.equal((await resources.resolve('https://example.com/photo.jpg')).url, 'https://example.com/photo.jpg');
    assert.equal((await resources.resolve('/image/cover.jpg')).url, '/blog/image/cover.jpg');
    assert.equal(resources.finish().assets.length, 2);
    await assert.rejects(createNoteResources(note).resolve('missing.jpg'), /Missing attachment/);
    await assert.rejects(createNoteResources(note).resolve('../../package.json'), /escapes notesDir/);
    await assert.rejects(resolveNotesDir(root, 'missing'), /Cannot read notesDir/);
    await assert.rejects(resolveNotesDir(root, 'day/day.md'), /not a directory/);
    await put(join(root, '.hidden.md'), '---\npublish: true\n---\nHidden');
    await assert.rejects(createNoteResources(note).resolve('../.hidden.md', 'link'), /hidden note/);
    assert.equal(await resolveNotesDir(root, './day'), join(root, 'day'));
    assert.equal(noteId('日记/My Note.md', {}), '日记/my-note');
    assert.equal(noteId('day/day.md', { slug: 'day' }), 'day');
    const noteFile = join(root, '日记/day.md');
    await put(noteFile, '');
    const result = await renderWithAssets({
      notesRoot: root,
      base: '/blog/',
      file: noteFile,
      markdown: '---\ntitle: Day\npublish: true\ncover: ./图%20片.png\n---\n![safe <alt>][photo]\n\n[photo]: ../day/图%20片.png\n\n[download](../shared/file.txt)\n\n![remote](https://example.com/photo.jpg)',
    }).catch(() => null);
    // Relative from 日记/day.md to day/图 片.png is ../day/图 片.png:
    const rendered = result ?? await renderWithAssets({
      notesRoot: root,
      base: '/blog/',
      file: noteFile,
      markdown: '---\ntitle: Day\npublish: true\ncover: ../day/图%20片.png\n---\n![safe <alt>][photo]\n\n[photo]: ../day/图%20片.png\n\n[download](../shared/file.txt)\n\n![remote](https://example.com/photo.jpg)',
    });
    assert.match(rendered.html, /src="\/blog\/posts\/%E6%97%A5%E8%AE%B0\/day\/_attachments\/day\/%E5%9B%BE%20%E7%89%87\.png"/);
    assert.equal(rendered.metadata.frontmatter.cover, '/blog/posts/%E6%97%A5%E8%AE%B0/day/_attachments/day/%E5%9B%BE%20%E7%89%87.png');
    assert.equal(rendered.resources.assets.length, 2);
    assert.throws(() => assetPlan([{ source: 'x', target: 'posts/day/index.html' }], ['day']), /collision/);
    assert.throws(() => assetPlan([{ source: 'x', target: 'posts/day/a' }, { source: 'y', target: 'posts/day/a/b' }], ['day']), /collision/);
    assert.throws(() => assetPlan([{ source: 'x', target: 'posts/day/A.jpg' }, { source: 'y', target: 'posts/day/a.jpg' }], ['day']), /collision/);
    try {
      await symlink(join(project, 'package.json'), join(root, 'day/outside.json'));
      await assert.rejects(createNoteResources(note).resolve('outside.json'), /escapes notesDir/);
    } catch (error) { if (error.code !== 'EPERM') throw error; }
  } finally { assert(inside(cache, root)); await rm(root, { recursive: true, force: true }); }
});

test('tools compile with fixed permissions, stable URLs and resource metadata', async () => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(cache, 'tool-remark-test-'));
  try {
    const file = join(root, 'day/day.md');
    await put(file, '');
    await put(join(root, 'day/工具 & 图#.HTML'), '<!doctype html><script>const tool = true;</script>');
    await put(join(root, '共享/计算 器.html'), '<!doctype html><p>shared</p>');
    for (const base of ['/', '/blog/']) {
      const rendered = await renderWithAssets({
        notesRoot: root,
        base,
        file,
        markdown: '---\ntitle: Day\npublish: true\nslug: 日记/day\n---\n![iframe: A <B> "quoted" & result](./工具%20%26%20图%23.HTML)\n\n![iframe: Shared][calculator]\n\n[calculator]: ../共享/计算%20器.html\n\n[ordinary HTML link](./工具%20%26%20图%23.HTML)\n\n![ordinary HTML image](./工具%20%26%20图%23.HTML)',
      });
      const html = rendered.html;
      assert.equal((html.match(/<iframe /g) || []).length, 2);
      assert(html.includes(`src="${base}posts/%E6%97%A5%E8%AE%B0/day/%E5%B7%A5%E5%85%B7%20%26%20%E5%9B%BE%23.HTML"`));
      assert(html.includes(`src="${base}posts/%E6%97%A5%E8%AE%B0/day/_attachments/%E5%85%B1%E4%BA%AB/%E8%AE%A1%E7%AE%97%20%E5%99%A8.html"`));
      assert.match(html, /title="A (?:<B>|&lt;B&gt;) (?:&#x22;|&quot;)quoted(?:&#x22;|&quot;) (?:&#x26;|&amp;) result"/);
      assert.equal((html.match(/sandbox="allow-scripts allow-downloads allow-same-origin"/g) || []).length, 2);
      assert.equal((html.match(/referrerpolicy="no-referrer"/g) || []).length, 2);
      assert.match(html, /class="aero-embedded-tool"/);
      assert.doesNotMatch(html, /allow-forms|allow-popups|allow-top-navigation|transition:persist/);
      assert.match(html, /<a href="\.\/.+\.HTML"[^>]+target="_blank"[^>]+rel="noopener"[^>]+data-astro-reload[^>]*>ordinary HTML link<\/a>/);
      assert.match(html, /<img[^>]+alt="ordinary HTML image"/);
      const { assets } = rendered.resources;
      assert.deepEqual(assets.map(({ target }) => target), ['posts/日记/day/工具 & 图#.HTML', 'posts/日记/day/_attachments/共享/计算 器.html']);
    }
  } finally { assert(inside(cache, root)); await rm(root, { recursive: true, force: true }); }
});

test('invalid explicit tool references fail compilation rather than becoming images', async () => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(cache, 'tool-invalid-test-'));
  try {
    const file = join(root, 'day.md');
    await put(file, '');
    await put(join(root, 'tool.html'), '<!doctype html><p>tool</p>');
    await put(join(root, 'tool.txt'), 'not HTML');
    await put(join(root, 'percent%tool.html'), '<!doctype html>');
    await put(join(root, 'percent%folder/tool.html'), '<!doctype html>');
    await mkdir(join(root, 'directory.html'));
    const invalid = [
      'https://example.com/tool.html', '//example.com/tool.html', '/tool.html',
      'data:text/html,test', 'blob:https://example.com/tool.html',
      'tool.html?x=1', 'tool.html#part', 'tool.txt', 'missing.html',
      '../outside.html', '%2e%2e/outside.html', '%2Foutside.html', 'directory.html',
      'percent%25tool.html', 'percent%25folder/tool.html', 'broken%zz.html',
    ];
    for (const url of invalid) {
      await assert.rejects(
        renderWithAssets({ notesRoot: root, file, markdown: `---\ntitle: Day\npublish: true\n---\n![iframe: Invalid](${url})` }),
        /Invalid tool|Invalid attachment|Missing attachment|escapes notesDir|not a file/,
      );
    }
    await assert.rejects(
      renderWithAssets({ notesRoot: root, file, markdown: '---\ntitle: Day\npublish: true\n---\n![iframe:   ](tool.html)' }),
      /Iframe title must not be empty/,
    );
    const ordinary = await renderWithAssets({ notesRoot: root, file, markdown: '---\ntitle: Day\npublish: true\n---\n[file](percent%25tool.html)' });
    assert.match(ordinary.html, /<a href=/);
  } finally { assert(inside(cache, root)); await rm(root, { recursive: true, force: true }); }
});

test('tool symlinks cannot escape notesDir or change the resolved file type', async (t) => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(cache, 'tool-symlink-test-'));
  try {
    const file = join(root, 'day.md');
    await put(file, '');
    await put(join(root, 'code.txt'), 'code');
    try {
      await symlink(join(root, 'code.txt'), join(root, 'alias.html'));
      await symlink(join(project, 'tools/test/embedded-tools/fixtures/2048.html'), join(root, 'outside.html'));
    } catch (error) { if (error.code === 'EPERM') { t.skip('Symlinks are unavailable in this environment'); return; } throw error; }
    await assert.rejects(
      renderWithAssets({ notesRoot: root, file, markdown: '---\ntitle: Day\npublish: true\n---\n![iframe: Alias](alias.html)' }),
      /resolved target must be a .html file/,
    );
    await assert.rejects(
      renderWithAssets({ notesRoot: root, file, markdown: '---\ntitle: Day\npublish: true\n---\n![iframe: Outside](outside.html)' }),
      /escapes notesDir/,
    );
  } finally { assert(inside(cache, root)); await rm(root, { recursive: true, force: true }); }
});

test('build external notes, preserve attachments on cache hit, switch roots and fail on invalid inputs', { timeout: 180000 }, async () => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(cache, 'content-test-'));
  const cli = join(project, 'node_modules/astro/bin/astro.mjs');
  const build = (expectedError) => {
    try {
      execFileSync(process.execPath, [cli, 'build', '--root', root], { cwd: cache, stdio: 'pipe', encoding: 'utf8' });
      assert(!expectedError, `Expected build failure: ${expectedError}`);
    } catch (error) {
      if (!expectedError) throw new Error(`${error.stdout || ''}\n${error.stderr || ''}`);
      assert.match(`${error.stdout || ''}\n${error.stderr || ''}`, expectedError);
    }
  };
  const configure = (directory) => put(join(root, 'src/config/content.config.ts'), `export const contentConfig = { notesDir: ${JSON.stringify(directory)} };`);
  try {
    for (const directory of ['src', 'public', 'tools/lib']) await cp(join(project, directory), join(root, directory), { recursive: true });
    for (const name of ['package.json', 'tsconfig.json', 'astro.config.mjs']) await cp(join(project, name), join(root, name));
    const config = join(root, 'astro.config.mjs');
    const dataStore = join(root, '.astro/cache/data-store.json');
    await writeFile(config, (await readFile(config, 'utf8')).replace("output: 'static',", `output: 'static', base: '/blog/', cacheDir: ${JSON.stringify(join(root, '.astro/cache'))},`));
    const notes = join(root, 'vault/Notes');
    const daily = join(notes, 'day/day.md');
    const original = '---\ntitle: 测试日记\ndate: "2026-10-02"\npublish: true\nslug: "2026-10-02"\ncover: ./图%20片.png\n---\n\n![图片](./图%20片.png)\n\n[下载](docs/report.pdf#page=1)\n\n![参考][photo]\n\n[photo]: ./图%20片.png\n\n[共享](../shared/shared.txt)\n\n[另一篇](../second.md#heading)\n\n$a^2$\n\n```js\nconst x = 1;\n```\n\n![iframe: Embedded tool](tool.html)\n\n![iframe: Package](./pkg/index.html)';
    const tool = '<!doctype html><meta charset="utf-8"><p>工具原字节</p><script>const answer = 42;</script>';
    await put(daily, original);
    await put(join(notes, 'day/图 片.png'), png);
    await put(join(notes, 'day/docs/report.pdf'), 'PDF');
    await put(join(notes, 'shared/shared.txt'), 'first');
    await put(join(notes, 'day/unused.txt'), 'DO_NOT_PUBLISH');
    await put(join(notes, 'day/tool.html'), tool);
    await put(join(notes, 'day/pkg/index.html'), '<!doctype html><script src="./a.js"></script>');
    await put(join(notes, 'day/pkg/a.js'), 'console.log("a");');
    await put(join(notes, 'day/pkg/manifest.json'), JSON.stringify({ version: 1, files: ['index.html', 'a.js'], download: true }));
    await put(join(notes, 'day/unreferenced.html'), 'DO_NOT_PUBLISH_HTML');
    await put(join(notes, 'second.md'), '---\ntitle: 第二篇\ndate: "2026-10-03"\npublish: true\nslug: 中文/第二篇\n---\nSecond');
    await put(join(notes, 'private.md'), '---\ntitle: PRIVATE_NOTE\ndate: "2026-10-01"\npublish: false\n---\n![missing](missing.png)');
    await configure('./vault/Notes');
    build();
    const output = join(root, 'dist/posts/2026-10-02');
    assert.deepEqual(await readFile(join(output, '图 片.png')), png);
    assert.equal(await readFile(join(output, 'docs/report.pdf'), 'utf8'), 'PDF');
    assert.equal(await exists(join(output, 'unused.txt')), false);
    assert.equal(await exists(join(output, 'unreferenced.html')), false);
    assert.deepEqual(await readFile(join(output, 'tool.html')), Buffer.from(tool));
    assert.equal(await readFile(join(output, 'pkg/a.js'), 'utf8'), 'console.log("a");');
    assert.equal(await exists(join(output, 'pkg.zip')), true);
    assert.doesNotMatch(await readFile(dataStore, 'utf8'), /__aeroResources/);
    const html = await readFile(join(output, 'index.html'), 'utf8');
    assert.match(html, /src="\/blog\/posts\/2026-10-02\/%E5%9B%BE%20%E7%89%87.png"/);
    assert.match(html, /href="\.\/docs\/report.pdf#page=1"/);
    assert.match(html, /href="\/blog\/posts\/%E4%B8%AD%E6%96%87\/%E7%AC%AC%E4%BA%8C%E7%AF%87\/#heading"/);
    assert.match(html, /mjx-container/);
    assert.match(html, /astro-code/);
    assert.match(html, /<iframe src="\/blog\/posts\/2026-10-02\/tool.html"[^>]+sandbox="allow-scripts allow-downloads allow-same-origin"/);
    const home = await readFile(join(root, 'dist/index.html'), 'utf8');
    assert.match(home, /src="\/blog\/posts\/2026-10-02\/%E5%9B%BE%20%E7%89%87.png"/);
    assert(!home.includes('/blog/blog/') && !home.includes('PRIVATE_NOTE') && !home.includes('Welcome to Aero'));
    assert.equal(await exists(join(root, 'dist/posts/private/index.html')), false);
    const registered = await readFile(config, 'utf8');
    await writeFile(config, registered.replace('noteAssets(contentConfig), ', ''));
    build(/requires the noteAssets integration/);
    await writeFile(config, registered);
    // Full re-render with persistent cacheDir refreshes external dependencies even when Markdown is untouched.
    await put(join(notes, 'shared/shared.txt'), 'updated without editing Markdown');
    await put(join(notes, 'day/pkg/b.js'), 'console.log("b");');
    await put(join(notes, 'day/pkg/manifest.json'), JSON.stringify({ version: 1, files: ['index.html', 'a.js', 'b.js'], download: false }));
    await put(join(notes, 'second.md'), '---\ntitle: 第二篇\ndate: "2026-10-03"\npublish: true\nslug: 中文/第二篇-新\n---\nSecond');
    build();
    assert.equal(await readFile(join(output, '_attachments/shared/shared.txt'), 'utf8'), 'updated without editing Markdown');
    assert.equal(await readFile(join(output, 'pkg/b.js'), 'utf8'), 'console.log("b");');
    assert.equal(await exists(join(output, 'pkg.zip')), false);
    assert.doesNotMatch(await readFile(join(output, 'index.html'), 'utf8'), /pkg\.zip/);
    assert.match(await readFile(join(output, 'index.html'), 'utf8'), /href="\/blog\/posts\/%E4%B8%AD%E6%96%87\/%E7%AC%AC%E4%BA%8C%E7%AF%87-%E6%96%B0\/#heading"/);
    await put(join(notes, 'day/pkg/manifest.json'), '{broken');
    build(/Invalid tool package/);
    await put(join(notes, 'day/pkg/manifest.json'), JSON.stringify({ version: 1, files: ['index.html', 'a.js'], download: true }));
    await put(join(notes, 'second.md'), '---\ntitle: 第二篇\ndate: "2026-10-03"\npublish: false\n---\nWithdrawn');
    build(/unpublished note/);
    await put(join(notes, 'second.md'), '---\ntitle: 第二篇\ndate: "2026-10-03"\npublish: true\nslug: 中文/第二篇\n---\nSecond');
    await put(daily, original + '\n![missing](missing.png)');
    build(/Missing attachment/);
    await put(join(root, 'vault/outside.txt'), 'outside');
    await put(daily, original + '\n[outside](../../outside.txt)');
    build(/escapes notesDir/);
    await put(join(notes, 'day/index.html'), 'collision');
    await put(daily, original + '\n[collision](index.html)');
    build(/collision/);
    await put(daily, original + '\n[private](../private.md)');
    build(/unpublished note/);
    await put(daily, original.replace('publish: true', 'publish: "true"'));
    build();
    assert.equal(await exists(join(output, 'index.html')), false, 'A string publish value does not opt a note into publication');
    assert.equal(await exists(join(output, 'tool.html')), false, 'Withdrawing the article removes its tool');
    await put(daily, original);
    await put(join(notes, 'duplicate.md'), '---\ntitle: Duplicate\ndate: "2026-10-01"\npublish: true\nslug: "2026-10-02"\n---\nDuplicate');
    build(/Duplicate note ID/);
    await rm(join(notes, 'duplicate.md'));
    const publicConflict = join(root, 'public/posts/2026-10-02/图 片.png');
    await put(publicConflict, png);
    build(/Attachment collides with a generated page or public file/);
    await rm(publicConflict);
    const alternate = join(root, 'other-notes');
    await put(join(alternate, 'replacement.md'), '---\ntitle: Replacement\ndate: "2026-10-04"\npublish: true\n---\nReplacement body');
    await configure(alternate);
    build();
    assert(await exists(join(root, 'dist/posts/replacement/index.html')));
    assert.equal(await exists(join(output, 'index.html')), false);
    assert.equal(await exists(join(output, '图 片.png')), false);
    assert.equal(await exists(join(output, 'tool.html')), false);
    await put(join(alternate, 'replacement.md'), '---\ntitle: Replacement\ndate: "2026-10-04"\npublish: false\n---\nReplacement body');
    build();
    assert.equal(await exists(join(root, 'dist/posts/replacement/index.html')), false);
    await configure(join(root, 'missing-notes'));
    build(/Cannot read notesDir/);
  } finally { assert(inside(cache, root)); await rm(root, { recursive: true, force: true }); }
});

test('dev serves referenced attachments and refreshes after edits and withdrawal', { timeout: 60000 }, async () => {
  await mkdir(cache, { recursive: true });
  const root = await mkdtemp(join(project, 'aero-content-dev-test-'));
  let child;
  let log = '';
  const waitFor = async (check) => {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      try { if (await check()) return; } catch {}
      await new Promise((done) => setTimeout(done, 150));
    }
    throw new Error(`Development server did not reach expected state:\n${log.slice(0, 2000)}\n${log.slice(-3000)}`);
  };
  try {
    for (const directory of ['src', 'public', 'tools/lib']) await cp(join(project, directory), join(root, directory), { recursive: true });
    for (const name of ['package.json', 'tsconfig.json', 'astro.config.mjs']) await cp(join(project, name), join(root, name));
    const config = join(root, 'astro.config.mjs');
    await writeFile(config, (await readFile(config, 'utf8')).replace("output: 'static',", "output: 'static', base: '/blog/',"));
    await put(join(root, 'src/config/content.config.ts'), "export const contentConfig = { notesDir: './notes' };");
    const file = join(root, 'notes/day.md');
    const markdown = '---\ntitle: Dev Note\ndate: "2026-10-02"\npublish: true\ncover: ./photo.png\n---\n![photo](photo.png)\n[download](document.txt)\n\n![iframe: Dev tool](tool.html)';
    const tool = '<!doctype html><meta charset="utf-8"><p>开发工具</p><script>const count = 1;</script>';
    await put(file, markdown);
    await put(join(root, 'notes/photo.png'), png);
    await put(join(root, 'notes/document.txt'), 'first');
    await put(join(root, 'notes/tool.html'), tool);
    await put(join(root, 'notes/unreferenced.html'), 'UNREFERENCED_HTML');
    const socket = createServer();
    await new Promise((done) => socket.listen(0, '127.0.0.1', done));
    const port = socket.address().port;
    await new Promise((done) => socket.close(done));
    child = spawn(process.execPath, [join(project, 'node_modules/astro/bin/astro.mjs'), 'dev', '--root', root, '--host', '127.0.0.1', '--port', String(port)], { cwd: project, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (data) => { log += data; });
    child.stderr.on('data', (data) => { log += data; });
    const url = `http://127.0.0.1:${port}/blog/posts/day/`;
    const get = (path = '') => fetch(url + path, { signal: AbortSignal.timeout(2000) });
    await waitFor(async () => (await (await get()).text()).includes('Dev Note'));
    const image = await get('photo.png');
    assert.equal(image.status, 200, log);
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
    assert.equal(await (await get('document.txt')).text(), 'first');
    const toolResponse = await get('tool.html');
    assert.equal(toolResponse.status, 200);
    assert.match(toolResponse.headers.get('content-type'), /^text\/html; charset=utf-8$/);
    assert.deepEqual(Buffer.from(await toolResponse.arrayBuffer()), Buffer.from(tool));
    const head = await fetch(url + 'tool.html', { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(Number(head.headers.get('content-length')), Buffer.byteLength(tool));
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    assert.equal((await get('unreferenced.html')).status, 404);
    await put(join(root, 'notes/tool.html'), tool + '<!-- updated -->');
    await waitFor(async () => (await (await get('tool.html')).text()) === tool + '<!-- updated -->');
    await put(join(root, 'notes/document.txt'), 'updated');
    await waitFor(async () => (await (await get('document.txt')).text()) === 'updated');
    await put(file, markdown.replace('Dev Note', 'Edited Note'));
    await waitFor(async () => (await (await get()).text()).includes('Edited Note'));
    await put(file, markdown.replace('publish: true', 'publish: false'));
    await waitFor(async () => (await get()).status === 404 && (await get('photo.png')).status === 404 && (await get('tool.html')).status === 404);
    await put(file, markdown);
    await waitFor(async () => (await get()).status === 200 && (await get('photo.png')).status === 200);
    await put(join(root, 'other-notes/new.md'), markdown.replace('Dev Note', 'New directory'));
    await put(join(root, 'other-notes/photo.png'), png);
    await put(join(root, 'other-notes/document.txt'), 'new directory attachment');
    await put(join(root, 'other-notes/tool.html'), tool);
    await put(join(root, 'src/config/content.config.ts'), "export const contentConfig = { notesDir: './other-notes' };");
    const replacement = `http://127.0.0.1:${port}/blog/posts/new/`;
    const getReplacement = (path = '') => fetch(replacement + path, { signal: AbortSignal.timeout(2000) });
    await waitFor(async () => (await (await getReplacement()).text()).includes('New directory'));
    await waitFor(async () => (await get()).status === 404 && (await get('photo.png')).status === 404);
    assert.equal(await (await getReplacement('document.txt')).text(), 'new directory attachment');
    await rm(join(root, 'other-notes/new.md'));
    await waitFor(async () => (await getReplacement()).status === 404 && (await getReplacement('photo.png')).status === 404);
  } finally {
    if (child && child.exitCode === null) {
      const stopped = new Promise((done) => child.once('exit', done));
      child.kill();
      await stopped;
    }
    assert(inside(project, root));
    await rm(root, { recursive: true, force: true });
  }
});
