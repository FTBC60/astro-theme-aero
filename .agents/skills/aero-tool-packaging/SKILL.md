---
name: aero-tool-packaging
description: Package an existing HTML/JS/CSS, Ruffle, WASM, or built frontend app as an Aero article resource with manifest.json validation, standalone access, and optional ZIP download. Use for adapting static output; use aero-tool-development for new tool behavior.
---

# Package a Tool for Aero

Aero collects declared static files as article resources without compiling apps or scanning runtime dependencies (see [Embedded HTML tools](../../../docs/en/CONFIGURATION.md#embedded-html-tools) / [中文](../../../docs/zh-CN/CONFIGURATION.md#嵌入-html-工具), [independent access](../../../docs/en/CONFIGURATION.md#open-an-html-tool-independently), and [downloads](../../../docs/en/CONFIGURATION.md#download-tool-files)). Keep theme Astro pages, routes, layouts, loader, compiler, and Publisher untouched; report any interface gap for a human architectural decision.

## Placement Rules

Locate `notesDir` in `src/config/content.config.ts` (default `./src/content/posts`):

- **Directory package**: Place in its own subfolder beside the post (recommended `<tool>-app/`, e.g. `my-tool/my-tool-app/index.html`) with a sibling `manifest.json`. Keep `index.html` + `manifest.json` out of the post's own folder so `index.html` never collides with `posts/<id>/index.html` and `manifest.json` does not interfere with sibling HTML tools.
- **Single-file tool**: Place beside the post `.md` with all CSS/JS/fixed data inlined, named anything other than `index.html`, and in a folder without `manifest.json`.
- **Static build output**: Build framework apps first with relative asset paths (see [aero-tool-development](../aero-tool-development/SKILL.md)) and copy only runtime files into `notesDir`.

## Manifest v1 (`manifest.json`)

```json
{
  "version": 1,
  "download": true,
  "files": ["index.html", "app.js", "style.css"]
}
```

- **Schema**: Required `version` (`1`), required `files` (non-empty unique relative paths including `"index.html"`), optional boolean `download`. Unknown keys fail.
- **File paths**: Exact case, `/` separators, no leading `./` (e.g. `assets/app.js`). Disallowed: globs, empty/`.`/`..` segments, absolute paths, `\`, `:`, `%`, `?`, `#`, control characters, symlinks, and `.md`/`.mdx`/`.astro` files.
- **Reserved manifest**: The entry-directory `manifest.json` cannot list itself in `files` or be linked directly as an attachment (nested `data/manifest.json` may be listed). An invalid manifest or a missing listed file fails compilation immediately (without falling back); omitting manifest.json silently falls back to single-file delivery and drops sibling assets.

## Packaging Gotchas

- **Clean `notesDir` tool folders**: Remove or rename upstream `.md` files (`README.md` -> `README.txt`; keep `LICENSE`/`NOTICE.TXT`) and keep `node_modules/` out of `notesDir`, because `scanPublishedNotes` scans every `.md` in non-hidden directories.
- **Avoid hidden folders & symlinks**: Keep posts and tools out of `.` directories and symlinked paths.
- **Explicit filenames in links**: Link `./my-tool-app/index.html`, never `./my-tool-app/`. Multi-page packages must also link exact filenames internally.
- **ZIP collision**: `download: true` generates `<dir>.zip` beside the package folder (e.g. `my-tool-app.zip`); avoid placing another file with that name there.
- **Dev MIME & reload**: `npm run dev` serves `.swf`, `.woff2`, `.ttf`, `.ogg`, and `.webm` as `application/octet-stream`—verify fonts, media, or Ruffle apps with `npm run build` + `npm run preview`. Restart `npm run dev` after adding notes, toggling `publish: true`, or editing `manifest.json`.

## Examples & Verification

- **Repo examples**: [2048.html](../../../examples/posts/en/tools/2048.html) (single-file) and [timestamp/](../../../examples/posts/en/tools/timestamp/index.html) (directory package).
- **Shared packages**: `../` shared tools copy into `_attachments/<notes-root-relative-path>`; repeated references in a post share one copy; literal `%` in output paths fails.
- **Downloads**: Single HTML files get an automatic download link; packages generate a ZIP (containing `files` + `manifest.json`) when `download: true`.
- **Verify**: Integrate via [aero-content-authoring](../aero-content-authoring/SKILL.md), then run `npm run check`, `npm run build`, and `npm run preview` (Node.js 22, `>=22.22.0`) to check standalone/iframe behavior, MIME types, and extracted ZIP execution.
