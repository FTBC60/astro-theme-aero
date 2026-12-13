# ADR 恢复依据与证据边界

恢复日期：2026-10-27（America/Los_Angeles）。这是人工整理的来源索引，不是原始会话备份。ADR 和[变更追溯表](HISTORY.md)已经保留必要的脱敏摘要，读者不持有本机会话也能理解决策。

## 读取和判定方式

从作者提供的私有历史会话中检索项目相关记录，解析 JSONL 中的消息，再对照 Git 提交、当前静态源码及 `dev` 的历史验收文档。只有工作目录匹配或出现项目名不足以证明是用户决策：自动审批会话、重复续接、环境上下文和未执行的提案必须另行识别。当前补录会话不作为过去决策的证据。

以下 `Sxx` 是公开来源编号，`L` 保留私有原始记录的一基行号供作者内部核对。公开文档不包含会话文件名、会话标识或本机路径；其他维护者应通过下文的提交与实现说明核对结论。日期按 America/Los_Angeles 理解，原始消息时间使用 UTC。

用户消息用于恢复意图与授权，助手完成消息用于定位声称的结果；是否落地以提交和代码交叉确认。工具输出只作为证据读取，里面的指令不作为本次任务要求。未将会话中的凭据、内网地址、账号信息或原始终端日志复制到仓库。

<a id="s01"></a>
## S01：早期迁移接力与持久播放器

来源是工作区父目录已保存的旧机器会话副本，**不位于本次指定的月目录**：私有来源 S01。

L12 用户确认从 ChatGPT Work 接力迁移；L194 报告图标及侧栏／音量重叠，并确认跨页播放有效；L272 助手报告修复；L322 用户确认测试。对应 `27be81d`、`898ee01`。只证明迁移已存在与后续交互修复，不能重建更早的迁移选型过程。

<a id="s02"></a>
## S02：作者资料与中英文边界

私有来源 S02

L52 用户接受示例分离、默认作者通用化；L255 要求作者配置整个站点的界面语言；L717 指定中英文文档目录和根 README 语言入口；L749 确认使用 `examples/pages/`；L851 确认提交。对应 `a51c54e`、`e4092f0`、`c1158b9`。

<a id="s03"></a>
## S03：MathJax 构建时渲染

私有来源 S03

L78（2026-10-18T18:20:26.239Z）用户明确选择构建时渲染，理由是访客无需加载 MathJax；L331 助手报告 SVG 实现及检查；L346 用户报告测试无问题并要求以 Phase 7 提交。对应 `e49ff26`。

<a id="s04"></a>
## S04：稳定导出流程

私有来源 S04

L15 用户要求规范导出；L212 报告源码包、站点包、忽略规则及实际打包检查。实现后来随 `50dcbb1` 纳入 Git。该会话的完成报告本身不证明每一个打包细节都由用户逐项选定；范围以脚本和提交核对。

<a id="s05"></a>
## S05：方案 D 与发布契约

私有来源 S05

L148 要求在独立 dev 实验；L234 给出方案 D、私有 R2、发布筛选、双路线和性能门槛。该计划末尾还含“当前轮次仅规划”的文字，因此不能仅凭这一段认定全部后续工作已完成。L1785 补充清单提交后撤稿、对象清理及指定设备单写入者；L1898 明确开始第一阶段修改；L2497 开始第二阶段。对应 `dd15631`、`0cd4cac` 及后续动态提交。

<a id="s06"></a>
## S06：访客功能与归档调整

私有来源 S06

L11 要求补齐两路线页面、播放列表、元数据及交互；L1028 报告音频进度拖动问题；L1255 要求归档不分页、顶部显示标签；L1493 汇总已完成范围；L1555 开始发布链第三阶段。对应 `0576f70`；静态归档另见 `672624d`。

<a id="s07"></a>
## S07：Cloudflare 实测、SSR 选型与双模式整合

私有来源 S07

