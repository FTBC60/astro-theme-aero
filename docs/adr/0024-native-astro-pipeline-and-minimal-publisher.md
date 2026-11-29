---
status: accepted
---

# 0024：回归 Astro 原生内容管线并重写零复制极简发布器

2026-11-28（America/Los_Angeles）。针对主题长期存在的磁盘 I/O 与编译耦合问题，分三个阶段完成整体瘦身与重构：**Publisher 极简重写（零复制软链工作区 + 3 步直通流水线 + Linux `flock`）**、**笔记编译交还 Astro 原生 `glob()` 与 Content Store**，以及 **HTML 工具包与共享资源系统缓存去重与模块合并**。本决策局部修订并替代 [ADR-0008](0008-isolated-scheduled-publisher.md)、[ADR-0009](0009-external-deployment-configuration.md)、[ADR-0010](0010-shared-public-resource-selection.md)、[ADR-0011](0011-publication-before-validation.md)、[ADR-0012](0012-obsidian-frontmatter-types.md)、[ADR-0016](0016-tool-package-file-manifests.md)、[ADR-0021](0021-github-actions-publishing-workflow.md) 与 [ADR-0022](0022-streamline-trust-boundaries-and-publisher-checks.md) 中的旧版发布及缓存实现机制。

## 背景

此前架构累计引入了三套高 I/O 与强耦合的自研基础设施：

1. **Publisher 全量复制与过度校验**：每次定时发布均新建 UUID 目录，全量拷贝主题源码、`public/`（按规则过滤）与整个笔记 Vault，拷贝前后各算一遍目录指纹并最多重试 3 次，随后执行 `astro check`、重写 `wrangler.json`、遍历检查 `dist/`（`inspectSite()`）、维护 `status.json`/`last-success.json`/独立日志文件，并在结束后销毁工作目录及 Astro 缓存。
2. **自定义 Loader 与脱离 Content Store 的编译状态**：`src/lib/notes-loader.ts` 每次全量扫描并串行编译全部公开笔记，随后清空并重建整个 Content Store；[note-compilation.mjs](../../src/lib/note-compilation.mjs) 混杂批次状态机、私有 Frontmatter 字段注入及 `.cache/aero-attachments.json`（`version: 4`）文件协议，绕开了 Astro 自身的增量缓存机制。
3. **工具包与资源交付的重复遍历**：[tool-package.mjs](../../src/lib/tool-package.mjs) 的 `checkedFile()` 对每个包成员都从 `notesDir` 根逐级重枚举 `readdir()` 与 `lstat()`；[note-resources.mjs](../../src/lib/note-resources.mjs) 对每条内部 `.md` 链接重复读盘解析目标笔记；[note-assets.mjs](../../src/integrations/note-assets.mjs) 在 Dev 请求中重读清单、在构建期两次循环重复校验 `realpath`。

## 决策

围绕“**Aero 只描述业务规则（发布许可、Obsidian 路径兼容、HTML 工具包交付），Astro 负责编译与缓存，操作系统/Wrangler 负责并发锁、日志与部署**”原则，落地以下三阶段重构：

### 第一阶段：Publisher 零复制极简发布器

1. **3 步直通流水线**（[publisher.mjs](../../tools/lib/publisher.mjs)、[note-publication.mjs](../../tools/lib/note-publication.mjs)）：
   - **任务 1（生成发布清单）**：调用 `scanPublishedNotes()` 仅解析 `notesDir` 下 `.md` 文件的 Frontmatter，筛选 `publish === true` 的相对路径并写入 `<dataDir>/published-notes.json`（清单保持原始文件路径；空清单允许构建空文章集合）。
   - **任务 2（固定软链工作区 + `astro build`）**：在跨次复用的 `<dataDir>/workspace/` 中维护 `src`、`public`、`tools`、`node_modules` 4 个顶层目录软链接，并复制 `tsconfig.json`、`package.json` 与最小 `astro.config.mjs` 包装（生成 `astro.project.config.mjs` 时补全显式 `.ts` 扩展名，`publisher.mjs` 为 `astro build` 子进程传入 `--preserve-symlinks` 且配置内保留 `vite.resolve.preserveSymlinks: true`），避免配置加载与 `get-tsconfig` 解引用回无 `node_modules` 的只读 `/theme`；实现 **0 字节源码/媒体复制**，构建产物输出至 `<dataDir>/dist/`，`.astro/` 缓存跨次保留。
   - **任务 3（Wrangler 部署）**：直接执行 `wrangler deploy --config wrangler.json --assets dist`（`--dry-run` 追加 `--dry-run`），Cloudflare 凭据继续通过容器/CI 环境变量透传，不再提前校验或改写 `wrangler.json`。
