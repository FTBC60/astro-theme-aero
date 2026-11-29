# Build and Cloudflare Workers Deployment Guide

**Documentation language:** [简体中文](../zh-CN/DEPLOYMENT.md) · English

The theme builds static HTML. Automated publishing generates the site and uploads Worker Static Assets with Wrangler, without SSR, R2, or a database at runtime. Two deployment options are provided:

- **Option 1: Scheduled publishing on Synology (Container + DSM Task Scheduler)** — For authors keeping notes in a local NAS Obsidian Vault, using read-only bind mounts, a one-shot build container, and Synology DSM Task Scheduler.
- **Option 2: Automated publishing with GitHub Actions** — For authors using the repository as a GitHub Template (or hosting their theme on GitHub) with notes committed to `src/content/posts/`, building and deploying on push or schedule without a NAS.

Both options share the same root `wrangler.json` configuration and `tools/deploy.mjs` check, build, and deployment pipeline.

## Prerequisites and shared Wrangler configuration

Before setting up either option, prepare your Cloudflare credentials and site configuration:

- Obtain a Cloudflare account ID and an API token with Workers edit access to that account; the official Edit Cloudflare Workers template is a starting point.
- Set the Worker name, compatibility date, and optional routes in the theme's root `wrangler.json`. Initial deployment can create the Worker; custom domains require the zone to be hosted in the target account and appropriate token permissions. Configure Access in Cloudflare separately.

The theme's root `wrangler.json` is the single source of deployment settings. In Option 1, the image contains no built-in cron daemon (no `Supercronic`); scheduling is handled by Synology DSM **Control Panel → Task Scheduler** running `docker compose run --rm publisher`, reading `/theme/wrangler.json` on every run (`name` replaces the old Compose `WORKER_NAME`, which no longer overrides anything). In Option 2, GitHub Actions reads `wrangler.json` directly from the repository root. This is standard JSON without comments or trailing commas. Keep the file outside `public/`: it is included in source archives but excluded from the Docker image, staged Astro inputs, and uploaded site.

```json
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "aero-diary",
  "compatibility_date": "2026-10-25",
  "send_metrics": false,
  "workers_dev": true,
  "preview_urls": false,
  "assets": {
    "html_handling": "force-trailing-slash",
    "not_found_handling": "none"
  }
}
```

The default template enables `workers_dev: true`, disables preview URLs, and configures no custom domains, so deployments are immediately reachable on your account's `*.workers.dev` subdomain. If you deploy multiple sites under the same Cloudflare account, change `name` to avoid overwriting an existing Worker. To bind a custom domain, add `routes`:

```json
  "routes": [
    { "pattern": "blog.example.com", "custom_domain": true }
  ]
```

Replace the example hostname before publishing. Once a custom domain is bound, you can set `"workers_dev": false` if you want to disable the `*.workers.dev` endpoint. Standard routes can also use strings such as `"routes": ["example.com/diary/*"]` or route objects with `zone_id`/`zone_name`. A single `route` is also accepted; do not combine it with `routes`.

The publisher no longer pre-validates or rewrites `wrangler.json`; it passes the file directly to Wrangler (`wrangler deploy --config wrangler.json --assets dist`), delegating all schema and field validation to the pinned Wrangler version.

Do not set `assets.directory` in `wrangler.json` (the publisher supplies it via `--assets`). Keep account ID and token in Compose environment variables or GitHub Repository Secrets, not in `wrangler.json`. Missing or invalid configuration fails directly in Wrangler.

Changes need no container rebuild (Option 1) or workflow change (Option 2): publish once or wait for the schedule. Dry runs do not modify live domains. Wrangler applies routes during real deployment. Pinned Wrangler 4.152.0 skips the corresponding domain/route publication when its list is empty: **omitting routes or setting `routes: []` does not guarantee removing existing bindings**. Remove the last binding in Cloudflare Domains & Routes. Access policies are managed separately.

---

## Option 1: Scheduled publishing on Synology

The image is a build tool: `/app` holds fixed dependencies and publisher tools, `THEME_DIR` selects a read-only theme mount (default `/theme`), and `/data` holds the reused symlink workspace (`workspace/`), built site (`dist/`), publication manifest (`published-notes.json`), and `flock` lock (`publish.lock`). Theme code, configuration, images, playlists, and notes are not installed in the image. Every job reads the mounted theme and notes directly, without modifying them or running `npm install` there.