L866/L1449 要求正式性能对比和路线选择；L1551（2026-10-22T23:14:32.852Z）明确开展 Astro SSR＋私有 R2 整合；L2664/L2696 确认 dev 提交。数值和验收范围与历史提交 `2d88b34` 的 `docs/zh-CN/PERFORMANCE.md`、`INTEGRATION-VALIDATION.md`、`docs/validation/` 交叉核对。这里只引用历史证据，没有重新获取云端遥测。

<a id="s08"></a>
## S08：整合版 CPU 诊断

私有来源 S08

L11 用户要求找出 CPU 不达标原因；L554 报告 1,462 次有效云端对照请求和定位限制；L570 用户选择先保留实验部署试用。对应 `2d88b34` 中的 `CPU-DIAGNOSIS.md`。记录不能支持“已定位某单个组件”或“性能已通过”的结论。

<a id="s09"></a>
## S09：重新确认日记阅读器需求

私有来源 S09

L34 解释动态实验最初源于构建次数和全站构建顾虑；L63/L85 将目标收敛为日记阅读器和背景音乐；L75 将访问控制交给部署侧；L109/L119 明确希望 Workers Static Assets、简单流程，不依赖 R2、D1 或服务器实例；L138 讨论从 `50dcbb1` 恢复静态工作区并暂缓 SSR。这里的费用和额度表述是当时的顾虑，不作为当前 Cloudflare 价格政策来源。

<a id="s10"></a>
## S10：恢复静态工作区与选择性取舍

私有来源 S10

L13（2026-10-24T07:14:18.704Z）指示从 `50dcbb1` 恢复到独立静态目录；L36 报告建立 static worktree。L101 说明独立歌单动机并建议 `publish: true`；L113 进一步讨论静态 fetch；L130/L135 汇总歌单、归档与正文范围，明确动态实验留在 dev 暂缓。

<a id="s11"></a>
## S11：静态归档、歌单和发布筛选实施

私有来源 S11

L13 开始静态归档调整；L271 开始歌单调整；L678 建议将歌单放进 `public/audio/`；L729 用户确认测试并要求提交；L760 开始 Markdown 发布筛选；L919 确认提交。对应 `672624d`、`f4ceab0`、`41b7619`。

<a id="s12"></a>
## S12：外部 Vault 与 NAS 定时构建需求

私有来源 S12

L22 描述手机编辑、NAS 同步、同目录附件与每日构建；L59 要求可配置笔记目录和发布脚本；L92 确定容器内 cron 配置及 Compose 凭据。实际设备和私密目录不复制到本目录。对应后续 `b3d5479`、`862d7b8`。

<a id="s13"></a>
## S13：取消目录覆盖项与实现目录／附件／发布器

私有来源 S13

L8 明确取消 `CONTENT_DIR`，用只读挂载匹配 `notesDir`；L27 总结修订计划；L35 授权实施目录与附件；L359 报告 `b3d5479` 提交；L366 开始编译发布与容器；L602 报告初版实现及尚未 NAS 实测的边界。计划中的内置主题镜像随后被 S15 修订，不能照搬其旧 `/app` 路径或 `WORKER_NAME`。

<a id="s14"></a>
## S14：NAS 初次构建与部署反馈

私有来源 S14

L198 提供 Linux 内容路径失败记录；L333 提供修复后的 dry run 成功输出；L381 用户报告成功发布。用于确认真实试运行驱动了 Linux 兼容修复；这些发生在最终工具／主题分离与外置 Wrangler 配置更新之前，不能覆盖最终版本验收。

<a id="s15"></a>
## S15：主题与工具分离、外置部署参数

私有来源 S15

L76 质疑修改主题配置为何仍需重建镜像；L88（2026-10-26T10:13:59.378Z）明确容器只做编译工具，主题运行时读取；L262 报告先前一次定时发布成功；L269（2026-10-27T08:22:45.491Z）要求 Wrangler 参数外置；L381 报告更新与本地验证；L423 报告 `862d7b8`，并明确最新外置配置更新仍待 NAS 重建验证。历史日志不进入仓库。

<a id="s16"></a>
## S16：歌单浮层、触摸与页面动画

私有来源 S16

