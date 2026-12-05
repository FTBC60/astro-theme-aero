---
name: aero-content-authoring
description: Write or organize Aero Markdown posts and diaries, images, file downloads, or interactive attachments using frontmatter and resource syntax. Use for articles, ARG narratives, or referencing tools; delegate new app behavior to aero-tool-development and existing app packaging to aero-tool-packaging.
---

# Author Aero Content

Author posts and attachments purely within the content interface (see [Write posts](../../../docs/en/CONFIGURATION.md#write-posts) / [中文](../../../docs/zh-CN/CONFIGURATION.md#写文章), [attachments](../../../docs/en/CONFIGURATION.md#attachments-alongside-notes), and [Math formulas](../../../docs/en/CONFIGURATION.md#math-formulas)). Keep theme Astro pages, routes, layouts, loader, compiler, and Publisher untouched; if a requirement exceeds the existing interface, report the limitation and propose options for a human decision.

## Layout & Frontmatter

Check `notesDir` in `src/config/content.config.ts` (default `./src/content/posts`). Prefer one folder per post with an explicit `slug`:

```text
notesDir/
└── my-diary/
    ├── note.md
    ├── photo.png
    ├── archive.swf
    └── tool-app/
        └── index.html   (plus manifest.json and runtime files)
```

```md
---
title: My diary
date: "2026-12-04"
slug: my-diary
tags: [Diary]
publish: true
---

![Photo](./photo.png)

[Download SWF](./archive.swf)

![iframe: Interactive Tool](./tool-app/index.html)

[Open tool in a new tab](./tool-app/index.html)
```

## Frontmatter & Markdown Rules

- **Publication gate**: Set unquoted top-level boolean `publish: true` to publish (`"true"`, `1`, `yes`, or omitted stays unpublished). Malformed frontmatter anywhere in `notesDir` fails the build.
- **Fields**: Required when published: non-empty `title` and valid `date` (`"YYYY-MM-DD"` recommended). Optional: `updated`, `description`, `excerpt`, `cover` (relative attachment, `/...` public path, or HTTPS URL), `tags` (array of non-empty strings), `publish`, `slug`.
- **IDs & slugs**: Date-shaped `title` and `slug` stay strings without quotes; omit `slug` for path-derived IDs; avoid `%`, `#`, `?`, and backslashes in `slug`.
- **Markdown & math**: Standard Markdown plus LaTeX math (`$...$` inline, `$$...$$` block, compiled at build time). Obsidian Wikilinks (`![[...]]`), note embeds, and block-ID references are unsupported.
- **About page**: `src/content/pages/about.md` is built independently by Astro using only `title`, `description`, and Markdown body.

## Reference vs. Embed Syntax

- `[Label](./file.ext)`: **resource download/link** (e.g. an `.swf` link is a plain download link, not an embedded player).
- `![Alt](./image.png)`: **embedded image**.
- `[Label](./tool-app/index.html)`: **new-tab tool link** (`target="_blank"`, preserves queries/fragments; triggers package collection for `index.html`).
- `![iframe: Title](./tool-app/index.html)`: **embedded HTML app** (non-empty title, relative `.html` path, no queries or fragments).
- **Collection scope**: Only referenced Markdown resources, `cover`, and declared package files of published posts are copied—raw HTML tags and unreferenced files are ignored.
- **Relative paths**: Files inside the post folder keep relative paths; `../` shared assets must stay inside `notesDir` (copied to `_attachments/`); relative `.md` links resolve to published posts; `/...` targets `public/`.
- **Special characters & downloads**: Encode literal `#`/`%` as `%23`/`%25` in ordinary attachment links (avoid literal `%` in iframe/package paths). Rely on Aero's automatic HTML/ZIP download controls rather than hand-crafting ZIP links.

## Handoff & Verification

- Publish only author-reviewed tools (embedded frames run with same-origin capabilities).
- Delegate new app behavior to [aero-tool-development](../aero-tool-development/SKILL.md) and manifest packaging or collision checks to [aero-tool-packaging](../aero-tool-packaging/SKILL.md).
- Verify with `npm run check`, `npm run build`, and `npm run preview` (Node.js 22, `>=22.22.0`); restart `npm run dev` after adding notes, toggling `publish`, or editing `manifest.json` without touching the post `.md`.
