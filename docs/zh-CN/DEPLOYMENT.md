# 编译与 Cloudflare Workers 部署指南

**文档语言：** 简体中文 · [English](../en/DEPLOYMENT.md)

主题为纯静态 Astro 构建，部署流程只需将生成的静态产物上传到 Cloudflare Workers Static Assets。项目提供两种自动发布方案，共用根目录的 `wrangler.json` 与 `tools/deploy.mjs`：

- **方案一：群晖 NAS 容器定时发布** — 适合将 Obsidian 笔记存放在本地 NAS 的作者，通过只读挂载与 DSM 任务计划定时构建发布。
- **方案二：GitHub Actions 自动发布** — 适合使用 GitHub 托管博客仓库与笔记（`src/content/posts/`）的作者，推送或定时触发自动构建部署。

---

## 准备工作与 `wrangler.json`

### 1. 准备 Cloudflare 凭据

- **Account ID**：目标 Cloudflare 账户 ID。
- **API Token**：可使用官方的 **Edit Cloudflare Workers** 模板创建；若需要自动绑定自定义域名，Token 还需具备对应域名 Zone 的路由编辑权限。

### 2. 配置 `wrangler.json`

主题根目录自带 `wrangler.json`，默认会生成可访问的 `*.workers.dev` 地址：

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

- **Worker 名称（`name`）**：同一 Cloudflare 账户下部署多个站点时，请修改 `name` 以免覆盖。
- **自定义域名（`routes`）**：需要绑定自己的域名时，可添加 `routes` 字段；绑定后如需关闭 `*.workers.dev` 访问，将 `workers_dev` 设为 `false`：

```json
  "routes": [
    { "pattern": "blog.example.com", "custom_domain": true }
  ]
```

> [!NOTE]
> - 账户 ID 与 API Token 请放在 Compose 环境变量或 GitHub Secrets 中，不要写入 `wrangler.json`；也不要在 `wrangler.json` 中手动添加 `assets.directory`。
> - 修改 `wrangler.json` 后无需重建 Docker 镜像或修改 GitHub Actions 工作流，下次执行发布即生效。
> - 如需彻底解绑全部自定义域名，请在 Cloudflare 控制台的 **Domains & Routes** 中手动删除（仅从 `wrangler.json` 移除 `routes` 不会自动解绑最后一个域名）；Cloudflare Access 访问策略也需在控制台单独配置。

---

## 方案一：群晖 NAS 容器定时发布

构建容器通过只读挂载读取你的主题目录与 NAS 笔记目录，构建与部署完成后自动退出，不会修改笔记源文件。

### 1. 准备 `compose.yaml`

在 NAS 上找一个项目目录放入主题源码（包含 `Dockerfile`、`package.json`、`package-lock.json` 与 `tools/`），将 [compose.yaml](../../examples/deployment/compose.yaml) 复制到主题根目录并命名为 `compose.yaml`：

- **环境变量**：填写 `CLOUDFLARE_ACCOUNT_ID` 与 `CLOUDFLARE_API_TOKEN`；`THEME_DIR` 保持默认 `/theme`（与挂载目标一致）。
- **目录挂载**：主题根目录以只读方式挂载到 `/theme`，NAS 笔记目录以只读方式挂载到 `/theme/src/content/posts`（如果修改了 `src/config/content.config.ts` 中的 `notesDir`，挂载目标需对应调整），`./publisher-data:/data` 用于保存构建输出与缓存：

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
> 日常修改文章、主题配置、图片或歌单后，下次任务会自动读取最新内容，**无需重建镜像**。只有更新主题的 `package.json`、`package-lock.json`、`Dockerfile` 或 `tools/` 时，才需要重新执行 `docker compose build`。

### 2. 首次构建与验证

在主题根目录依次执行镜像构建与干跑测试（仅编译并校验 Wrangler 配置，不上传线上站点）：

```sh
docker compose build
docker compose run --rm publisher --dry-run
```