### Setup and Compose configuration

- Put the complete theme source, `Dockerfile`, and lockfile in a Container Manager project directory.
- Keep NAS notes outside the Docker build context where possible.

Copy [compose.yaml](../../examples/deployment/compose.yaml) to `compose.yaml` in the theme root. Create the Container Manager project from that root, not the examples subdirectory. Fill the actual file's environment values.

If Compose is in a parent project directory with the theme under `./astro-theme-aero/`, set both `build.context` and the `/theme` mount source to `./astro-theme-aero`. Preserve the existing data mount (for example, `./data:/data`); the template uses `./publisher-data:/data` for a new installation.

| Variable | Meaning |
| --- | --- |
| `THEME_DIR` | Container path of the theme mount, default `/theme`. This is not an override for `notesDir`. |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID. |
| `CLOUDFLARE_API_TOKEN` | API token for deployment. |

Credentials go directly in Compose `environment`. Only placeholder examples belong to the repository. The actual root `compose.yaml`, `publisher-data/`, and `.env*` are Git-ignored, and the Docker build context excludes the actual Compose file. The image no longer uses `CRON_SCHEDULE`, `TZ`, or `restart: unless-stopped`; each container invocation builds, publishes, and exits.

To migrate from an older setup, move the Compose `WORKER_NAME` value to `wrangler.json` as `name`, remove `WORKER_NAME`, `CRON_SCHEDULE`, `TZ`, and `restart: unless-stopped`, and rebuild the tool image once. Later deployment-setting changes need no rebuild.

`notesDir` in the theme's `src/config/content.config.ts` remains the only notes setting. There is no `CONTENT_DIR` override. With the default `./src/content/posts`, mount notes at `/theme/src/content/posts`:

```yaml
volumes:
  - type: bind
    source: .
    target: /theme
    read_only: true
    bind:
      create_host_path: false
  - type: bind
    source: /volume1/Files/Vault/Notes
    target: /theme/src/content/posts
    read_only: true
    bind:
      create_host_path: false
  - ./publisher-data:/data
```

Change the source to the NAS directory. Changing `notesDir` also requires changing the matching container target. The nested read-only Vault mount replaces the theme's default notes path. Disabling host-path creation makes a missing NAS directory fail instead of creating an empty one. The container user needs read access to theme and notes, and write access to data. `.dockerignore` permits only dependency manifests and `tools/`; all theme files and notes stay outside the image. A separate `public/audio/` mount is unnecessary because the entire theme is mounted.

Changes to theme configuration, pages, styles, images, audio, playlists, or notes are read by the next run without rebuilding the image. Browsers see changes after publication. Rebuild only when `package.json`, `package-lock.json`, or publisher tools (`tools/`, `Dockerfile`) change via `docker compose build`.

### First run and DSM Task Scheduler

From the NAS project root:

```sh
docker compose build
docker compose run --rm publisher --dry-run
```

`--dry-run` builds the site and runs `wrangler deploy --dry-run` without uploading. Inspect container logs and `publisher-data/dist/`, then publish directly:

```sh
docker compose run --rm publisher
```

For recurring scheduled runs, create a **User-defined script** in Synology DSM **Control Panel → Task Scheduler** that executes `docker compose run --rm publisher` in your project directory (you can also pass `--dry-run` or `--build-only` when testing). Each invocation runs `node tools/deploy.mjs` directly and exits on completion or failure; overlapping runs on Linux are rejected immediately by `flock -n /data/publish.lock`.

The container exposes no ports and needs no Docker socket. Node is pinned to 24.22.1, and Wrangler/dependencies are pinned by the lockfile. Image creation pulls the base image and npm dependencies; scheduled runs do not reinstall packages or pull theme updates.

### Logs and state

The NAS `publisher-data/` directory is mounted at `/data`:

- `published-notes.json`: relative paths of notes with `publish: true` scanned in Task 1.
- `workspace/`: reused fixed symlink workspace holding Astro's `.astro/` cache.
- `dist/`: latest built static site output.
- `publish.lock`: Linux `flock` concurrency lock file.

All job and Wrangler logs stream directly to container stdout/stderr and are viewed via Container Manager or `docker logs`.