2. **原生并发锁、单次执行与极简进程控制**（[deploy.mjs](../../tools/deploy.mjs)、[Dockerfile](../../Dockerfile)、[compose.yaml](../../examples/deployment/compose.yaml)）：
   - 删除 `tools/scheduler.mjs`、Supercronic 二进制安装、`CRON_SCHEDULE`/`TZ` 及 Compose `restart: unless-stopped` 常驻守护配置，容器入口直接设为 `ENTRYPOINT ["node", "tools/deploy.mjs"]`；群晖定时触发交由 **DSM 任务计划**（执行 `docker compose run --rm publisher`），GitHub Actions 继续承担托管仓触发；
   - Linux 下通过系统 `flock -n <dataDir>/publish.lock` 互斥并发构建/发布任务（锁被占用时直接非零退出），移除 `proper-lockfile` 依赖；
   - 将 `publisher.mjs`（`runProcess()`）与 `deploy.mjs`（`flock` 调用）简化为 `spawnSync(..., { stdio: 'inherit' })`，删除 `AbortController`、进程组 `detached`/`SIGKILL` 超时定时器与信号桥接代码；全部输出直出标准输出/标准错误（由 `docker logs` 接管），任一步出错直接非零退出；
   - 删除 `notes-snapshot.mjs`、`deployment-config.mjs`、`astro check` 调用、`checkDependencies()`、`inspectSite()`、`status.json`、`last-success.json` 与独立日志落盘；[publish-files.mjs](../../tools/lib/publish-files.mjs) 与 [paths.mjs](../../tools/lib/paths.mjs) 仅保留 [export.mjs](../../tools/export.mjs) 及主题校验所需的导出范围与路径辅助函数；合并重复的 `note-publication.mjs` 为单一文件 [tools/lib/note-publication.mjs](../../tools/lib/note-publication.mjs)（供 `src/` 与 `tools/` 共用）；同步更新 [.github/workflows/publish.yml](../../.github/workflows/publish.yml) 与 [examples/deployment/publish.yml](../../examples/deployment/publish.yml)。

### 第二阶段：笔记编译交还 Astro 原生 `glob()` 与 Content Store

3. **原生 `glob()` 接入、路径转义与强制重渲染**（[src/content.config.ts](../../src/content.config.ts)）：
   - 将 Astro 已锁定的 `tinyglobby`（`0.2.17`）显式声明为直接依赖，在传入 `glob({ pattern, base, generateId })` 时调用 `tinyglobby.escapePath()` 统一转义发布清单中的相对路径（清单 JSON 仍保存未转义原始路径），避免目录或文件名包含 `[]`、`()`、`{}` 等特殊字符时被误作通配符；
   - 保持 `deferRender: false` 并在每次完整加载前调用 `context.store.clear()` 强制重渲染已发布笔记，彻底解决 `.md` 未变时外部依赖（工具包 `manifest.json` 增删成员/切换 `download`/非法 JSON、跨笔记互链目标改 `slug` 或撤回）因 Astro `digest` 命中缓存而滞后的问题；实测显示 100 / 300 篇文章全量重渲染耗时约 `7.4–7.9 s` / `11.9–13.5 s`，比 `deferRender: true`（`9.0 s` / `14.9–20.1 s`、峰值 RSS 高约 `85–235 MB` 且破坏 `dev` 启动直访与封面读取）更快更省内存，无需自建外部依赖缓存协议；
   - 删除 `src/lib/notes-loader.ts`，读取 `PUBLISHED_NOTES_FILE` 或在本地 `dev`/`build` 时调用 `scanPublishedNotes()`，由 Astro 承担 Markdown 解析与转 HTML、Schema 校验、Shiki 与数学公式；
   - 针对 Astro `@astrojs/internal-helpers/dist/yaml.js` 固定启用 `customTags: ["timestamp"]` 会将 Obsidian 无引号日期（如 `title: 2026-10-28`、`slug: 2026-10-28`）解析为 `Date` 的问题，在 Schema 与 `generateId` 中将 `Date` 还原为 `YYYY-MM-DD` 字符串，延续 [ADR-0012](0012-obsidian-frontmatter-types.md) 兼容语义；
   - 通过精简后的 `context.store` 代理拦截 `remark` 插件错误、跨文件重复 ID 与 `dev` 监听删改事件（已去掉 `syncPlanFromStore()` 与 `clear` 拦截）。
4. **纯 `remark` 插件与内存资源收集**（[src/lib/note-compilation.mjs](../../src/lib/note-compilation.mjs)、[posts.ts](../../src/lib/posts.ts)、[PostList.astro](../../src/components/PostList.astro)）：
   - 删除 `createNoteCompilation()` 批次状态机、`__aeroResources` 持久化 Frontmatter 注入、`syncPlanFromStore()` 及 `.cache/aero-attachments.json` 清单读写；
   - 将 `remarkNoteAssets` 精简为纯粹的 `remark` 插件（由 `noteAssets` Integration 在 `astro:config:setup` 自动注入），通过 `file.path` 判定归属 `notesRoot` 并跳过非 `publish: true` 笔记；
   - 单篇文章编译产出的资源清单直接写入进程内当前构建周期的 `collected` 映射表，再经 `applyCollectedResources()` 汇总交付；`cover` 解析结果保留在原生渲染 Frontmatter 中，供 [posts.ts](../../src/lib/posts.ts) 的 `postCover()` 与 [PostList.astro](../../src/components/PostList.astro) 读取。

