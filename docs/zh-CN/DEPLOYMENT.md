# 编译与 Cloudflare Workers 部署指南

**文档语言：** 简体中文 · [English](../en/DEPLOYMENT.md)

主题保持 Astro 静态构建，发布流程只负责生成静态站点并通过 Wrangler 上传 Worker Static Assets，线上不需要 SSR、R2 或数据库。项目提供两种自动发布方案：

- **方案一：群晖 NAS 容器 + DSM 任务计划定时发布** — 适合将笔记保存在本地 NAS Obsidian Vault 的作者，使用只读挂载、单次执行构建容器及群晖 DSM 任务计划定时触发。
- **方案二：GitHub Actions 自动编译与发布** — 适合将仓库用作 GitHub Template（或自行托管在 GitHub）、把笔记提交到 `src/content/posts/` 的作者，无需 NAS 即可在推送或定时触发时完成构建与部署。

两种方案共用同一套根目录 `wrangler.json` 配置及 `tools/deploy.mjs` 检查、构建与发布流程。

## 准备与 Wrangler 共享配置

无论采用方案一还是方案二，都需要先准备 Cloudflare 凭据与站点配置：

- 准备 Cloudflare Account ID 和允许编辑目标账户 Workers 的 API Token，可使用官方 Edit Cloudflare Workers 模板。
- 在主题根目录的 `wrangler.json` 中设置 Worker 名称、兼容性日期和可选域名路由；首次发布可创建 Worker，配置自定义域名需要域名已托管于目标 Cloudflare 账户且 Token 有相应权限。Cloudflare Access 仍在控制台配置。

在方案一中，构建镜像不包含内置调度器（无 `Supercronic`），定时触发交由群晖 DSM **控制面板 → 任务计划**（执行 `docker compose run --rm publisher`）负责。每次触发直接读取 `/theme/wrangler.json`；在方案二中，GitHub Actions 直接读取仓库根目录的 `wrangler.json`。文件是标准 JSON，不支持注释或尾逗号；保留它在主题根目录，不要放入 `public/`。文件随源码发布包提供，但不进入镜像或上传产物。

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

默认模板启用了 `workers_dev: true`、关闭版本预览地址且未配置自定义域名，部署后可直接通过 Cloudflare 分配的 `*.workers.dev` 地址访问。如果在同一 Cloudflare 账户下部署多个站点，请修改 `name` 以避免同名覆盖。需要绑定自定义域名时，可加入 `routes`：

```json
  "routes": [
    { "pattern": "blog.example.com", "custom_domain": true }
  ]
```

请替换为自己的域名后再发布；绑定自定义域名后如需关闭 `*.workers.dev` 访问，可将 `workers_dev` 设为 `false`。普通路由也支持 `"routes": ["example.com/diary/*"]`，或带 `zone_id`、`zone_name` 的路由对象；也可使用单个 `route`，但不能同时设置 `route` 和 `routes`。

发布工具不再在构建前额外校验或重写 `wrangler.json`，而是直接将该配置传给 Wrangler（`wrangler deploy --config wrangler.json --assets dist`），所有字段校验与解析交由固定版本的 Wrangler 执行。

不要在 `wrangler.json` 中手动填写 `assets.directory`（由发布工具通过 `--assets` 传入）。账户 ID 与 Token 放在 Compose 环境变量或 GitHub Repository Secrets 中，不要放进 `wrangler.json`。配置缺失或无效时由 Wrangler 直接报错并退出。

修改此文件无需重建容器镜像（方案一）或修改工作流（方案二），重新执行一次发布或等待定时任务即可。`--dry-run` 验证配置和构建但不修改线上域名。真实发布时，域名变更由 Wrangler 应用；固定版本 4.152.0 在域名/路由列表为空时会跳过相应发布操作，因此**删除配置项或设为 `routes: []` 不保证解除已有绑定**，解绑最后一个域名请在 Cloudflare 控制台的 Domains & Routes 中删除。Access 策略也不会由该文件自动创建。

---

## 方案一：群晖容器定时发布

容器是编译工具，主题是运行时输入：`/app` 仅包含 Node、固定依赖和发布工具；`THEME_DIR` 指定只读挂载的主题目录，默认 `/theme`；`/data` 保存零复制软链工作区（`workspace/`）、构建产物（`dist/`）、发布清单（`published-notes.json`）和 `flock` 锁文件（`publish.lock`）。镜像不包含主题源码、主题配置、图片、歌单或笔记。每次任务直接通过只读挂载读取主题与笔记，不修改主题或 Vault，也不在挂载目录执行 `npm install`。

### 准备与 Compose 配置

- 群晖 Container Manager 的项目目录中放置完整主题源码（含 `Dockerfile` 和锁文件）。
- 笔记存放在独立 NAS 目录，推荐不放入 Docker 构建上下文。