L15 报告遮挡、滑动误播放与过渡生硬；L75 接受自适应浮层及轻点／滑动区分方案；L225 助手报告当时观察到的原站 500ms 整页动画；L234/L570/L876 分项实施；L788 要求移除移动临时选中框；L869 报告 `5223c2f` 提交。触摸事件回放不等于物理设备手势实测。

<a id="s17"></a>
## S17：减少动态效果与动画最终确认

私有来源 S17

L14 用户确认已启用减少动态效果模拟；L167 报告累计 30 次浏览器导航验证；L176 用户确认手机测试并要求提交；L227 报告 `2715bb4` 提交。此手机确认针对动画，不能补齐 S16 中触摸防误播的物理设备待验项。

<a id="s18"></a>
## S18：Blob 播放、Safari 预取与即时选曲

2026-11-10 至 11 的本轮用户讨论、原型导出记录及工作区实现。用户先确认完整 Blob 下载与 Media Session 方案，随后通过 iPhone Safari 实测补充了大 WAV 后台长等待失败、持续播放期间 40 秒预取成功及自动衔接的结果。原始 URL 与 Blob 的多轮对照记录用于确认下载时机，最终采用当前歌曲加一首候选。

正式整合与系统媒体控制完成后，用户依据实际边缘部署的秒级加载反馈，确认删除手动防抖、旧 Blob 保留及相关重复状态。之后核对并合并 `loaded.ready` 与 `trackStatus` 就绪状态。对应 [ADR-0017](0017-blob-playback-and-media-session.md)，公开摘要及阶段检查记录见[开发方案与实施记录](../architecture/music-player-development-plan.md)，实现以同次提交的播放会话及 DOM 接入为准。

原型与详细验证记录由作者归档至本地忽略目录 `tools/test/prototypes/music-player/`。63 项必要测试、86 文件类型检查和生产构建通过来自 2026-11-11 本地检查。原型的设备测试、用户反馈的 NAS 发布及最终精简版的第 5 阶段整体验收分别记录，最终实现与本 ADR 同次提交。

<a id="s19"></a>
## S19：Aero 播放列表审查、v2.2 取舍与合并

2026-11-13 的用户与 Codex 多轮讨论，包含对 Gemini 交付的 Aero 歌单窗口、真实视口越界和减少动画问题的审查，以及对自动滚动、紧凑模式、窗口滚动、`visibility` 替代 `hidden`、状态一致性与观察器精简的反复取舍。用户明确选择歌曲列表独立滚动、固定标题栏与操作区、低维护成本及必要的高度修复。

最终方案见 [v2.2 开发方案](../architecture/playlist-aero-final-development-plan.md)，实现和本地验收对应 `7ebb573`，架构结论见 [ADR-0018](0018-aero-playlist-viewport-accordion.md)。原始 Gemini 版曾由用户报告成功在 NAS 编译发布；新修复版的本地模拟验证与待进行的物理设备、NAS 验收分别以开发方案为准。

<a id="s20"></a>
## S20：About 页面迁移的方案 B 决策与本地实施

2026-11-13 的用户与 Codex 讨论从对照其他博客仓库的目录结构开始。用户指出 `src/pages/about.md` 同时承担作者内容和页面路由职责，提出将 About 正文与路由分离，并要求先形成开发方案。随后用户明确倾向于直接导入 Markdown 的方案 B，提供对 Content Collection 方案复杂度、`src/content/` 下直接导入可行性，以及图片来源识别的评审意见，要求据此继续收敛方案。

用户要求将完整方案记录在 `docs/architecture/`，随后确认补充 ADR，并指出先前播放列表修改已占用 0018，About 决策应编号为 0019。设计取舍与实施清单见 [About 迁移开发方案](../architecture/about-page-migration-development-plan.md)，架构结论见 [ADR-0019](0019-about-page-direct-markdown-import.md)。本地工作区可核对 `src/content/pages/about.md`、`src/pages/about.astro`、图片插件、回归测试和中英文示例及文档的改动。

本地验收数据沿用开发方案中的实施记录，涵盖 7 项图片测试、88 文件 Astro 检查、8 个构建页面、151 项发行包测试及导出成功。本次迁移与 ADR-0019 同次提交至 `static` 分支，尚未见正式发布或物理设备验证记录。

