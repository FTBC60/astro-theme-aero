---
name: aero-tool-packaging
description: Package an existing HTML/JS/CSS, Ruffle, WASM or built frontend application as an Aero article resource, with manifest validation, standalone access and optional ZIP delivery. Use for adapting static output, not developing tool behavior or changing Aero core.
---

# Package a Tool for Aero

Aero collects declared static files as article resources; it does not compile apps or scan dependencies. Reference protocol: [Embedded HTML tools](../../../docs/en/CONFIGURATION.md#embedded-html-tools) ([中文](../../../docs/zh-CN/CONFIGURATION.md#嵌入-html-工具)), [independent access](../../../docs/en/CONFIGURATION.md#open-an-html-tool-independently), and [downloads](../../../docs/en/CONFIGURATION.md#download-tool-files).

## Architecture Boundary

- Never create Astro pages or components, alter theme routes or layouts, inject tool-specific JS/CSS or dependencies into the theme, or modify the content loader, resource compiler, or Publisher for an individual tool.
- If a requirement exceeds the existing packaging protocol, report the concrete limitation and a proposed solution for a human architectural decision.

## Placement & Delivery Unit Rules

Locate `notesDir` in `src/config/content.config.ts` (default `./src/content/posts`).

- **Directory package**: MUST occupy its own dedicated subdirectory beside the post (recommended `<tool>-app/`, e.g. `my-tool/my-tool-app/index.html`) with an adjacent `manifest.json`. NEVER put `index.html` + `manifest.json` directly in the same folder as the post `.md`—`index.html` collides with `posts/<id>/index.html`, and `manifest.json` breaks any other standalone `.html` in that folder.
- **Single-file tool**: May sit beside the post `.md`, MUST inline all CSS/JS/fixed data, MUST NOT be named `index.html` (collides with the post page), and MUST NOT share a directory with `manifest.json`.
- **Static output only**: Build framework apps first with relative asset paths (see [aero-tool-development](../aero-tool-development/SKILL.md) for the host runtime contract) and copy only compiled runtime files into `notesDir`.

## Manifest v1 Rules

- Allowed keys: required `version` (`1`), required `files` (nonempty array of unique strings including `"index.html"`), optional boolean `download`. Unknown keys fail.
- Each entry in `files` must be an existing regular file with exact case, `/` separators, and no leading `./` (e.g. `assets/app.js`).
- No globs, directory expansion, empty/`.`/`..` segments, absolute paths, backslashes, colons, `%`, `?`, `#`, control characters, or symlinks. `.md`, `.mdx`, and `.astro` files are forbidden.
- The entry-directory `manifest.json` cannot list itself in `files` and cannot be directly linked as an attachment (nested `data/manifest.json` may be listed).
- Invalid JSON, unknown fields, missing files, or invalid paths fail compilation immediately without falling back to single-file delivery.

## Source & Collision Traps

- **No `.md` or `node_modules/` in `notesDir` tool folders**: Delete or rename upstream `.md` files (e.g. `README.md`/`CHANGELOG.md` -> `README.txt`; keep `LICENSE`/`NOTICE.TXT`) and never place `node_modules/` inside `notesDir`, because `scanPublishedNotes` recursively parses Frontmatter of every `.md` in non-hidden directories.
- **No hidden directories or symlinks**: Do not place posts or tools in `.` directories or symlinked paths.
- **Never omit filenames in links**: Write `./my-tool-app/index.html`, never `./my-tool-app/` (triggers `Attachment is not a file`). Multi-page packages must also link exact filenames internally; dev only aliases package root entries.
- **Same-name `.zip` collision**: `download: true` generates `<dir>.zip` beside the package folder (e.g. `my-tool-app.zip` beside `my-tool-app/`). Do not place or link a `.zip` with that name in the same directory.
- **Dev MIME limits**: `npm run dev` maps only common web types (`.html`, common images, `.pdf`, `.txt`, `.mp3`/`.wav`/`.mp4`, `.js`/`.mjs`, `.css`, `.json`, `.wasm`). Formats like `.swf`, `.woff2`, `.ttf`, `.ogg`, and `.webm` return `application/octet-stream` in dev—always run final verification with `npm run build` + `npm run preview` for fonts, audio/video, or Ruffle apps.
- **Dev reload**: Restart `npm run dev` after adding notes, enabling `publish: true`, or editing `manifest.json` without touching the referencing `.md`.

## Minimal Examples

Repo examples: [calculator.html](../../../examples/posts/en/tools/calculator.html) and [timestamp/](../../../examples/posts/en/tools/timestamp/index.html) (posts default to `publish: false`).

### 1. Minimal single-file tool (`<topic>/<tool>.html`)

```html
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tool</title><style>body{font:16px system-ui;margin:16px}</style></head>
<body>
  <button id="run" type="button">Run</button><output id="out"></output>
  <script>document.getElementById('run').onclick = () => { document.getElementById('out').textContent = 'OK'; };</script>
</body>
</html>
```

### 2. Minimal directory package

```text
notesDir/
└── <topic>/
    ├── <note>.md
    └── <tool>-app/
        ├── index.html
        ├── manifest.json
        ├── style.css
        └── app.js
```

`manifest.json`:

```json
{
  "version": 1,
  "download": true,
  "files": ["index.html", "app.js", "style.css"]
}
```

`index.html`:

```html
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tool</title><link rel="stylesheet" href="./style.css"><script defer src="./app.js"></script></head>
<body><main id="app"></main></body>
</html>
```

## Delivery & Verification

- Shared `../` packages copy into the post's `_attachments/<notes-root-relative-path>`; repeated references within a post share one copy; literal `%` in output paths fails.
- Single HTML files get an automatic download link; packages get a generated ZIP (containing `files` + root `manifest.json`) only when `download: true`.
- Integrate via [aero-content-authoring](../aero-content-authoring/SKILL.md). Run `npm run check`, `npm run build`, and `npm run preview` (Node.js 24) to verify standalone and iframe behavior, MIME types, and download/extracted-ZIP execution. In a full checkout, run `node --test tools/test/tool-packages.test.mjs`.