将 [compose.yaml](../../examples/deployment/compose.yaml) 复制到主题根目录，命名为 `compose.yaml`，再在 Container Manager 中为这个目录建立项目。示例的构建上下文和主题挂载来源均为 `.`。不要直接以示例子目录作为构建上下文。

若沿用外层项目目录结构：

```text
astro-publisher/
├── compose.yaml
├── astro-theme-aero/     # 主题、Dockerfile、tools 和依赖清单
└── data/                # 现有日志与状态
```

则将 `build.context` 和 `/theme` 挂载的 `source` 均设为 `./astro-theme-aero`，保留原有 `./data:/data`。默认示例使用 `./publisher-data:/data`；不要因迁移更换已有数据目录。

在实际 Compose 文件中填写：

| 参数 | 含义 |
| --- | --- |
| `THEME_DIR` | 容器内主题读取位置，默认 `/theme`，必须与主题挂载目标一致。不是笔记目录覆盖项。 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 账户 ID。 |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API Token。 |

凭据直接写在 Compose 的 `environment` 中。仓库仅保存占位符示例；实际的根目录 `compose.yaml`、`publisher-data/` 和 `.env*` 已被 Git 忽略，Docker 构建上下文也不包含实际 Compose 文件。镜像不再保留 `CRON_SCHEDULE` 与 `TZ`，也不设 `restart: unless-stopped`，每次任务构建并发布后即退出。

从旧版迁移：将 Compose 的 `WORKER_NAME` 值填入 `wrangler.json` 的 `name`，移除 `WORKER_NAME`、`CRON_SCHEDULE`、`TZ` 与 `restart: unless-stopped`，并重建一次工具镜像。以后仅调整部署参数不需要重建。

笔记目录仍只由主题 `src/config/content.config.ts` 中的 `notesDir` 决定，没有 `CONTENT_DIR`。默认配置保持 `./src/content/posts`，对应挂载目标 `/theme/src/content/posts`：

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

修改 `source` 为实际 NAS 目录；若修改 `notesDir`，也要相应调整挂载目标。默认笔记位置被嵌套的只读 Vault 挂载覆盖。`create_host_path: false` 用于在 NAS 路径不存在时直接失败，避免误建空目录。运行用户必须能读取主题和笔记并写入数据目录。`.dockerignore` 仅放行依赖清单和 `tools/`，整个主题 `src/`、`public/` 和 Vault 均不进入镜像。主题整个 `public/` 已挂载，无需单独挂载 `public/audio/`。

修改主题配置、页面、样式、图片、音频、歌单或日记后，下次任务直接读取，无需重建镜像；浏览器仍须等待发布完成才能看到更新。只有 `package.json`、`package-lock.json` 或发布工具（`tools/`、`Dockerfile`）变化时才重新执行 `docker compose build`。

### 第一次验证、日常运行与 DSM 任务计划

在 NAS 项目目录中执行一次构建与干跑验证：

```sh
docker compose build
docker compose run --rm publisher --dry-run
```

`--dry-run` 实际构建并执行 Wrangler dry run，不上传线上站点。查看容器输出和 `publisher-data/dist/` 中的 HTML、附件后，再执行真正发布：

```sh
docker compose run --rm publisher
```

日常定时发布请直接在群晖 DSM **控制面板 → 任务计划 → 新增 → 计划的任务 → 用户定义的脚本**中配置触发时间，运行脚本填写项目目录的 `docker compose run --rm publisher`（也可在需要时传入 `--build-only` 或 `--dry-run`）。每次任务直接以 `node tools/deploy.mjs` 启动并在完成或报错时立即退出；若前后两次触发重叠，Linux `flock -n /data/publish.lock` 会阻止并发写入。

发布容器不开放端口，也不需要挂载 Docker socket。Node 固定为 24.22.1，Wrangler 与其他依赖由 `package-lock.json` 固定。首次镜像构建仅需拉取基础镜像与 npm 依赖；每次定时任务不重新安装依赖或自动拉取主题更新。

### 输出与排错

`/data` 对应 NAS 的 `publisher-data/`：

- `published-notes.json`：任务 1 扫描出的 `publish: true` 笔记清单。
- `workspace/`：复用的固定软链工作目录，保存 Astro `.astro/` 编译缓存。
- `dist/`：最近一次构建产出的静态站点目录。
- `publish.lock`：Linux `flock` 并发互斥锁文件。

所有任务与 Wrangler 输出均直接打印到容器标准输出/标准错误，请通过 Container Manager 或 `docker logs` 查看。

本机也可使用 Node.js 24 运行 `npm run deploy:build`（仅构建）、`npm run deploy:dry-run` 或 `npm run deploy`。先编辑主题根目录的 `wrangler.json` 并在当前终端设置部署所需环境变量。未设置 `THEME_DIR` 时，本机默认读取发布脚本所在的项目根目录；设置后可编译独立主题目录。默认工作数据在工具项目的 `.astro/publisher/`；`PUBLISHER_DATA_DIR` 只控制工作数据位置，容器固定为 `/data`，不影响笔记读取目录。

