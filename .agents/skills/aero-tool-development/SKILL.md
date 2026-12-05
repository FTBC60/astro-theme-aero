---
name: aero-tool-development
description: Develop standalone browser tools for an Aero blog (calculators, converters, games, visualizations, ARG widgets). Use when building new tool behavior; use aero-tool-packaging for packaging an existing build and aero-content-authoring for the article.
---

# Develop an Aero Tool

Build each interactive tool as a self-contained HTML application hosted inside an article (see [Embedded HTML tools](../../../docs/en/CONFIGURATION.md#embedded-html-tools) / [中文](../../../docs/zh-CN/CONFIGURATION.md#嵌入-html-工具)). Keep theme Astro pages, routes, layouts, loader, compiler, and Publisher untouched; if a requirement exceeds the host interface, report the limitation and propose options for a human decision.

## Build & Dependency Rules

- **Source isolation**: Keep framework source trees (React, Vue, Svelte, etc.), build scripts, and `node_modules` outside `notesDir` (configured in `src/config/content.config.ts`) and out of the theme's `package.json`; copy only compiled static assets into `notesDir`.
- **Relative routing & base**: Configure bundlers (such as Vite) with `base: './'`. Use hash routing or in-memory view state instead of root-path `history.pushState(..., '/...')`.
- **Relative runtime URLs**: Reference scripts, styles, dynamic imports, workers, `fetch`, and WASM files with `./...` so the tool works under any post slug or deployment `base`.
- **Local dependencies**: Prefer native browser APIs, or bundle third-party runtime files and licenses locally in `manifest.json` instead of relying on external CDNs, so offline and ZIP downloads work reliably.

## Host Runtime Contract

- **Viewport & layout**: Embedded frames render at full article width and `480px` height with internal scrolling; support narrow viewports and keyboard navigation.
- **Mobile touch scrolling**: Keep `touch-action: none` regions (game boards, canvases) smaller than the `480px` frame with scrollable margins or instruction bands so touch users can scroll past the tool.
- **No host bridge**: Aero provides no auto-resizing, parent-child messaging API, or state persistence after leaving the post.
- **Same-origin sandbox**: Frames use `sandbox="allow-scripts allow-downloads allow-same-origin"` (`referrerpolicy="no-referrer"`, lazy-loaded). Form submission, popups, and top-level navigation are blocked; same-origin `fetch`, WebAssembly, and browser storage are allowed.
- **Storage isolation**: Prefix all `localStorage` and `IndexedDB` keys per tool (e.g. `aero-tool-<name>:`), avoid `localStorage.clear()`, and degrade gracefully when storage is unavailable.
- **Trusted code**: Because `allow-scripts` + `allow-same-origin` exposes the parent DOM and site storage, publish only author-reviewed code.
- **File I/O**: Use explicit buttons for exports and `<input type="file">` for imports, validating file size and content locally.

## Handoff & Acceptance

- Reference examples: [2048.html](../../../examples/posts/en/tools/2048.html) (single-file) and [timestamp/index.html](../../../examples/posts/en/tools/timestamp/index.html) (multi-file).
- Use [aero-tool-packaging](../aero-tool-packaging/SKILL.md) for directory manifests and collision checks, and [aero-content-authoring](../aero-content-authoring/SKILL.md) to embed or link the tool in Markdown.

Verify before finishing:
1. Tool works standalone (note whether `fetch`, ES modules, or WASM require a local HTTP server rather than `file://`).
2. Inside a `480px` iframe, layout has zero horizontal overflow, touch scrolling works cleanly, and the console has zero errors.
3. Core inputs, outputs, and file import/export flows pass with real data.
