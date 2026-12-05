# 开发测试与维护指南

本目录仅随 Git 源码仓库保留，不进入面向博客作者的 `*-theme.tar.gz` 或 Publisher 容器镜像。所有命令均在仓库根目录使用 **Node.js 22（`>=22.22.0`）** 执行，前置需先运行 `npm ci`。

- 面向博客作者的使用文档见 [简体中文文档](../../docs/zh-CN/README.md) 与 [English documentation](../../docs/en/README.md)。

## 自动测试

| 命令 | 覆盖范围 |
| --- | --- |
| `npm run test:content` | 笔记编译、附件解析、发布筛选、Frontmatter、混合 Vault 发布与撤稿 |
| `npm run test:playlist` | 音乐播放会话、歌单浮层高度/定位、触屏手势与生命周期 |
| `npm run test:resources` | `public/` 过滤规则、源码/站点包导出、隔离发布与作者链接校验 |
| `npm run test:publisher` | 发布流水线（`dry-run` / `build-only`）、只读软链、Compose 与 Actions 工作流同步 |
| `npm run test:page-images` | 固定 Markdown 页面（如 `about.md`）的图片路径与 `base` 前缀解析 |
| `node --test tools/test/tool-packages.test.mjs` | 工具包 `manifest.json` 校验、路径冲突、ZIP 归档与 dev 预览路由 |
| `node --test tools/test/theme-colors.test.mjs` | Windows 7 兼容色值混合与首屏内联主题色计算 |
| `npm run test:release` | 串行执行 `tools/test/*.test.mjs` 全部自动测试（发布前必跑） |

发布前的完整验证顺序：

```sh
npm run test:release
npm run check
npm run build
```

> [!NOTE]
> - Publisher 测试中的 Wrangler 上传由替身函数接管，真实集成用例使用 `build-only`，不会触发真实云端部署。
> - `fixtures/playlist-dom.mjs` 为受控 DOM 替身，不能替代真实浏览器布局或物理触屏设备测试。

## 浏览器与专项验收

### 基础导航与页面交互

先执行 `npm run build` 和 `npm run preview`，在隔离的浏览器会话中打开首页检查快照并执行 `navigation.browser.js`（校验文章与关于页图片、前进后退、音频实例复用、移动侧栏与键盘焦点）：

```sh
npx --yes --package @playwright/cli playwright-cli -s=aero-check open http://localhost:4321/
npx --yes --package @playwright/cli playwright-cli -s=aero-check snapshot
npx --yes --package @playwright/cli playwright-cli -s=aero-check run-code --filename tools/test/navigation.browser.js
npx --yes --package @playwright/cli playwright-cli -s=aero-check close
```

### 完整 Vault 合成样本

[vault/README.md](vault/README.md) 提供了包含多种发布状态、子目录、共享附件、PDF 与隐藏文件的合成 Vault。详见[完整 Vault 验收指南](validation-docs/vault-validation.md)，对应自动化测试位于 [publication.test.mjs](publication.test.mjs)。

### 嵌入式工具与下载包验证

- 阶段 A–D 验证脚本与复现说明见 [embedded-tools/README.md](embedded-tools/README.md)。
- 浏览器下载文件校验可通过 `python tools/test/embedded-tools/verify-downloads.py`（在 `package-integration.mjs` 与 `package-browser.ps1` 之后运行）及 `tools/test/embedded-tools/extracted-browser.js` 完成。

### 音乐播放器原型

本地音乐 Blob 与 Safari 后台播放原型位于 `tools/test/prototypes/music-player/`，可通过 `npm run prototype:music -- --host 0.0.0.0` 启动，操作与设备对照结果见该目录下的 `README.md` 与 `VALIDATION.md`。

## 交付范围与版本发布

### 交付边界

- **Git 仓库**：包含主题源码、作者文档/示例、`tools/test/` 与 `docs/adr/`、`docs/architecture/`。
- **作者源码包（`*-theme.tar.gz`）**：仅包含主题源码、默认资源、作者文档/示例、`.agents/skills/`、生产构建工具与工程配置；打包副本的 `package.json` 会自动移除 `test:*` 与 `prototype:*` 脚本。
- **Publisher 镜像**：仅包含依赖清单与 `tools/`，主题和笔记在运行时以只读方式挂载。

### 正式版本发布流程

1. 同步更新 `package.json` 与 `package-lock.json` 的版本号（不修改依赖版本），提交并合入 `main`。
2. 创建与版本号完全一致的 Git 标签（如 `v1.6.1`）并推送。
3. `.github/workflows/release.yml` 会自动运行测试、`npm run export:release` 与包范围/SHA-256 校验，并将 `*-theme.tar.gz` 与 `SHA256SUMS.txt` 发布到 GitHub Releases（若任务失败且尚未生成 Release，可在 Actions 页面手动输入已有标签重跑）。

本地运行 `npm run export` 会生成带短哈希的临时主题包与静态站点包到 `release/`；`npm run export:release` 则要求干净工作区且当前 `HEAD` 精确对应版本标签。

## 架构文档与历史记录索引

- **架构决策**：[ADR 索引](../../docs/adr/README.md) · [交付范围（ADR-0013）](../../docs/adr/0013-delivery-scopes-and-test-isolation.md) · [变更历史](../../docs/adr/HISTORY.md) · [证据边界](../../docs/adr/SOURCES.md)
- **模块说明**：[笔记编译](../../docs/architecture/note-compilation.md) · [笔记快照](../../docs/architecture/notes-snapshot.md) · [资源选择](../../docs/architecture/resource-selection.md) · [播放会话](../../docs/architecture/playback-session.md) · [歌单浮层](../../docs/architecture/playlist-panel.md)
- **历史验收记录**：[交付迁移](validation-docs/delivery-separation-2026-11-01.md) · [导航验收](validation-docs/navigation-2026-11-01.md) · [工具阶段 A](validation-docs/embedded-tools-phase-a-2026-11-03.md) / [阶段 B](validation-docs/embedded-tools-phase-b-2026-11-03.md) / [阶段 C](validation-docs/embedded-tools-phase-c-2026-11-03.md) / [阶段 D](validation-docs/embedded-tools-phase-d-2026-11-03.md) · [工具包阶段 B](validation-docs/tool-packages-phase-b-2026-11-04.md) · [工具下载验收](validation-docs/tool-downloads-2026-11-09.md)