---

## 方案二：GitHub Actions 自动编译与发布

如果没有 NAS，建议将本主题仓库作为 GitHub Template 复制到自己的 GitHub 账号下，将日记直接提交到仓库的 `src/content/posts/` 目录，由 GitHub Actions 自动编译并部署到 Cloudflare Workers。

### 1. 创建仓库与准备工作流

- **通过 GitHub Template 创建（推荐）**：在主题仓库页面点击 **Use this template** 创建自己的仓库。若不想将未发布草稿或私人笔记公开在 Git 历史中，创建时或创建后可将仓库设为 **Private（私有）**；仅不设置 `publish: true` 并不能阻止 Git 历史中的源文件被公开仓库访问。
  - Template 复制的仓库已自带 `.github/workflows/publish.yml`。
  - 仓库内附带的 `.github/workflows/release.yml` 用于作者打包主题发行版，仅在推送 `v*` 版本标签时运行，日常博客提交不会触发，可忽略或按需移除。
- **通过 `*-theme.tar.gz` 主题包创建**：从 Release 解压主题包并自行初始化 Git 仓库推送到 GitHub 时，请将 [publish.yml](../../examples/deployment/publish.yml) 复制为仓库根目录下的 `.github/workflows/publish.yml`。

### 2. 配置 GitHub Secrets

进入仓库的 **Settings → Secrets and variables → Actions → Repository secrets**，添加以下两项：

| Secret 名称 | 说明 |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 账户 ID |
| `CLOUDFLARE_API_TOKEN` | 具备 Workers 编辑权限的 Cloudflare API Token |

### 3. 触发规则与无凭据回退行为

工作流使用 `concurrency` 防止并发部署冲突，支持三种触发方式：

- **推送自动发布（`push`）**：推送到 `main` 或 `master` 分支时自动运行（已忽略 `docs/**`、`README.md`、`LICENSE` 等纯文档变动）。将新日记或 `public/` 资源提交并推送后即可触发上线。
- **定时任务（`schedule`）**：默认每天 `0 11 * * *`（**UTC 11:00**，即美西标准时间 03:00）自动执行。注意 GitHub Actions 的 cron 固定按 UTC 解释且在高峰期可能有数分钟延迟；另外若仓库连续 **60 天没有任何新提交**，GitHub 会自动暂停 `schedule` 触发器，可在 Actions 页面手动重新启用。
- **手动触发（`workflow_dispatch`）**：在仓库 **Actions → Publish blog → Run workflow** 手动运行，提供 `dry_run` 开关（勾选后执行检查、构建和 Wrangler `--dry-run`，不上传线上站点）。

未配置 Cloudflare Secrets 时的行为设计：
- 在公开模板仓库、或尚未配置 Secrets（例如仅先提交配置或选择方案一 NAS）的仓库中，`push` 与 `schedule` 会自动**回退为仅执行 `npm run build`**，用来校验文章和站点能否正常编译，而不会报错红叉。
- 在 Actions 页面**手动触发 `workflow_dispatch` 且未勾选 `dry_run`** 时，如果缺少上述 Secrets，工作流会**明确报错失败**，避免误以为已成功部署。

### 4. 与本地 / NAS 发布的行为一致性

GitHub Actions 工作流直接调用 `npm run deploy`（与 `npm run deploy:dry-run`），复用下文相同的发布流水线；如果音频文件较大，建议注意 Cloudflare Workers Free 的单文件 **25 MiB** 上限和 Git 仓库体积限制，在 `public/audio/playlist.json` 中改用支持 CORS 的外部 HTTPS 音频链接。运行日志直接输出到 GitHub Actions 步骤日志中。

---

## 单次发布的行为与共同排错

无论通过方案一（容器定时/手动）还是方案二（GitHub Actions 执行 `npm run deploy`），单次发布均执行以下步骤：

1. 在 Linux 上通过 `flock -n /data/publish.lock` 获取并发互斥锁；已有任务运行时立即非零退出。
2. 扫描 `notesDir` 下所有 Markdown 文件的 Frontmatter，筛选 `publish: true` 的相对路径并写入 `published-notes.json`。
3. 通过固定软链工作区（`/data/workspace`）调用 `astro build`，由 Astro 原生 `glob()` 按清单读取并编译静态站点到 `dist/`。
4. 通过 `wrangler deploy --config wrangler.json --assets dist` 推送产物到 Cloudflare Workers。任一步骤出错即直接非零退出，等待下一次定时任务触发。

如果 dry run 通过但真实部署失败，检查 Token 的账户范围、Workers 及域名路由权限；网络中断造成结果不确定时，以 Cloudflare 部署历史为准。若域名不可访问，检查 `wrangler.json` 的路由、`workers_dev` 开关以及 Cloudflare Access 设置。

参考：[Cloudflare Astro 静态部署](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/)、[Static Assets 限制](https://developers.cloudflare.com/workers/platform/limits/#static-assets)。