With Node.js 24 locally, edit the theme's `wrangler.json`, set the required deployment environment variables, and use `npm run deploy:build`, `npm run deploy:dry-run`, or `npm run deploy`. Without `THEME_DIR`, local publishing reads the tool project's root; set it to build a separate theme directory. Local state defaults to the tool project's `.astro/publisher/`. `PUBLISHER_DATA_DIR` controls writable work data only; the container sets it to `/data`. It never overrides the notes directory.

---

## Option 2: Automated publishing with GitHub Actions

If you do not run a NAS, use this theme repository as a GitHub Template, commit your posts under `src/content/posts/`, and let GitHub Actions check, build, and deploy to Cloudflare Workers.

### 1. Set up the repository and workflow

- **Using GitHub Template (recommended)**: Click **Use this template** on the theme repository to create your own copy. If you want to keep private or unpublished notes out of public Git history, make your new repository **Private** (omitting `publish: true` prevents HTML generation, not Git source access in a public repo).
  - Template copies already include `.github/workflows/publish.yml`.
  - `.github/workflows/release.yml` is only for packaging theme releases when pushing `v*` tags; it does not run during normal blogging and can be ignored or removed.
- **Using a `*-theme.tar.gz` release archive**: If you extracted a release archive and pushed it to a new GitHub repository, copy [publish.yml](../../examples/deployment/publish.yml) to `.github/workflows/publish.yml` in your repository root.

### 2. Configure GitHub Secrets

In your repository's **Settings → Secrets and variables → Actions → Repository secrets**, add:

| Secret | Description |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with Workers edit permissions |

### 3. Triggers and fallback behavior

The workflow uses a `concurrency` group to prevent overlapping deployments and supports three triggers:

- **Push (`push`)**: Runs on pushes to `main` or `master` (ignoring doc-only changes under `docs/**`, `README.md`, `LICENSE`, etc.). Pushing new posts or `public/` assets triggers an immediate build and deployment.
- **Schedule (`schedule`)**: Runs daily at `0 11 * * *` (**11:00 UTC**, 03:00 PST). GitHub Actions schedules always run in UTC and may experience a few minutes of queue jitter. Note that GitHub automatically disables scheduled workflows after **60 days** of repository inactivity; re-enable them in the Actions tab if paused.
- **Manual run (`workflow_dispatch`)**: Trigger from **Actions → Publish blog → Run workflow**, with an optional `dry_run` checkbox (runs checks, build, and `wrangler deploy --dry-run` without uploading).

Behavior when Cloudflare Secrets are not configured:
- On `push` and `schedule` in the public template repository (or before you add Secrets / when using Option 1 NAS), the workflow automatically **falls back to `npm run build` only** so CI verifies compilation without failing.
- On a manual `workflow_dispatch` run with `dry_run` unchecked, missing Secrets **fail explicitly** so misconfigured deployments do not succeed silently.

### 4. Consistency with local and NAS publishing

The workflow invokes `npm run deploy` (and `npm run deploy:dry-run`), sharing the exact same build and deployment pipeline described below. Keep Cloudflare Workers Free limits (**25 MiB per file** and **20,000 files**) and Git repository size in mind for `public/audio/`; for larger tracks, use CORS-enabled external HTTPS URLs in `public/audio/playlist.json`. Run logs stream directly to the GitHub Actions step output.

---

## Publication lifecycle and troubleshooting

Whether invoked from Option 1 (container schedule or manual run) or Option 2 (GitHub Actions running `npm run deploy`), a single publication job follows these steps:

1. On Linux, acquire an exclusive non-blocking lock with `flock -n /data/publish.lock`. Concurrent invocations exit nonzero immediately.
2. Scan Markdown Frontmatter under `notesDir`, collect relative paths with `publish: true`, and write `published-notes.json`.
3. Run `astro build` through the fixed symlink workspace (`/data/workspace`), loading the manifest entries with Astro's native `glob()` loader into `dist/`.
4. Deploy `dist/` to Cloudflare Workers via `wrangler deploy --config wrangler.json --assets dist`. Any failure exits nonzero immediately and waits for the next scheduled run.

If a container is interrupted while holding `/data/publish.lock`, the kernel releases `flock` automatically upon process exit.

If upload fails after a successful dry run, check account scope, Workers permissions, and route permissions. When a network interruption leaves the result uncertain, consult Cloudflare deployment history. Check `wrangler.json` routes, the `workers_dev` switch, and Access settings if the site is inaccessible.

References: [Cloudflare Astro deployment](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/), [Static Assets limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets).
