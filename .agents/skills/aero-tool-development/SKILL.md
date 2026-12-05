---
name: aero-tool-development
description: Develop standalone browser tools for an Aero blog, including calculators, converters, games, visualizations and interactive ARG attachments. Use for new tool behavior; use aero-tool-packaging for an existing app and aero-content-authoring for the article.
---

# Develop an Aero Tool

Aero hosts independent HTML applications as article attachments. Keep all business logic, styles, dependencies, and runtime assets inside the tool itself.

## Architecture Boundary

- Never create Astro pages or components, alter theme routes or layouts, inject tool-specific JS/CSS or dependencies into the theme, or modify the content loader, resource compiler, or Publisher for an individual tool.
- If a requirement exceeds the existing interface, report the concrete limitation and a proposed solution for a human architectural decision instead of changing theme core.

## Build & Dependency Rules

- **Source isolation**: Keep React, Vue, Svelte, or other framework source trees, build scripts, and `node_modules` outside `notesDir` (configured in `src/config/content.config.ts`) and out of the theme's `package.json`/`package-lock.json`. Deliver only compiled static assets into `notesDir`.
- **Relative build config**: Configure bundlers (such as Vite) with a relative base path (e.g. `base: './'`). Do not use root-path History routing (`history.pushState(..., '/...')`); use hash routing or in-memory state switching instead.
- **Relative runtime URLs**: Use package-relative paths (`./...`) for scripts, styles, dynamic imports, workers, `fetch`, and WASM loaders so the tool works under any post slug or deployment base.
- **Local dependencies by default**: Prefer native browser APIs. When using third-party libraries, bundle their runtime files and licenses locally and list them in `manifest.json`; do not default to external CDNs (unless the tool inherently relies on an online API) so offline use and ZIP downloads keep working.

## Host Runtime Contract

Reference: [Embedded HTML tools](../../../docs/en/CONFIGURATION.md#embedded-html-tools) ([中文](../../../docs/zh-CN/CONFIGURATION.md#嵌入-html-工具)).

- **Viewport & layout**: Embedded frames render at full article width and a fixed `480px` height with internal scrolling. Support narrow viewports and keyboard operation.
- **Mobile touch scrolling**: Elements with `touch-action: none` (such as game boards or drawing canvases) must NOT fill the entire `480px` viewport; leave scrollable margins or instruction regions so touch users can scroll the page.
- **No host bridge**: Aero provides no automatic iframe resizing, no parent-child messaging API, and no state persistence after leaving the article.
- **Same-origin sandbox**: Embedded frames always use `sandbox="allow-scripts allow-downloads allow-same-origin"` (`referrerpolicy="no-referrer"`, lazy-loaded). Form submission, popups, and top-level navigation are blocked; same-origin `fetch`, WebAssembly, and browser storage are allowed.
- **Storage isolation**: Because frames share the blog's origin, prefix all `localStorage` and `IndexedDB` keys with a tool-specific namespace (e.g. `aero-tool-<name>:`). Never call `localStorage.clear()`, and degrade gracefully when storage is blocked.
- **Trusted code only**: `allow-scripts` + `allow-same-origin` provides no opaque-origin isolation; the iframe can access the parent DOM and site storage. Publish only author-reviewed code.
- **File I/O**: Use explicit buttons for exports and `<input type="file">` for imports, validating file size and content locally inside the tool.

## Handoff & Acceptance

- Start from [calculator.html](../../../examples/posts/en/tools/calculator.html) (single-file) or [timestamp/index.html](../../../examples/posts/en/tools/timestamp/index.html) (multi-file) when helpful.
- Use [aero-tool-packaging](../aero-tool-packaging/SKILL.md) to assemble multi-file manifests and avoid placement collisions; use [aero-content-authoring](../aero-content-authoring/SKILL.md) to embed or link the tool in Markdown.

Verify these before finishing:
1. Tool opens and works standalone (note if `fetch`, ES modules, or WASM require a local static HTTP server rather than `file://`).
2. Inside the `480px` article iframe, layout has no horizontal overflow, content scrolls cleanly (including on mobile touch viewports), and browser console has zero errors.
3. Core inputs, outputs, and file import/export flows are tested with real data.