<a id="s21"></a>
## S21：Windows 7 浏览器兼容改造决策、实施与验收

2026-11-14 前后，作者与 Codex 多轮讨论 Aero 在 Windows 7 Chrome 109 和 Firefox 115 ESR 的兼容目标，并参考外部评审收敛为最小修改方案。最终确认在 `deriveThemeColors()` 内预计算 10 个混合色及 2 个 RGB 通道 Token，替换生效的旧浏览器不支持的 CSS 颜色语法；用 `panel.hidden` 同步歌单和 Sticky 父容器层级，以单一父容器引用处理 Astro 跨页迁移；将首个 Widget 选择器简化为 `:first-child`。作者随后明确授权实施。

正式方案与实施检查记录见 [Windows 7 兼容改造方案](../architecture/aero-windows-7-compatibility-plan.md)，决策见 [ADR-0020](0020-windows-7-browser-compatibility.md)。七个源码文件及相关测试已在 `static` 分支提交为 `e3eb586`；方案记录了颜色测试 2 项、歌单测试 69 项、发行包测试 155 项、89 文件 Astro 检查、8 页构建及 CSS 扫描结果。作者随后确认已同步 NAS、在 Cloudflare Worker 编译发布，并在 Windows 7 虚拟机中测试未发现问题，准予验收。反馈没有逐项列明 Chrome 109 与 Firefox 115 ESR 的测试数据。

<a id="s22"></a>
## S22：GitHub Actions 发布流程适配、双端一致性与模板化决策

2026-11-23 至 2026-11-26 的本轮用户讨论与实施记录。最初针对将 NAS Publisher 简化为 GitHub Actions 进行方案分析并整理设计取舍至[方案文档](../architecture/publisher-to-github-actions.md)。作者随后逐项明确需求：将主题定位为 GitHub Template、笔记直接提交到 `src/content/posts/`、保留 NAS 发布容器为方案一并将 GitHub Actions 作为新增方案二、维持外链 CORS 音频支持、保留 `compose.yaml` 并更新中英文部署文档、以及将默认 `wrangler.json` 改为开启 `workers_dev` 且暂不添加 `routes`。

可行性评估后，作者确认采用路径 A（在 `publish.yml` 中直接复用 `npm run deploy` / `npm run deploy:dry-run`），未配置 Cloudflare Secrets 时（如公开模板仓库）回退为仅执行 `npm run check` 与 `npm run build`；同时在 `examples/deployment/` 放置同步的 `publish.yml` 并在测试中增加一致性校验。相关变更提交至 `static` 分支 `5d7c2cb`。

决策结论见 [ADR-0021](0021-github-actions-publishing-workflow.md)。本地在无凭据条件下的 `node tools/deploy.mjs --dry-run`、`npm run test:release`（169 项）、`npm run check`（91 文件）与 `npm run build`（8 页）结果均有本轮命令输出可查；GitHub Actions 云端实际执行及真实 Cloudflare 上传未在本机执行。

<a id="s23"></a>
## S23：过度防御性设计审计与第一梯队代码瘦身

2026-11-26 的本轮代码审计与重构记录。作者要求对照 `AGENTS.md` 中的 Fail-Fast 与 Strict Trust Boundaries 原则检查仓库中是否存在针对极低概率场景的过度防御性设计，并整理热点文件与函数清单。审计覆盖 `tools/`、`src/lib/`、`src/integrations/` 与 `src/scripts/`：确认前端脚本的防错多针对真实浏览器差异与交互竞态，过度防御主要集中在发布器工具链（`wrangler.json` 全量白名单、`public/` 嵌套 `.gitignore` 解析器、笔记快照 3 遍全量读盘 SHA-256、重复依赖与 Git 版本检查）以及笔记/工具包管线（同进程 UUID 令牌协议、多层嵌套 `checkedResourcePlan()` 与文件打开 TOCTOU 防护）。

