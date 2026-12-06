# Aero Configuration Guide

**Documentation language:** [简体中文](../zh-CN/CONFIGURATION.md) · English

This guide is for authors building a blog with Aero. The four main configuration files live in `src/config/`. Posts default to `src/content/posts/` (or an external notes directory), and the About page is `src/content/pages/about.md`.

- Common writing guides: [Write posts](#write-posts) · [Attachments](#attachments-alongside-notes) · [Embedded HTML tools](#embedded-html-tools) · [Open an HTML tool independently](#open-an-html-tool-independently) · [Download tool files](#download-tool-files) · [Math formulas](#math-formulas)
- AI-assisted authoring and tool packaging: [AI Agent Skills](README.md#ai-agent-skills)
- Automated build and deployment: [Deployment Guide](DEPLOYMENT.md)

## Prepare the site and assets

Local development requires **Node.js 22 (`>=22.22.0`)**. Run `npm ci` and `npm run dev` in the theme root to preview locally.

For static assets stored under `public/`, reference them with a leading `/` **without `public`** (for example `/image/avatar.svg`), or provide a full HTTPS URL.

| Asset | Default file or directory | Setting |
| --- | --- | --- |
| Avatar | `public/image/avatar.svg` | `avatar` in `site.config.ts` |
| Favicon | `public/image/icon/vista_pc_1.jpg` | `favicon` in `site.config.ts` |
| Wallpaper | `public/image/wallpaper-tile.jpg` | `wallpaper` in `theme.config.ts` |
| Default music cover | `public/image/default-cover.svg` | `defaultCover` in `music.config.ts` |
| Audio files | `public/audio/` | `src` in `public/audio/playlist.json` |

## Site information: `src/config/site.config.ts`

Edit the exported `siteConfig` object to replace the sample author metadata with your own:

| Field | Type & default | Description |
| --- | --- | --- |
| `title` | String, `Aero Blog` | Site name and browser title suffix. |
| `subtitle` | String, `Hello, World!` | Short header subtitle; set to `''` to hide. |
| `author` | String, `Author` | Author name in the sidebar and footer. |
| `lang` | `'zh-CN'` or `'en'`, default `'zh-CN'` | Theme UI language and HTML `lang` attribute. |
| `signature` | Array of strings | Sidebar signature lines (one line per item). |
| `avatar` | Path or HTTPS URL | Author avatar image; set to `''` to use the author initial badge. |
| `avatarLink` | Path or HTTPS URL, `/about/` | Destination when clicking the avatar. |
| `favicon` | Path or HTTPS URL | Browser tab icon. |
| `postsPerPage` | Positive integer, `10` | Posts per page on home and tag views (must be `> 0`). |
| `navigation` | Array of nav items | Header buttons rendered in array order. |

- **UI language**: Setting `lang: 'en'` switches theme buttons, player labels, and pagination text to English. Your posts, About page, signature, and playlist names are not translated automatically.
- **Ordering and archives**: Posts are sorted by `date` (newest first). The Archives page displays all tags at the top and lists all published posts grouped by year without pagination.
- **Header navigation**: Each item takes `label` (a string or `{ 'zh-CN': ..., en: ... }`), `icon` (path or HTTPS URL), and an optional `href` (leading `/` for internal routes, or full HTTPS URL for external links). Keep this list in sync when adding or removing pages:

```ts
navigation: [
  { label: { 'zh-CN': '首页', en: 'Home' }, href: '/', icon: '/image/icon/vista_messenger.jpg' },
  { label: { 'zh-CN': '归档', en: 'Archives' }, href: '/archives/', icon: '/image/icon/vista_book_1.jpg' },
  { label: { 'zh-CN': '关于', en: 'About' }, href: '/about/', icon: '/image/icon/vista_pc_1.jpg' },
],
```

## Appearance: `src/config/theme.config.ts`

| Field | Default | Description |
| --- | --- | --- |
| `defaultColor` | `#3C7FB1` | Default accent color as a six-digit HEX code (case-insensitive). |
| `wallpaper` | `/image/wallpaper-tile.jpg` | Background image path or full HTTPS URL. |
| `wallpaperPosition` | `center center` | Wallpaper focal point using CSS `background-position` syntax (e.g. `70% center`). |

Recommended accent colors:

| Color | HEX |
| --- | --- |
| Classic Blue | `#3C7FB1` |
| Emerald Green | `#437F68` |
| Violet | `#73619B` |

The theme derives glass borders, highlights, surfaces, and player colors from `defaultColor` while preserving readable link contrast. Visitors can switch colors live using the sidebar Windows 7 Paint-style palette (20 basic colors and 10 custom slots, saved in browser storage) or click the reset button to restore your `defaultColor`.

## Music player

Player behavior is configured in `src/config/music.config.ts`, and tracks live in `public/audio/playlist.json`.

| Setting | Type & default | Description |
| --- | --- | --- |
| `enabled` | Boolean, `true` | Set to `false` to hide the player. |
| `defaultCover` | Path or HTTPS URL | Fallback cover when a track omits `cover`. |
| `defaultPlaybackMode` | `'list-loop'` | Initial playback mode on page load. |

`public/audio/playlist.json` is a JSON array played in order:

```json
[
  { "title": "First Song", "artist": "Artist", "src": "/audio/song.mp3", "cover": "/image/song-cover.jpg" },
  { "title": "Second Song", "src": "/audio/another-song.mp3" }
]
```

- **Fields**: `title` and `src` are required and non-empty; `artist` and `cover` are optional. An empty array `[]` keeps a disabled player shell visible—use `enabled: false` if you do not want a player.
- **Paths**: Use site-root `public/` paths starting with `/` (automatically adapted to any deployment `base`), paths relative to `playlist.json` (such as `song.mp3`), or full HTTPS audio URLs. External audio servers must allow CORS.
- **Playback modes**: Supports `sequential`, `list-loop`, and `single-loop`. Initial playback requires a visitor click, and playback persists across internal page navigation.
- **Updating tracks**: After editing `public/audio/playlist.json` or audio files locally, rebuild/redeploy the static site to your host.

## Notes directory: `src/config/content.config.ts`

```ts
export const contentConfig = {
  notesDir: './src/content/posts',
};
```

`notesDir` sets the root directory for Markdown posts (default `./src/content/posts`). Relative paths resolve from the theme root; absolute paths such as `/vault/Notes` are also supported.

- **Scanning & filtering**: Recursively reads `.md` files in non-hidden directories (ignoring directory symlinks). Only notes with top-level `publish: true` are validated and published; unpublished or plain notes are skipped.
- **Syntax checks**: Malformed frontmatter (such as an unclosed opening `---`) fails the build with the offending file path even if the note is unpublished, preventing accidental broken releases.
- **Read-only & migration**: Build caches and output are written to `.astro/` and `dist/`. The theme never writes into `notesDir`, so container deployments can mount notes read-only (see the [Deployment Guide](DEPLOYMENT.md)). External notes directories are not included in `*-theme.tar.gz` exports—back them up separately when migrating.
- **Dev server reload**: During `npm run dev`, editing published posts, unpublishing a post, or changing `content.config.ts` reloads automatically. When adding a new note, flipping a draft to `publish: true`, or changing files in a tool package `manifest.json`, restart `npm run dev`.

## Write posts

Place `.md` files inside `notesDir`. The included `src/content/posts/welcome.md` is a sample post you can edit or delete. [English examples](../../examples/posts/en/) and [Chinese examples](../../examples/posts/zh-CN/) start unpublished—copy them into `notesDir` and set `publish: true` to publish. By default, filenames determine URLs (`hello.md` becomes `/posts/hello/`).

### Frontmatter fields

| Field | Requirement | Description |
| --- | --- | --- |
| `title` | Required, non-empty string | Post title. |
| `date` | Required date | Publication date for sorting and archives (`"YYYY-MM-DD"` recommended). |
| `updated` | Optional date | Displayed on the post page when later than `date`; does not affect sorting. |
| `description` | Optional string | Page meta description; also used as fallback excerpt. |
| `excerpt` | Optional string | Summary on post lists; falls back to `description`, then body text. |
| `cover` | Optional path or HTTPS URL | List cover image (relative attachment path, `/image/...`, or HTTPS URL). |
| `tags` | Optional array of strings | Post tags (defaults to empty array). |
| `publish` | Optional boolean, default `false` | Must be an unquoted boolean `true` (`True`/`TRUE` also work); `"true"`, `false`, or omitted stays unpublished. |
| `slug` | Optional string | Overrides the URL path generated from the filename/relative path. |

```md
---
title: A Complete Example Post
date: "2026-01-01"
updated: "2026-01-02"
description: Page description
excerpt: Summary for post lists
cover: /image/wallpaper.jpg
tags: [Aero, Writing]
publish: true
---

Start writing here.
```

- **YAML & Obsidian compatibility**: Frontmatter uses YAML 1.2 Core. Date-shaped `title` and `slug` values (such as `2026-10-29`) stay strings even without quotes, and `tags` accepts both inline arrays (`[A, B]`) and block lists.
- **Slugs and tag URLs**: Non-ASCII path segments and slugs are URL-encoded automatically; avoid `#`, `?`, and `%` in custom `slug` values. Tag spaces and punctuation become hyphens (case-insensitive for English), so avoid distinct tags that normalize to the same slug.
- **About page**: Edit `src/content/pages/about.md`. It uses only `title`, `description`, and Markdown body (without `publish`). Templates are in [English](../../examples/pages/en/about.md) and [Chinese](../../examples/pages/zh-CN/about.md).

### Resource references and embeds

```md
[Download](./example.swf)

![Photo](./example.png)

[Open Tool](./tool/index.html)

![iframe: Tool](./tool/index.html)
```

- Ordinary links reference downloadable files or open HTML tools in a new tab.
- Standard image syntax embeds images in the post body.
- The `![iframe: Title](./...)` syntax embeds an interactive HTML tool inline.

### Attachments alongside notes

Using one folder per post keeps notes and attachments together (see the [attachment example](../../examples/posts/en/attachments/)):

```text
notesDir/
└── 2026-01-01/
    ├── 2026-01-01.md
    └── photo.svg
```

```md
---
title: "2026-01-01"
date: "2026-01-01"
publish: true
slug: "2026-01-01"
cover: ./photo.svg
---

![Photo](./photo.svg)
```

Building outputs `/posts/2026-01-01/index.html` and copies the referenced `photo.svg` right beside it.

- **Referenced files only**: Only files actually referenced by published posts via standard Markdown links, images (including reference-style syntax), or `cover` are copied. Raw `.md` files and unreferenced private files are never published. Local images keep their original bytes and filenames without Astro re-encoding.
- **Shared attachments**: Files inside `notesDir` referenced across folders (such as `../shared/photo.jpg`) are copied into the current post's `_attachments/` directory.
- **Cross-post links**: Relative `.md` links to other published posts resolve to their published URLs (preserving query strings and `#` fragments); linking to an unpublished post fails the build.
- **Path rules**: Encode literal `#` and `%` in filenames as `%23` and `%25` in Markdown links. Paths cannot escape `notesDir` or use symlinks, and Obsidian Wikilinks (`![[...]]`) or local relative paths inside raw `<img>` tags are not supported.

### Embedded HTML tools

#### 1. Single-file HTML tool

Place a self-contained `.html` file beside the post and embed it with the exact lowercase `iframe:` prefix (reference-style images are also supported):

```md
![iframe: 2048 Mini-Game](./2048.html)
```

See the [tool examples](../../examples/posts/en/tools/) (sample posts start with `publish: false`; set `publish: true` after reviewing to preview them).

#### 2. Multi-file directory package

For tools with multiple JS/CSS/WASM/data files, put them in a subfolder with an `index.html` entry and a sibling `manifest.json` (see the [timestamp package example](../../examples/posts/en/tools/timestamp.md)):

```md
![iframe: Timestamp converter](./timestamp/index.html)
```

```json
{
  "version": 1,
  "download": true,
  "files": ["index.html", "app.js", "style.css"]
}
```

Manifest and package rules:

- `version` must be `1`; `files` must explicitly list every relative path to publish (case-sensitive, and must include `index.html`); `download` is an optional boolean.
- `files` cannot use globs, `..`, backslashes, duplicates, symlinks, the root `manifest.json` itself, or `.md` / `.mdx` / `.astro` files.
- Inside the tool's HTML, load assets with relative paths (such as `./app.js` and `./style.css`) instead of site-root paths, and bundle all dependencies locally (the theme does not install or compile tool dependencies).
- The `iframe:` alt text must be non-empty, and its target must be a local relative `.html` path (no remote URLs, queries, or `#` fragments).

#### 3. Display and security notes

- **Layout**: Embedded tools fill the article width at `480px` height with internal scrolling; design tools to work on narrow screens and with keyboard navigation. Tool state is not preserved after leaving the article.
- **Sandbox**: Frames use `sandbox="allow-scripts allow-downloads allow-same-origin"` and `referrerpolicy="no-referrer"`, allowing scripts, file downloads, and same-origin fetch / WebAssembly / browser storage while blocking form submissions, popups, and top-level navigation.
- **Author review**: Because `allow-same-origin` is enabled on the same origin as your blog, embedded scripts can access the parent DOM and site storage. **Only publish tools you have personally reviewed.**

### Open an HTML tool independently

When a post uses a standard Markdown link to a tool's `index.html`, the theme still publishes the full `manifest.json` package and opens the tool in a new tab (see the [link-only example](../../examples/posts/en/tools/timestamp-linked.md)):

```md
[Open the timestamp tool](./timestamp/index.html?mode=standalone#result)
```

Ordinary links preserve query strings, fragments, and inline formatting, and let the tool request browser permissions as an independent tab. If a post both embeds and links the same tool package, both share one published copy.

### Download tool files

| Tool type | Manifest setting | Download entry in post |
| --- | --- | --- |
| Single HTML | No manifest needed | Downloads the original HTML file by default |
| Directory package | `"download": true` | Downloads a build-generated `.zip` archive |
| Directory package | `"download": false` or omitted | No download button |

- Embedded frames place the download button in the toolbar above the frame; standalone links place it beside the link.
- The generated ZIP sits beside the tool directory (for example `./timestamp.zip` for `./timestamp/index.html`) and contains `index.html`, all `files` entries, and `manifest.json`. If the tool requires a local HTTP server to run offline, include a `README.txt` in `files`.

### Math formulas

Posts and the About page support LaTeX math rendered to static HTML at build time via MathJax (no client-side script required). Use `$...$` for inline math and `$$...$$` blocks for display math:

```md
The Pythagorean theorem is $a^2+b^2=c^2$.

$$
E = mc^2
$$
```

Escape literal dollar signs as `\$`, and wrap code snippets in backticks or fenced code blocks so they are not parsed as math. Long display formulas scroll horizontally inside the article.

## Check before publishing

```bash
npm run check
npm run build
npm run preview
```

Once verified, run `npm run export` to build `release/*-site.tar.gz` for static hosting, or follow the [Deployment Guide](DEPLOYMENT.md) for automated publishing.

**Quick troubleshooting:**
- **Missing image or unplayable audio**: Confirm the file is in `public/`, the configured path starts with `/` without `public`, and the browser supports the audio format (external audio URLs must allow CORS).
- **Post missing from the site**: Confirm the file is inside `notesDir` and has an unquoted `publish: true` in its frontmatter.
- **Missing `public/` files in `*-site.tar.gz`**: `npm run export` filters `public/` using the root `.gitignore` rules before building—check whether the path is excluded there.
