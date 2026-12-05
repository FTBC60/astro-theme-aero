# Build and Cloudflare Workers Deployment Guide

**Documentation language:** [简体中文](../zh-CN/DEPLOYMENT.md) · English

The theme builds pure static HTML, and automated deployment simply uploads `dist/` to Cloudflare Workers Static Assets. Two publishing workflows are included, both sharing the root `wrangler.json` and `tools/deploy.mjs`:

- **Option 1: Synology NAS container** — Ideal if your Obsidian Vault lives on a local NAS, using read-only bind mounts and DSM Task Scheduler.
- **Option 2: GitHub Actions** — Ideal if you host the blog repository and notes (`src/content/posts/`) on GitHub, deploying automatically on push or schedule.

---

## Prerequisites and `wrangler.json`

### 1. Prepare Cloudflare credentials

- **Account ID**: Your target Cloudflare account ID.
- **API Token**: Start with the official **Edit Cloudflare Workers** template. If binding custom domains, also include Zone route edit permissions for those domains.

### 2. Configure `wrangler.json`

The root `wrangler.json` comes preconfigured to publish to your account's `*.workers.dev` subdomain:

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

- **Worker name (`name`)**: Change `name` if deploying multiple sites under the same Cloudflare account.
- **Custom domains (`routes`)**: Add a `routes` array to bind your own domain; you can then set `workers_dev` to `false` if you want to disable the `*.workers.dev` URL:

```json
  "routes": [
    { "pattern": "blog.example.com", "custom_domain": true }
  ]
```

> [!NOTE]
> - Keep your Account ID and API Token in Compose environment variables or GitHub Secrets, never in `wrangler.json`. Do not set `assets.directory` manually either.
> - Editing `wrangler.json` does not require rebuilding the Docker image or changing the GitHub Actions workflow—the next run picks it up automatically.
> - To unbind the last custom domain, remove it in the Cloudflare dashboard under **Domains & Routes** (removing `routes` from `wrangler.json` alone does not automatically unbind an existing last domain). Configure Cloudflare Access policies in the dashboard as well.

---

## Option 1: Synology NAS container

The container reads your theme and notes via read-only bind mounts, builds and deploys once, and exits cleanly without modifying your Vault.

### 1. Set up `compose.yaml`

Place the theme source (`Dockerfile`, `package.json`, `package-lock.json`, and `tools/`) in a NAS project folder, then copy [compose.yaml](../../examples/deployment/compose.yaml) to `compose.yaml` in the theme root:

- **Environment variables**: Fill in `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`; keep `THEME_DIR` at `/theme` to match the mount target below.
- **Volume mounts**: Mount the theme root read-only at `/theme`, mount your NAS notes folder read-only at `/theme/src/content/posts` (adjust the target if you changed `notesDir` in `src/config/content.config.ts`), and map `./publisher-data:/data` for build state and output:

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

> [!TIP]
> Edits to posts, theme configs, images, or playlists are picked up automatically on the next run **without rebuilding the image**. Rebuild with `docker compose build` only when `package.json`, `package-lock.json`, `Dockerfile`, or `tools/` changes.

### 2. First build and verification

From the theme root, build the image and run a dry run (checks, builds, and validates Wrangler without uploading):

```sh
docker compose build
docker compose run --rm publisher --dry-run
```

After inspecting the container output and `publisher-data/dist/`, run a real deployment:

```sh
docker compose run --rm publisher
```

### 3. Schedule with DSM Task Scheduler

In Synology DSM **Control Panel → Task Scheduler → Create → Scheduled Task → User-defined script**, set your schedule and run in the theme root:

```sh
docker compose run --rm publisher
```

If two runs overlap, a file lock skips the concurrent run so build outputs cannot collide.

### 4. Output and logs

- `publisher-data/published-notes.json`: List of published posts scanned for the run.
- `publisher-data/dist/`: Most recent built static site.
- Build and Wrangler logs stream to standard container output, viewable in Container Manager or `docker logs`.

---

## Option 2: GitHub Actions

### 1. Set up the repository and workflow

- **Using GitHub Template (recommended)**: Click **Use this template** on the theme repository to create your own copy. It already includes `.github/workflows/publish.yml`. Set the repository to **Private** if you want to keep unpublished drafts out of public Git history.
  - `.github/workflows/release.yml` is only for packaging theme releases on `v*` tags and does not run during normal blogging; you can ignore or delete it.
- **Using a `*-theme.tar.gz` archive**: When initializing your own repository, copy [publish.yml](../../examples/deployment/publish.yml) to `.github/workflows/publish.yml`.

### 2. Configure GitHub Secrets

Under **Settings → Secrets and variables → Actions → Repository secrets**, add:

| Secret | Description |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token |

### 3. Triggers

- **Push (`push`)**: Builds and deploys on pushes to `main` or `master` (ignoring doc-only edits under `docs/**`, `README.md`, `LICENSE`, etc.).
- **Schedule (`schedule`)**: Runs daily at `0 11 * * *` (11:00 UTC). Note that GitHub pauses scheduled workflows after **60 days** with no commits; re-enable them in the Actions tab if needed.
- **Manual run (`workflow_dispatch`)**: Trigger from **Actions → Publish blog → Run workflow**, with an optional `dry_run` toggle.

> [!NOTE]
> If Cloudflare Secrets are not set yet, `push` and `schedule` runs automatically fall back to `npm run build` to verify compilation. Manual `workflow_dispatch` deployments without `dry_run` fail explicitly when Secrets are missing.

### 4. Audio file size limit

Cloudflare Workers Free enforces a **25 MiB** per-file limit. Host larger audio tracks on a CORS-enabled HTTPS object store and reference their URLs in `public/audio/playlist.json`.

---

## Local CLI deployment and troubleshooting

You can also run the publisher directly on your machine with **Node.js 22 (`>=22.22.0`)** (set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in your terminal environment first):

- `npm run deploy:build`: Run publication scanning and static build only.
- `npm run deploy:dry-run`: Build and run Wrangler dry-run validation without uploading.
- `npm run deploy`: Build and deploy to Cloudflare Workers.

### Troubleshooting

- **Dry run passes but deployment fails**: Check that your API token has Workers edit permission on the target account and route permissions on any custom domain zone.
- **Site unreachable after deployment**: Verify `routes`, `workers_dev`, DNS records, and Cloudflare Access settings in the Cloudflare dashboard.

References: [Cloudflare Astro deployment](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/) · [Cloudflare Static Assets limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)
