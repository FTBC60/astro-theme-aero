# 修改意图与提交追溯

补录日期：2026-10-27（America/Los_Angeles）。当前范围是 `static` 分支截至 `2715bb4` 的主题，以及保留在 `dev` 的动态实验。表中日期采用提交的本地日期；会话可能早于提交数日。表内验收均为历史记录，本次没有重跑运行时检查。

## 共享基础与当前静态主线

| 提交日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-10-16 | `27be81d` Phase 2 | 导入此前在 ChatGPT Work 中完成的 Hexo Aero → Astro 迁移源码。 | [S01](SOURCES.md#s01)确认接力背景；首次迁移的原始选型讨论不在已找到材料中。不能从导入提交反推最初全部取舍。 |
| 2026-10-16 | `898ee01` Phase 3a | 让背景音乐跨页持续播放；移除非必要社交图标，修复窄侧栏音量控件与滚动时播放器重叠，使播放器随侧栏滚动。 | [S01](SOURCES.md#s01) L194 用户报告重叠并确认跨页播放，L272 修复报告，L322 用户确认。 |
| 2026-10-16 | `9a66f09` Phase 3b | 增加蓝、绿、紫 Aero 配色及持久化选择，保持壁纸；调整播放器标题、音量条、侧栏滚动和底栏间距。 | Git 提交说明与配置可核；未找到完整原始讨论，未单独补造选型理由。 |
| 2026-10-17 | `0c3d067` Phase 4 | 将站点身份、图标、壁纸等变为作者配置；播放器增加歌单和三种播放模式；文章可展示更新日期而不改变原排序。 | Git 提交说明可核；讨论材料不完整。 |
| 2026-10-17 | `a51c54e` Phase 5 | 面向主题使用者整理：保留中性欢迎文章，教学示例移到 `examples/`，默认作者改为通用值，补齐配置文档。 | [S02](SOURCES.md#s02) L52 用户明确接受示例分离与通用作者信息。 |
| 2026-10-17 | `e4092f0`、`c1158b9` Phase 6 / 6.1 | 作者选择全站中英文界面，统一 UI 文案；根 README 提供语言入口，文档和示例分语言目录。正文仍由作者撰写。 | [S02](SOURCES.md#s02) L255 语言范围，L717 目录要求；界面语言不等于自动翻译或双语文章路由。 |
| 2026-10-17 至 18 | `5136366`、`b0fcc2e` | 整理发布依赖环境说明，更新默认壁纸、头像、About 图片和示例音频。 | Git 提交说明；这是发布整理与素材替换，没有单独架构选型证据。 |
| 2026-10-19 | `e49ff26` Phase 7 | 将 LaTeX 解析及 MathJax SVG 渲染放在构建阶段，减少访客脚本与切页重排。 | [ADR-0001](0001-build-time-markdown-and-math.md)、[S03](SOURCES.md#s03)。 |
| 2026-10-20 | `50dcbb1` | 规范导出检查和源码／站点双包边界。 | [ADR-0002](0002-validated-static-export.md)、[S04](SOURCES.md#s04)；也是后续静态工作区分叉基线。 |
| 2026-10-24 | 建立 `static` 工作区 | 从 `50dcbb1` 继续静态主题，保留动态实验并暂缓后续开发。建立 worktree 本身没有新增业务提交。 | [ADR-0004](0004-return-to-static-assets.md)、[S09](SOURCES.md#s09)、[S10](SOURCES.md#s10)。 |
| 2026-10-24 | `672624d` | 按用户参考的归档形式显示完整标签窗口和按年全部文章，取消归档分页；首页和标签继续分页。导出脚本兼容删除旧路由文件。 | [S06](SOURCES.md#s06) L1255 原始需求、[S11](SOURCES.md#s11) L13 静态移植授权；仅提取归档相关行为。 |
| 2026-10-25 | `f4ceab0` | 曲目改为 `public/audio/playlist.json`，浏览器加载、手动刷新与重试，保留跨页播放及有效歌曲进度。 | [ADR-0006](0006-runtime-static-playlist.md)、[S11](SOURCES.md#s11) L678 歌单目录建议、L729 用户测试。 |
| 2026-10-25 | `41b7619` | 从默认展示／`draft` 排除改为明确 `publish: true`；统一文章与列表筛选，并按段编码中文及嵌套 URL。 | [ADR-0005](0005-explicit-publication.md)、[S10](SOURCES.md#s10)、[S11](SOURCES.md#s11)。 |
| 2026-10-25 | `b3d5479` | 通过唯一 `notesDir` 读取外部笔记；按已发布文章实际引用复制附件，保留相对链接，检查越界和冲突。 | [ADR-0007](0007-notes-directory-and-attachments.md)、[S12](SOURCES.md#s12)、[S13](SOURCES.md#s13)。 |
| 2026-10-27 | `862d7b8` | 增加 NAS 定时与手动发布；根据真实试运行反馈，将主题与工具镜像分离、Wrangler 参数外置，增加锁、隔离副本、失败阻断及日志状态。 | [ADR-0008](0008-isolated-scheduled-publisher.md)、[ADR-0009](0009-external-deployment-configuration.md)、[S14](SOURCES.md#s14)、[S15](SOURCES.md#s15)。最终外置配置更新仍有 NAS 待复验项。 |
| 2026-10-27 | `5223c2f` | 歌单浮层高于底栏，按剩余空间调整展开方向和高度；区分滑动与轻点，避免惯性滚动误播放，并去掉移动端临时悬停选中。 | [S16](SOURCES.md#s16) L75 接受方案、L234/L570 分项实施；保留一次轻点播放，没有采用“两次点击才播放”。旧记录为 22 项触摸回归及浏览器事件验证，物理设备手势手感未验。 |
| 2026-10-27 | `2715bb4` | 采用整页 500ms `ease-in-out` 交叉淡化；降级时先后各 250ms 淡出淡入，系统减少动态效果时关闭动画，保持音乐续播。 | [S16](SOURCES.md#s16) L225 原站观察报告、L876 实施授权；[S17](SOURCES.md#s17) L167 完成 30 次浏览器导航检查，L176 用户确认手机效果。原站参数是当时观察，未在本次重新抓取。 |

## 2026-11-10 至 11 播放器后续进展

本节按后续讨论与实现补充，可通过 ADR-0017 的 Git 历史定位同次提交。

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-10 至 11 | 与 ADR-0017 同次提交 | 完整 Blob 播放、当前曲播放期间预取下一首、统一跳转、Aero 加载反馈、错误重试及 Media Session。随后删除手动防抖、旧 Blob 保留和重复快照字段，合并资源就绪状态及重复通知。 | [ADR-0017](0017-blob-playback-and-media-session.md)、[S18](SOURCES.md#s18)。原型 Safari 后台慢速预取通过，正式实现及精简后的 63 项必要测试、类型检查与构建通过，第 5 阶段整体验收待执行。 |

## 2026-11-13 Aero 播放列表

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-13 | `7ebb573` | 选择性迁入 Aero 歌单窗口及向下 Grid 手风琴，修复 132px 最低高度造成的视口越界与减少动画覆盖顺序。保留歌曲列表独立滚动、`hidden` 关闭收尾及 `ResizeObserver`；删除冗余 DOM 变化和 document 动画监听、固定向下 placement 字段。 | [ADR-0018](0018-aero-playlist-viewport-accordion.md)、[S19](SOURCES.md#s19)。67 项歌单测试、Astro 检查、构建及桌面/移动仿真验证通过；物理手机与最终 NAS 发布待验。 |

## 2026-11-13 About 页面目录迁移

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-13 | 与 ADR-0019 同次提交 | 将 About 正文从 `src/pages/about.md` 迁至 `src/content/pages/about.md`，以 `src/pages/about.astro` 直接导入 Markdown 并沿用 `AboutLayout`；扩展固定页面图片来源识别，同步更新中英文示例、文档及图片和发行包测试。 | [ADR-0019](0019-about-page-direct-markdown-import.md)、[S20](SOURCES.md#s20)。开发方案记录图片测试 7 项、Astro 检查 88 文件、构建 8 页、发行包测试 151 项及导出通过；发布与物理设备复核待完成。 |

## 2026-11-14 Windows 7 浏览器兼容

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-14 | `static` 提交 `e3eb586` | 为 Windows 7 Chrome 109、Firefox 115 ESR 与现代浏览器统一保留 Aero 外观；用 10 个预计算混色 Token 和 2 个 RGB 通道 Token 替换不兼容颜色语法，使用 `panel.hidden` 驱动播放器及 Sticky 父容器层级，清理跨页残留 class，并简化首个 Widget 选择器。补充颜色及歌单回归测试。 | [ADR-0020](0020-windows-7-browser-compatibility.md)、[S21](SOURCES.md#s21)。本地检查记录为颜色 2 项、歌单 69 项、发行包 155 项、Astro 检查 89 文件及 8 页构建通过；作者报告 NAS 同步、Cloudflare Worker 编译发布、Windows 7 虚拟机测试无问题并准予验收，未单列两款浏览器逐项数据。 |

## 2026-11-26 GitHub Actions 发布流程适配

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-26 | `5d7c2cb` | 保留群晖 NAS 容器作为方案一，新增 GitHub Actions 发布流程（`.github/workflows/publish.yml`）及同步作者模板（`examples/deployment/publish.yml`）作为方案二，复用 `npm run deploy` / `npm run deploy:dry-run` 并在无凭据时回退为 `npm run check` 与 `npm run build`。将根目录 `wrangler.json` 默认改为 `workers_dev: true`，更新发行校验、发布测试及中英文 `DEPLOYMENT.md` / `README.md`（另随同纳入方案文档及 `.gitignore`）。 | [ADR-0021](0021-github-actions-publishing-workflow.md)、[S22](SOURCES.md#s22)。本地无凭据 `node tools/deploy.mjs --dry-run`、`npm run test:release`（169 项）、`npm run check`（91 文件）与 `npm run build`（8 页）通过；云端 GitHub Actions 与真实 Cloudflare 部署待在仓库配置 Secrets 后验证。 |

## 2026-11-26 信任边界收敛与发布器精简

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-26 | `3931048` | 第一梯队瘦身：简化 `deployment-config.mjs` 为 JSON/非空 `name` 及高危字段拦截；删除 `public-resources.mjs` 嵌套 `.gitignore` 解析器并复用根 `.gitignore`；将 `publish-files.mjs` / `notes-snapshot.mjs` 的 3 遍全量读盘 SHA-256 降级为 `size + mtimeNs` 元数据比对；删去 `publisher.mjs` 第二次 `checkDependencies()` 与 `export.mjs` 第二次 `checkedReleaseRevision()`；移除 `note-compilation.mjs` 同进程 `randomUUID()` 令牌协议并将 `checkedResourcePlan()` 收敛至 `writePlan()` 出口。同步精简 6 个单测文件中的过度防御断言。 | [ADR-0022](0022-streamline-trust-boundaries-and-publisher-checks.md)、[S23](SOURCES.md#s23)。本地 `npm run check`（91 文件 0 错误/0 警告/0 提示）与 `npm run test:release`（168 项测试通过）；未单独触发 `build`、`export` 或 NAS / GitHub Actions 线上发布验证。 |
| 2026-11-26 | `408a43b` | 第二梯队瘦身：保留 `tool-package.mjs` 中 `checkedFile()` 在 `expandToolPackage()` 同步边界的大小写与软链检查（方案 A），删除 `openCheckedFile()`、`checkedToolArchives()` 及 `createToolArchive()` 中的同步后 `manifest.json` 复检；统一 `note-assets.mjs` 的 `serveAssets()` 与 `astro:build:done` 交付流程，去掉第 2/3 次 `realpath(parent)`、临时文件与硬链接，改为 `copyFile(..., COPYFILE_EXCL)` 与 `writeFile(..., { flag: 'wx' })`；将 `note-resource-plan.mjs` 的 `checkedResourcePlan()` 收敛为 `finalizeResourcePlan()` 单次跨文章汇总检查，保留 `note-resources.mjs` 状态锁与 `.md` 互链父目录检查；同步清理 `tool-packages.test.mjs` 中的 TOCTOU 专项用例。 | [ADR-0022](0022-streamline-trust-boundaries-and-publisher-checks.md)、[S23](SOURCES.md#s23)。本地类型检查（91 文件）和发行测试（166 项）通过。 |

| 2026-11-26 | `48f92e6` | 当主题与运行时根目录相同时，跳过同一份依赖清单的重复比较。 | 发布器依赖一致性检查精简。 |

## 2026-11-27 内嵌前端工具启用同源权限

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-27 | `4bf08dd` | 为 `![iframe: ...]` 嵌入的前端工具启用同源权限：将 `src/lib/note-compilation.mjs` 生成 `iframe` 时的 `sandbox` 由 `allow-scripts allow-downloads` 调整为 `allow-scripts allow-downloads allow-same-origin`，使内嵌工具可使用同源 Fetch、WebAssembly 与浏览器存储并具备访问父页面 DOM 的能力，同时保留现有工具包清单格式、Markdown 引用语法与独立页面打开机制。同步更新 `tools/test/content.test.mjs`、`tools/test/tool-packages.test.mjs` 的 sandbox 断言（含移除禁止 `allow-same-origin` 的断言），以及中英文 `docs/{zh-CN,en}/CONFIGURATION.md` 的能力边界与作者审查信任模型说明。 | [ADR-0023](0023-embedded-tools-same-origin-sandbox.md)、[S24](SOURCES.md#s24)。本地 `npm run test:release`（166 项通过）、`npm run check`（91 文件 0 错误/0 警告/0 提示）与 `npm run build`（8 页）通过；Ruffle 等工具的实际播放与浏览器实测兼容待后续验证。 |

## 2026-11-28 回归 Astro 原生管线与零复制发布器重构

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-11-28 | `7848636`、`7b14639`（`static` 分支） | 四阶段完整重构、二次简化及全量重渲染收敛以解决高磁盘 I/O 与编译耦合问题：1) **Publisher 极简重写与退调度化**：删除 `notes-snapshot.mjs`、`deployment-config.mjs`、`scheduler.mjs`、`Supercronic`、`CRON_SCHEDULE`/`TZ`/Compose 常驻重启配置及 `proper-lockfile`，移除全量复制、指纹比对、`astro check`、`inspectSite()` 与状态/日志文件，合并重复的 `note-publication.mjs` 为单一 [tools/lib/note-publication.mjs](../../tools/lib/note-publication.mjs)，改为“扫描 `publish: true` 原始清单 JSON → 复用 `/data/workspace/` 软链零复制构建 → `wrangler deploy --assets` 推送”；`publisher.mjs` 与 `deploy.mjs` 改用 `spawnSync`，由 DSM 任务计划与 GitHub Actions 承担定时调度，Linux 下通过 `flock -n` 互斥并发；2) **笔记编译交还 Astro 原生与全量重渲染**：删除 `notes-loader.ts`、`.cache/aero-attachments.json`、`__aeroResources` 持久化字段与 `syncPlanFromStore()`，显式声明 `tinyglobby`（`0.2.17`）依赖并在 `src/content.config.ts` 调用 `escapePath()` 转义路径；基于 100 / 300 篇文章实测与 `deferRender: true` 对比，保持 `deferRender: false` 并在每次完整加载前调用 `context.store.clear()` 强制重渲染，通过当前构建周期内存 `collected` 映射表与 `applyCollectedResources()` 完成交付，同时保留重复 ID、错误传播、封面、Dev 直访与发布隔离；3) **工具包与资源交付缓存去重**：删除 `note-resource-plan.mjs` 并合并至 `note-assets.mjs`，为 `tool-package.mjs` 与 `note-resources.mjs` 引入单次构建缓存并并发构建 ZIP，精简 `src/integrations/note-assets.mjs` 构建期双重校验；4) **回归测试与文档同步**：补充外部依赖缓存失效回归测试，同步更新中英文 `README.md`、`CONFIGURATION.md`、`DEPLOYMENT.md`、CI 工作流、`Dockerfile`、`compose.yaml`、`package.json` 及全部测试套件。 | [ADR-0024](0024-native-astro-pipeline-and-minimal-publisher.md)、[S25](SOURCES.md#s25)。本机 Windows 下已完成 `npm run check`、`npm run build` 与 `npm run test:release` 验证；Linux 容器 `flock -n` 并发实测与 `docker compose build` 待在目标容器环境复验。 |

## 2026-12-12 至 13 IE6–IE11 与纯文字终端浏览器渐进增强兼容

| 日期 | 提交 | 修改意图与落地内容 | 依据及限制 |
| --- | --- | --- | --- |
| 2026-12-12 | `e6b87e2`（`static` 分支） | 在保留 Chrome 109、Firefox 115 ESR 及现代浏览器桌面/移动端（`<= 768px`）原有 Aero 视觉与 `_markdown.scss` 排版的前提下，新增跨代降级适配：1) 在 `src/i18n/ui.ts` 新增 `skipToContent`，于 `src/layouts/BaseLayout.astro` 顶部加入 `.sr-only.skip-link` 并在 `.main-layout` 内将 `<main id="main-content" tabindex="-1">` 置于 `<Sidebar />` 之前，同时在 `src/styles/_compatibility.scss` 补充 `.skip-link:focus` / `:focus-visible` 与 `#main-content:focus` 样式；2) 新增 `src/styles/_legacy.scss` 并在 `src/styles/style.scss` 置于 `markdown` 之后、`responsive` 之前：默认降级层提供 HTML5 语义标签块级化、单栏流式布局、居中页头与导航、隐藏头像及 Sticky 小组件、归零 `.header > nav` 与 `.container > footer` 圆角、补充 `.tag-list a` 外边距间距；`@supports (--a: 0)` 内完整还原桌面端 Aero 布局与圆角并通过 `grid-column`/`grid-row` 固定左栏侧边、右栏正文；3) 在 `BaseLayout.astro` 的 `<head>` 保留 IE8 及以下内联 HTML5 Shiv 与屏蔽 IE6–IE9 解析内联 `themeInit` 脚本的条件注释。 | [ADR-0025](0025-legacy-ie-and-text-browser-compatibility.md)、[S26](SOURCES.md#s26)。提交前本机 `npm run check`（85 文件 0 错误）、`npm run build`（8 页）及 `dist/` HTML/CSS 产物核对通过；IE11 圆角与标签间距微调依据作者实机测试反馈合入。 |
| 2026-12-13 | `a527c1a`（`static` 分支） | 补充终端文本浏览器（`w3m` / `lynx` / `links`）与 IE11 静态 HTML 净化及现代端按需挂载：1) 在 `BaseLayout.astro` 的 `#main-content` 开头插入 `<a name="main-content"></a>` 并删除静态 `#mobile-menu-btn`；2) 将 `Header.astro` 导航 `<img class="icon">` 替换为 CSS `background-image` `<span class="icon">` 并在 `_header.scss` 补全尺寸与背景样式；3) 禁止 `<template>`，改为以 `window.CSS?.supports?.('--a', '0')` 门控 `sidebar.ts`（幂等挂载 `#mobile-menu-btn` 与 `[data-avatar-mount]`，并在 `astro:before-swap` 提前挂载 `event.newDocument`）、`music.ts`（缺少 `[data-audio]` 时由 `buildPlayerDom()` 注入播放器 DOM 并保持 `transition:persist` 跨页续播）与 `theme.ts`（幂等 `mountSwitcher()` 注入调色盘与预设/自定义色块，并在 `astro:before-swap` / `astro:page-load` 同步）；4) 在 `Sidebar.astro`、`ArchiveTags.astro` 与 `Pagination.astro` 相邻 `<a>` 之间补充 `{' '}`，并为分页上下页链接补充 `sr-only` 文本；5) 在 `_profile.scss`（`min-height: 90px`）与 `_music.scss`（`min-height: 158px`）补充首屏占位高度防止 CLS，同时保持 IE11 在 `_legacy.scss` 下隐藏且不占空间。 | [ADR-0025](0025-legacy-ie-and-text-browser-compatibility.md)、[S26](SOURCES.md#s26)。最终修改后本机 `npm run check`（87 文件 0 错误）、`npm run build`（8 页）、`npm run test:release`（146 / 146 项通过）与 `dist/` HTML/CSS 产物核对通过；作者反馈已部署至 Cloudflare Workers 并提供文章页 `w3m -dump -cols 80` 与 `lynx -dump -display_charset=utf-8 -width=80` 实机输出，确认正文顺序、导航无圆点/孤立按钮、挂件零泄漏及标签空格分隔正常；分页展示、`w3m` 交互跳转、`links` 及新一轮 IE / 现代浏览器实机复验待补。 |

## 动态实验的历史演进

下列提交保留在 `dev` 历史，不是当前静态代码的组成部分。整体取舍、性能局限及暂缓原因见 [ADR-0003](0003-dynamic-publishing-experiment.md) 和 [ADR-0004](0004-return-to-static-assets.md)。

| 提交日期 | 提交 | 修改意图与内容 |
| --- | --- | --- |
| 2026-10-20 | `dd15631` | 首个方案 D 原型：Publisher 预编译正文、私有 R2、HTMLRewriter 与 Astro SSR 两条组装路线；歌单从 TS 分离，静态发布开关迁到 `publish`。 |
| 2026-10-21 | `0cd4cac` | 固定清单及正文版本、文章 ID 与 URL 规范化、仅一次路径解码、404／503 边界，减少路线间语义分歧。 |
| 2026-10-22 | `0576f70` | 补齐访客页面、固定页、完整 HTML 元数据、动态歌单和 iframe；修复导航按下状态及 R2 原生 Range 读取，完善归档展示。 |
| 2026-10-22 | `c9f509e` | 加强发布队列、重试、监听恢复及清理日志；明确先提交清单再清理，失败时保留当前有效对象；记录 Cloudflare 原型验证。 |
| 2026-10-24 | `2d88b34` | 整合可配置静态／Astro SSR 模式，共享 `src/pages` 与主题布局，通过 injectRoute 选择内容路由，去掉独立 SSR srcDir；保存性能对照、失败门槛和诊断证据。 |

依据：[S05](SOURCES.md#s05)、[S06](SOURCES.md#s06)、[S07](SOURCES.md#s07)、[S08](SOURCES.md#s08)。动态归档改动后来以 `672624d` 单独移植到静态分支；动态歌单与 Range 服务端实现未整套迁入静态分支。

## 恢复边界

会话能恢复上述意图和修改链，但不能补出不存在的原始会议记录。早期迁移在 ChatGPT Work 中开始，首次导入前的完整讨论、部分配色及配置讨论尚未找到。NAS 和 Cloudflare 的历史成功记录只证明相应日期、版本及步骤，不能自动覆盖之后的更新。凭据、私密地址、完整终端日志和原始会话不随本目录入库；来源定位见 [SOURCES.md](SOURCES.md)。