检查容器日志及 `publisher-data/dist/` 中的页面与附件无误后，执行正式发布：

```sh
docker compose run --rm publisher
```

### 3. 配置 DSM 定时任务

打开群晖 **控制面板 → 任务计划 → 新增 → 计划的任务 → 用户定义的脚本**，按需设置执行周期，并在主题根目录运行：

```sh
docker compose run --rm publisher
```

如果两次任务触发时间重叠，内置文件锁会自动跳过并发执行，避免构建产物互相覆盖。

### 4. 输出目录与日志

- `publisher-data/published-notes.json`：本次扫描出的已发布文章清单。
- `publisher-data/dist/`：最近一次构建生成的静态站点文件。
- 所有构建与 Wrangler 部署日志均直接输出到容器日志，可通过群晖 Container Manager 或 `docker logs` 查看。

---

## 方案二：GitHub Actions 自动发布

### 1. 准备仓库与工作流

- **通过 GitHub Template 创建（推荐）**：在主题仓库主页点击 **Use this template** 创建自己的仓库，仓库已自带 `.github/workflows/publish.yml`。如果不想公开尚未发布的草稿笔记，建议将仓库设为 **Private（私有）**。
  - 仓库附带的 `.github/workflows/release.yml` 仅在推送 `v*` 版本标签时用于打包发行版，日常更新博客不会触发，可忽略或删除。
- **通过 `*-theme.tar.gz` 建库**：自行初始化仓库时，将 [publish.yml](../../examples/deployment/publish.yml) 复制为仓库根目录的 `.github/workflows/publish.yml`。

### 2. 配置 GitHub Secrets

在仓库的 **Settings → Secrets and variables → Actions → Repository secrets** 中添加：

| Secret 名称 | 说明 |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 账户 ID |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token |

### 3. 触发方式

- **推送自动发布（`push`）**：推送到 `main` 或 `master` 分支时自动构建并部署（已忽略 `docs/**`、`README.md`、`LICENSE` 等纯文档修改）。
- **定时发布（`schedule`）**：默认每天 UTC 11:00 自动执行一次。若仓库连续 **60 天没有新提交**，GitHub 会自动暂停定时触发器，可在 Actions 页面手动重新启用。
- **手动触发（`workflow_dispatch`）**：在仓库 **Actions → Publish blog → Run workflow** 手动运行，可勾选 `dry_run` 仅检查与干跑。

> [!NOTE]
> 如果尚未配置 Cloudflare Secrets，`push` 与 `schedule` 会自动回退为仅执行 `npm run build` 检查能否正常编译；手动点击正式部署则会明确报错提醒配置 Secrets。

### 4. 音频文件体积提示

Cloudflare Workers 免费版单文件上限为 **25 MiB**。如果有较大的音频文件，建议托管在支持 CORS 的外部 HTTPS 对象存储中，并在 `public/audio/playlist.json` 里填写外链。

---

## 本地命令行部署与排错

除容器和 GitHub Actions 外，也可以在本机使用 **Node.js 22（`>=22.22.0`）** 直接执行部署脚本（需先在当前终端设置 `CLOUDFLARE_ACCOUNT_ID` 与 `CLOUDFLARE_API_TOKEN` 环境变量）：

- `npm run deploy:build`：仅执行发布扫描与静态构建。
- `npm run deploy:dry-run`：构建并执行 Wrangler 干跑验证（不上传）。
- `npm run deploy`：构建并正式发布到 Cloudflare Workers。

### 常见排错

- **干跑通过但正式发布失败**：检查 API Token 是否拥有目标账户的 Workers 编辑权限，以及对应域名的 Zone 路由权限。
- **发布后域名无法访问**：核对 `wrangler.json` 中的 `routes`、`workers_dev` 设置，以及 Cloudflare 控制台中的域名解析和 Access 策略。

参考文档：[Cloudflare Astro 静态部署](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/) · [Cloudflare Static Assets 限制](https://developers.cloudflare.com/workers/platform/limits/#static-assets)
