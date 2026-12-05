# Astro Theme Aero

**Documentation language:** [简体中文](../zh-CN/README.md) · English

An Astro static blog theme ported from [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero). It brings classic Aero translucent glass panels, a two-column desktop layout, and a collapsible mobile sidebar with Windows 7 browser compatibility, posts, archives, tags, a live color palette, and a persistent music player.

## Documentation

| Need | Go to |
| --- | --- |
| Download, install, and quick start | [Download & install](#download--install) · [Quick start](#quick-start) |
| Site, appearance, playlist, and notes settings | [Configuration Guide](CONFIGURATION.md) |
| Writing posts, attachments, and embedded tools | [Write posts](CONFIGURATION.md#write-posts) · [Attachments](CONFIGURATION.md#attachments-alongside-notes) · [Embedded HTML tools](CONFIGURATION.md#embedded-html-tools) |
| Writing daily notes in Obsidian | [Writing with Obsidian](#writing-with-obsidian) |
| Automated build and Cloudflare Workers deployment | [Deployment Guide](DEPLOYMENT.md) |
| AI-assisted writing and tool packaging | [AI Agent Skills](#ai-agent-skills) |

## Download & install

Download the latest `*-theme.tar.gz` package from [GitHub Releases](https://github.com/FTBC60/astro-theme-aero/releases/latest) (you can verify the download with `SHA256SUMS.txt` on the same release page).

> [!NOTE]
> Choose the `*-theme.tar.gz` theme package rather than GitHub's automatic "Source code" repository snapshot.

Extract the archive, enter `astro-theme-aero/`, and run the following with **Node.js 22** (`>=22.22.0`):

```bash
npm ci
npm run dev
```

## Quick start

Configure your site in four steps:

1. **Site info** (`src/config/site.config.ts`): Set the UI language (`zh-CN` or `en`), site title, author, signature, avatar, navigation links, and posts per page.
2. **Appearance & wallpaper** (`src/config/theme.config.ts`): Set the default theme color (HEX), wallpaper image, and wallpaper focal position.
3. **Music player** (`src/config/music.config.ts` and `public/audio/playlist.json`): Edit the track list and default cover, or set `enabled: false` to hide the player.
4. **Posts & About page** (`src/config/content.config.ts`): Set the notes directory (default `./src/content/posts`), add Markdown posts with `publish: true`, and edit `src/content/pages/about.md`.
   - Copyable templates are available in [English](../../examples/posts/en/), [Chinese](../../examples/posts/zh-CN/), and the [English About page template](../../examples/pages/en/about.md).
   - The included `src/content/posts/welcome.md` is just a sample post and can be removed.

See the [Configuration Guide](CONFIGURATION.md) for full field references, asset paths, and writing rules.

## Writing with Obsidian

### 1. Files and links

In Obsidian **Settings → Files and links**, configure these options so images and files stay alongside each note:

| Setting | Recommended Value |
| --- | --- |
| Use Wikilinks | Off |
| New link format | Relative path to file |
| Default location for new attachments | Same folder as current file |
| Automatically update internal links | On |

- Reference local assets with standard Markdown (`![Photo](./photo.png)`, `[Attachment](./document.pdf)`); convert any existing Wikilinks manually.
- Standard Markdown paragraph rules apply: leave a blank line between paragraphs, or end a line with `\` or two spaces for a line break within a paragraph.

### 2. Frontmatter property types

Click the icon beside each property name in Obsidian's Properties view to keep these types consistent across your Vault (check desktop and mobile separately):

| Property | Type |
| --- | --- |
| `title` | Text |
| `slug` | Text |
| `date` | Date |
| `publish` | Checkbox |

### 3. Daily notes template

1. Copy [日记模板.md](../../examples/obsidian/日记模板.md) into your Vault (for example `templates/日记模板.md`), keeping the quotes around template date variables.
2. Enable the core **Daily notes** plugin with:
   - **Date format**: `YYYY-MM-DD/YYYY-MM-DD`
   - **New file location**: leave empty
   - **Template file location**: `templates/日记模板.md`

Running **Open today's daily note** creates a folder and file such as `2026-11-01/2026-11-01.md`. New notes start with `publish: false`—check `publish` once a note is ready to go live, and keep the template unpublished. See [Obsidian template instructions](../../examples/obsidian/README.md) for details.

> [!TIP]
> If you sync notes to a NAS with Remotely Save, verify that plain-text Markdown files and attachments are preserved on the NAS and match your deployment mount path.

## AI Agent Skills

Built-in skills for AI coding assistants live in `.agents/skills/`. Clients with auto-discovery pick them up automatically; otherwise read the corresponding `SKILL.md` file directly.

| Task | Skill | Output |
| --- | --- | --- |
| Build a new interactive tool or ARG widget | `aero-tool-development` | Standalone HTML app |
| Package an existing static, Ruffle, or WASM app | `aero-tool-packaging` | Single HTML or manifest-based directory package |
| Write posts, diaries, or embed/link tools | `aero-content-authoring` | Markdown with valid frontmatter and resource links |

See [Embedded HTML tools](CONFIGURATION.md#embedded-html-tools) for the underlying packaging rules.

## Check and build

```bash
npm run check
npm run build
npm run preview
```

The generated static site is output to `dist/`.

## Automated publishing

Two automated deployment workflows for Cloudflare Workers are included (both share `wrangler.json` and `tools/deploy.mjs`):

- **Option 1 (Synology NAS container)**: Configure Cloudflare credentials and read-only mounts in Compose, then run `docker compose run --rm publisher` on a schedule via Synology DSM Task Scheduler.
- **Option 2 (GitHub Actions)**: Use the repository as a GitHub Template (or copy [publish.yml](../../examples/deployment/publish.yml)), commit notes to `src/content/posts/`, and configure Cloudflare Secrets to build and deploy on push or schedule.

See the [Deployment Guide](DEPLOYMENT.md) for setup, dry runs, and troubleshooting.

## Export release archives

Run `npm run export` in the theme root (requires Git, Node.js, npm, and `tar`) to generate two `.tar.gz` files under `release/` without modifying your existing `public/` or `dist/`:

- `*-theme.tar.gz`: A clean, shareable theme source archive (includes theme code, default assets, docs, examples, `.agents/skills/`, and publishing tools; excludes `node_modules/`, build caches, and `release/`). Review untracked or unignored notes before sharing.
- `*-site.tar.gz`: The compiled static site for your current settings and published posts. Extract its contents directly into your static host's web root.

> [!NOTE]
> When building `*-site.tar.gz`, `public/` files are filtered by the root `.gitignore` rules (case-sensitively). If an entire parent directory is ignored, un-ignore the parent before re-including files inside it with `!`.

## Features

- **Content & archives**: Configurable notes directory, colocated attachments, draft control (`publish`), LaTeX math formulas, yearly archive list, and paginated home/tag views (10 posts per page by default).
- **Appearance & palette**: Chinese/English UI, customizable default theme color (HEX), and a sidebar Windows 7 Paint-style palette with custom slots that lets visitors switch accent colors live without changing the wallpaper.
- **Music player**: Static JSON playlist with manual refresh and retry, progress scrubbing, and sequential / list-loop / single-track loop modes. Playback persists across internal navigation.
- **Navigation & compatibility**: Windows 7 browser support, scroll-aware desktop sidebar, collapsible mobile sidebar, and crossfade page transitions (respecting reduced-motion preferences).

## Credits and license

Ported from ShinN's [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero) under the [MIT License](../../LICENSE), with control styles inspired by [7.css](https://github.com/khang-nd/7.css). Before publishing your site, verify the usage rights of any images, icons, and audio files you include.