经作者明确指令，第一轮执行第一梯队瘦身与同进程 UUID 令牌清理，并对 6 个相关测试文件中测试上述过度防御行为的用例同步收敛为正常边界测试，对应提交 `3931048`（`npm run check` 91 文件 0 错误、`npm run test:release` 168 / 168 项通过）。随后作者确认继续执行第二梯队精简：采用方案 A 保留 `checkedFile()` 在 `expandToolPackage()` 同步边界的大小写与软链检查，删除 `openCheckedFile()`、`checkedToolArchives()` 与 `createToolArchive()` 中的清单复检；统一 `note-assets.mjs` 的 `serveAssets()` 与 `astro:build:done` 交付流程，改用原生 `copyFile(..., COPYFILE_EXCL)` 与 `writeFile(..., { flag: 'wx' })`；将 `note-resource-plan.mjs` 收敛为 `finalizeResourcePlan()` 单次跨文章汇总检查；保留 `note-resources.mjs` 的状态锁与 `.md` 互链父目录 `lstat()` 检查，并同步清理 `tool-packages.test.mjs` 中的 TOCTOU 专项用例。决策结论见 [ADR-0022](0022-streamline-trust-boundaries-and-publisher-checks.md)。

<a id="s24"></a>
## S24：内嵌前端工具启用 allow-same-origin 权限

2026-11-27 的本轮用户指示与工作区修改记录。用户明确指示执行既定修改方案，为 `iframe` 嵌入的前端工具增加 `allow-same-origin` 权限，范围涵盖三部分：修改 `src/lib/note-compilation.mjs` 第 156 行统一生成 `iframe` 的 `sandbox` 属性为 `"allow-scripts allow-downloads allow-same-origin"`；同步更新现有测试的 sandbox 权限断言（包括移除明确禁止 `allow-same-origin` 的断言）；更新中英文配置说明以匹配“由博客作者负责审查和发布工具”的信任模型。同时明确该修改旨在消除不透明来源引起的同源资源加载障碍（例如 Ruffle），而具体工具的实际播放兼容性仍需后续测试。

当前 `static` 工作区可核对 `src/lib/note-compilation.mjs`、`tools/test/content.test.mjs`、`tools/test/tool-packages.test.mjs`、`docs/zh-CN/CONFIGURATION.md` 与 `docs/en/CONFIGURATION.md` 的改动，以及本轮补录的 [ADR-0023](0023-embedded-tools-same-origin-sandbox.md)（并已在 [ADR-0014](0014-static-embedded-tools.md)、[ADR-0016](0016-tool-package-file-manifests.md) 添加修订链接）。本轮自动化验证记录为 `npm run test:release`（166 / 166 项通过）、`npm run check`（91 文件 0 错误/0 警告/0 提示）与 `npm run build`（8 页构建完成）；历史阶段性脚本（`tools/test/embedded-tools/`）与验收文档（`tools/test/validation-docs/`）保持原貌未改写，Ruffle 实际播放兼容性尚未实测。

<a id="s25"></a>
## S25：Astro 原生内容管线与零复制发布器重构

2026-11-28 的设计与实施记录对应 [ADR-0024](0024-native-astro-pipeline-and-minimal-publisher.md)。源码提交 7848636（原生 Astro 内容管线及零复制发布器）与 7b14639（笔记资源辅助函数及发布配置导入精简）记录最终改动，涵盖 DSM 任务计划替代容器内部调度、Linux flock、复用软链工作区、Content Store 全量重渲染，以及工具包与资源缓存去重。

开发记录显示 Windows 下测试、类型检查与构建已通过。Linux 容器并发锁、Docker 构建与实际 NAS 发布仍需在相应环境验证。以公开仓库本次版本检查与自动化测试结果为后续验收依据。

<a id="s26"></a>
## S26：IE6–IE11 与纯文字终端浏览器渐进增强兼容

2026-12-12 至 2026-12-13 的本轮用户需求、实施及 IE11 实机反馈微调记录。