### 第三阶段：工具包与共享资源缓存去重

5. **合并规划中间层与单次构建共享缓存**（[src/lib/note-assets.mjs](../../src/lib/note-assets.mjs)、[src/lib/tool-package.mjs](../../src/lib/tool-package.mjs)、[src/lib/note-resources.mjs](../../src/lib/note-resources.mjs)）：
   - 删除 `src/lib/note-resource-plan.mjs`，将 `finalizeResourcePlan()`、`resourceDelivery()` 及进程内共享状态函数合并入 [src/lib/note-assets.mjs](../../src/lib/note-assets.mjs)；
   - 在单次同步/构建周期内通过 `createResourceCache()` 共享 `readdir`（目录成员 `Set`）、`lstat`、`realpath`、`stat`、`notes`（内部 `.md` 互链目标 Frontmatter）与 `packages`（已校验的工具包 `manifest.json` 与成员列表），消除 `checkedFile()` 的逐级目录重枚举与共享工具包的重复校验；
   - `createToolArchive()` 接收预建 `Map` 索引并并发读取字节打包 ZIP。
6. **精简集成交付**（[src/integrations/note-assets.mjs](../../src/integrations/note-assets.mjs)）：
   - Dev 中间件内存直读 `state.delivery`，零磁盘清单读取；
   - `astro:build:done` 通过 `verifiedParents`（`Set`）与 `resolvedSources`（`Map`）去重父目录和源文件 `realpath()`，在保持前置碰撞检查与 `COPYFILE_EXCL`/`flag: 'wx'` 独占写入的前提下消除重复系统调用。

## 取舍与影响

- **性能与复杂度**：彻底消除了定时发布的主题/笔记全量复制与目录指纹，消除了工具包成员的逐级目录重枚举及 Dev 中间件对清单文件的重复读取；删除了 `notes-snapshot.mjs`、`deployment-config.mjs`、`notes-loader.ts`、`note-resource-plan.mjs`、`scheduler.mjs` 及重复测试文件并移除了 `proper-lockfile` 依赖；通过 `context.store.clear()` 全量重渲染彻底消除外部依赖缓存漂移，实测 300 篇文章仅约 12–13.5 秒即可完成全量构建。
- **行为边界**：
  - Publisher 容器不再按 `.gitignore` 复制过滤 `public/`（仅 `npm run export` 的站点包仍使用根目录 `.gitignore` 过滤 `public/`），`public/` 在容器中以只读软链直接暴露给 Astro；
  - 容器不再维护 `status.json`、`last-success.json` 与独立文件日志，排查与运行历史改由 `docker logs` 与宿主调度日志承接；
  - 对半写笔记的一致性保护不再靠三轮复制比对，而是依赖 Frontmatter 解析与编译出错即非零退出、等待下次定时任务重新构建；
  - `npm run dev` 下新建笔记、发布状态变更（如未发布笔记改为 `publish: true`）以及引用文章未改动时的外部依赖更新（如 `manifest.json` 或跨笔记目标变更）不额外实现热更新机制，通过手动重启 Dev Server 解决。

## 落地与验证

- 第四阶段及后续二次简化同步更新了 [package.json](../../package.json)、[package-lock.json](../../package-lock.json)、[Dockerfile](../../Dockerfile)、[compose.yaml](../../examples/deployment/compose.yaml)、[中文 README](../zh-CN/README.md)、[English README](../en/README.md)、[中文配置指南](../zh-CN/CONFIGURATION.md)、[English configuration guide](../en/CONFIGURATION.md)、[中文部署指南](../zh-CN/DEPLOYMENT.md) 与 [English deployment guide](../en/DEPLOYMENT.md)。
- 本地 Windows 环境通过 MVE 对比测试验证了 Astro 增量缓存命中、官方 `deferRender: true` 与全量重渲染（`context.store.clear()`）三种策略，并正式落地全量重渲染及外部依赖缓存回归测试（见 [content.test.mjs](../../tools/test/content.test.mjs)）。
- 本地 Windows 环境最终验证通过：`npm run check`、`npm run build` 与 `npm run test:release` 均全部通过；Linux/NAS 容器内的 `flock -n` 实机抢锁行为与 `docker compose build` 尚未在目标 Linux 环境实测，待上机复验。

## 依据

- 本次重构讨论与分阶段实施记录见 [S25](SOURCES.md#s25)，变更记录见 [HISTORY.md](HISTORY.md)。
- 关联前期决策：[ADR-0008](0008-isolated-scheduled-publisher.md)、[ADR-0009](0009-external-deployment-configuration.md)、[ADR-0010](0010-shared-public-resource-selection.md)、[ADR-0011](0011-publication-before-validation.md)、[ADR-0012](0012-obsidian-frontmatter-types.md)、[ADR-0016](0016-tool-package-file-manifests.md)、[ADR-0021](0021-github-actions-publishing-workflow.md)、[ADR-0022](0022-streamline-trust-boundaries-and-publisher-checks.md)。
