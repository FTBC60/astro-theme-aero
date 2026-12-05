---
name: aero-content-authoring
description: Write or organize Aero Markdown posts and diaries, images, file downloads and interactive attachments using existing frontmatter and resource syntax. Use for articles, ARG narratives or referencing tools; delegate new app behavior to aero-tool-development and existing app delivery to aero-tool-packaging.
---

# Author Aero Content

Frontend tools are interactive article attachments at the same content level as images and downloadable files. Reference: [Write posts](../../../docs/en/CONFIGURATION.md#write-posts) ([中文](../../../docs/zh-CN/CONFIGURATION.md#写文章)), [attachments](../../../docs/en/CONFIGURATION.md#attachments-alongside-notes), and [Math formulas](../../../docs/en/CONFIGURATION.md#math-formulas).

## Architecture Boundary

- Never create Astro pages or components, alter theme routes or layouts, inject tool-specific JS/CSS or dependencies into the theme, or modify the content loader, resource compiler, or Publisher for an article or tool.
- If a requirement exceeds the existing content/resource interface, report the concrete limitation and a proposed solution for a human architectural decision.

## Article Layout & Frontmatter Example

Check `notesDir` in `src/config/content.config.ts` (default `./src/content/posts`). Use one folder per article with an explicit `slug` to avoid repeated path segments:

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

- **Publication gate**: Only top-level lowercase boolean `publish: true` publishes (`"true"`, `1`, `yes`, omitted, and legacy `draft` do not). Unpublished notes skip article validation/resource collection, but malformed frontmatter anywhere in `notesDir` fails the build.
- **Required fields (when published)**: Nonempty string `title` and valid `date` (quoted `YYYY-MM-DD` recommended).
- **Optional fields**: `updated` (displayed when later than `date`), `description`, `excerpt` (fallback order: `excerpt` -> `description` -> body), `cover` (relative attachment, `/...` public path, or HTTPS URL), `tags` (array of nonempty strings), `publish`, `slug`. Do not invent custom fields.
- **YAML 1.2 Core & IDs**: Date-shaped `title`/`slug` stay strings; numeric/boolean/object `title` or non-string `slug` fail. Omit `slug` for path-derived IDs; avoid `%`, `#`, `?`, and backslashes in `slug`.
- **Markdown syntax**: Standard Markdown, fenced code, tables, blockquotes, reference-style links/images, and LaTeX math (`$...$` inline, `$$...$$` block, compiled at build time). Single newlines are soft breaks; use a blank line for `<p>` or trailing `\` / two spaces for `<br>`. Obsidian Wikilinks (`![[...]]`), note embeds, and block-ID references are unsupported.
- **About page**: `src/content/pages/about.md` is built independently by Astro and does not use post frontmatter or note attachment collection.

## Reference vs. Embed Rules

- `[Label](./file.ext)` -> **resource reference** (download/link only; e.g. an `.swf` link does not embed a player or auto-download).
- `![Alt](./image.png)` -> **embedded image**.
- `[Label](./tool-app/index.html)` -> **independent new-tab link** (`target="_blank"`, preserves queries/fragments; triggers package collection when targeting `index.html`).
- `![iframe: Title](./tool-app/index.html)` -> **embedded HTML app** (requires nonempty title, relative local `.html`, and no queries/fragments; compiles to a stable base-aware URL).
- **Path & collection rules**: Only referenced Markdown resources, `cover`, and declared package files of published posts are collected—raw HTML attributes and unused colocated files are not collected.
- **Relative scopes**: In-directory files preserve relative paths; `../` shared assets must remain inside `notesDir` (copied to `_attachments/`); relative `.md` links resolve to published posts (linking unpublished notes fails); `/...` targets `public/`.
- **Special characters & downloads**: Encode literal `#`/`%` as `%23`/`%25` in ordinary attachment links (iframe/package output paths forbid literal `%`). Let Aero generate HTML/ZIP download controls automatically; do not hand-build ZIP links.

## Safety, Handoff & Verification

- Publish only author-reviewed tools (embedded tools run with same-origin capabilities).
- Delegate new app behavior and runtime contract compliance to [aero-tool-development](../aero-tool-development/SKILL.md); delegate manifest packaging, directory placement, and collision checks to [aero-tool-packaging](../aero-tool-packaging/SKILL.md).
- Run `npm run check`, `npm run build`, and `npm run preview` (Node.js 24) to verify post rendering, covers, links, iframes, and downloads (restart `npm run dev` after adding notes, toggling `publish`, or editing external manifests). In a full checkout, run `npm run test:content`.