- **第一阶段（2026-12-12，提交 `e6b87e2`）**：用户明确提出在保持 Chrome 109、Firefox 115 ESR 及现代浏览器桌面端与移动端（`<= 768px`）Aero 视觉完全一致，且不新增 `/classic/` 路由、不引入 IE11 JS polyfill、不修改 UTF-8 编码与 `_markdown.scss` 排版的前提下，采用“同一套 HTML + 基础单栏 CSS + `@supports (--a: 0)` 现代布局还原 + Skip Link + 调换 `<main>`/`<Sidebar />` DOM 顺序”方案完成降级兼容。随后作者依据 IE11 实机测试反馈补充两项细节修正（`.header > nav` 与 `.container > footer` 降级清除 `border-radius: 0` 并在 `@supports (--a: 0)` 还原；降级层补充 `.tag-list a` 外边距并在 `@supports (--a: 0)` 归零），并补充 IE6–IE9 条件注释与语义标签块级化（`<Fragment set:html={...} />` 注入 HTML5 Shiv 并以 `<!--[if !IE]><!-->` 包裹 `themeInit`）。
- **第二阶段（2026-12-13，提交 `a527c1a`）**：用户明确提出针对 `w3m` / `lynx` / `links` 与 IE11 的进一步兼容性优化清单，硬性要求禁止使用 `<template>` 标签（三者均会忽略标签并直接渲染内部节点）、所有纯 JS / 视觉交互挂件的动态挂载均通过 `window.CSS?.supports?.('--a', '0')` 叠加模块脚本门控、现代浏览器零视觉回退且保持 Astro View Transitions 与跨页音乐续播完整、复用现有 `src/styles/` 与 `src/i18n/ui.ts`。工作区据此完成：`BaseLayout.astro` 插入 `<a name="main-content"></a>` 并删除静态 `#mobile-menu-btn`；`Header.astro` 改用 `<span class="icon">` 配合 `_header.scss` 的 CSS 背景图标；`Sidebar.astro` / `sidebar.ts` 改为 `[data-avatar-mount]` 与 `#mobile-menu-btn` 按需挂载（并在 `astro:before-swap` 提前挂载 `event.newDocument`）；`MusicWidget.astro` / `music.ts` 与 `ThemeSwitcher.astro` / `theme.ts` 改为仅保留空壳容器并在门控后注入内部 DOM；`Sidebar.astro`、`ArchiveTags.astro` 与 `Pagination.astro` 显式补充链接空格及 `sr-only` 上下页文案；`_profile.scss`（`min-height: 90px`）与 `_music.scss`（`min-height: 158px`）补充首屏占位以防止 CLS。

两阶段均已同步记录于 [ADR-0025](0025-legacy-ie-and-text-browser-compatibility.md)。第二阶段完成后本机 Windows 环境已通过 `npm run check`（87 文件 0 错误 / 0 警告 / 0 提示）、`npm run build`（8 页）、`npm run test:release`（146 / 146 项通过）以及 `dist/` HTML 与 CSS 产物核对；随后作者将更新部署至线上 Cloudflare Workers 站点并提供了文章页 `w3m -dump -cols 80` 与 `lynx -dump -display_charset=utf-8 -width=80` 实机输出，确认正文前置顺序、标签空格分隔以及导航圆点 `●`、孤立 `(BUTTON)` 和挂件碎片消除均符合预期。示例站点仅 2 篇文章而未在构建产物中触发多页分页条；`w3m` 交互态 `#main-content` 锚点跳转、`links` 实测、分页与归档页 `-dump` 以及第二阶段后的跨浏览器（IE6–IE11 / Chrome 109 / Firefox 115 ESR）与 View Transitions 实机表现仍待补充验证。

## 尚未恢复的材料

- ChatGPT Work 中首次迁移的完整讨论，以及部分早期阶段原始选型过程；本机旧副本从接力开始，Git 最早也是源码导入。
- 对只有提交说明、没有直接讨论的早期改动，只记录可核对的实现，不补造被否决方案或用户原话。
- 旧 NAS／云端测试各有日期和版本限制；本次没有重新核验当前线上状态，也没有访问凭据文件。

后续找到新材料时补充本索引，并在相关 ADR 标明新增依据；不改写原始会话。私密会话与本次整理中间文件保留在仓库外或已忽略目录，不能随源码包公开。
