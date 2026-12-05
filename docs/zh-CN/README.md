# Astro Theme Aero

**文档语言：** 简体中文 · [English](../en/README.md)

基于 [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero) 移植的 Astro 静态博客主题。保留了经典 Aero 毛玻璃窗框、桌面双栏与移动端侧栏，兼容 Windows 7 浏览器，提供文章、归档、标签、实时调色板与跨页音乐播放器。

## 文档导航

| 需求 | 阅读入口 |
| --- | --- |
| 下载、安装与快速上手 | 下文「下载与安装」「快速开始」 |
| 配置站点、外观、歌单与笔记目录 | [配置指南](CONFIGURATION.md) |
| 撰写文章、同目录附件与嵌入工具 | [写文章](CONFIGURATION.md#写文章) · [同目录附件](CONFIGURATION.md#同目录附件) · [嵌入 HTML 工具](CONFIGURATION.md#嵌入-html-工具) |
| 使用 Obsidian 写日记 | [使用 Obsidian 写日记](#使用-obsidian-写日记) |
| 自动构建与部署到 Cloudflare Workers | [部署指南](DEPLOYMENT.md) |
| 让 AI Agent 协助写作或开发小工具 | [AI Agent Skills](#ai-agent-skills) |

## 下载与安装

前往 [GitHub Releases](https://github.com/FTBC60/astro-theme-aero/releases/latest) 下载最新的 `*-theme.tar.gz` 主题包（可使用同页的 `SHA256SUMS.txt` 校验文件完整性）。

> [!NOTE]
> 请选择名称以 `-theme.tar.gz` 结尾的主题包，无需下载 GitHub 自动附带的 Source code 仓库快照。

解压后进入 `astro-theme-aero/` 目录，使用 **Node.js 22**（`>=22.22.0`）安装依赖并启动本地预览：

```bash
npm ci
npm run dev
```

## 快速开始

按以下顺序完成基本配置：

1. **站点信息**（`src/config/site.config.ts`）：设置界面语言（`zh-CN` 或 `en`）、站点标题、作者、签名、头像、导航栏与每页文章数。
2. **外观与壁纸**（`src/config/theme.config.ts`）：设置默认主题色、背景壁纸及壁纸对齐位置。
3. **音乐播放器**（`src/config/music.config.ts` 与 `public/audio/playlist.json`）：编辑歌单与默认封面；不需要播放器时将 `enabled` 设为 `false`。
4. **文章与关于页**（`src/config/content.config.ts`）：设置笔记目录（默认 `./src/content/posts`），放入 Frontmatter 包含 `publish: true` 的 Markdown 文章，并按需修改 `src/content/pages/about.md`。
   - 示例文章见 [中文示例](../../examples/posts/zh-CN/) 与 [英文示例](../../examples/posts/en/)。
   - 默认附带的 `src/content/posts/welcome.md` 仅为预览文章，可直接删除。

各配置文件的完整字段说明、资源路径与写作规范，详见[配置指南](CONFIGURATION.md)。

## 使用 Obsidian 写日记

### 1. 文件与链接设置

在 Obsidian 的 **设置 → 文件与链接** 中核对以下四项，使图片和附件跟随当前日记目录存放：

| 设置项 | 建议值 |
| --- | --- |
| 使用 Wiki 链接 | 关闭 |
| 新链接格式 | 相对于当前文件的路径 |
| 新附件的默认位置 | 与当前文件相同的文件夹 |
| 自动更新内部链接 | 开启 |

- 正文引用同目录资源请使用标准 Markdown 语法（如 `![照片](./photo.png)`、`[附件](./document.pdf)`）；已有 Wiki 链接需手动转换为标准格式。
- 正文采用常规 Markdown 换行规则：空一行分段；同一段内强制换行请在行尾加 `\` 或两个普通空格后再回车。

### 2. Frontmatter 属性类型

在笔记属性面板点击属性名左侧图标，按以下类型统一设置（同名属性类型在整个 Vault 内共享，电脑端和移动端建议分别核对一次）：

| 属性 | 类型 |
| --- | --- |
| `title` | 文本 |
| `slug` | 文本 |
| `date` | 日期 |
| `publish` | 复选框 |

### 3. 配置每日笔记模板

1. 将仓库中的 [日记模板.md](../../examples/obsidian/日记模板.md) 复制到你的 Vault，例如 `模板/日记模板.md`（模板中的日期变量请保留双引号）。
2. 在 Obsidian 设置中启用核心插件 **每日笔记**，并配置：
   - **日期格式**：`YYYY-MM-DD/YYYY-MM-DD`
   - **新文件位置**：留空
   - **模板文件位置**：`模板/日记模板.md`

之后执行「打开今天的每日笔记」命令，就会自动创建如 `2026-11-01/2026-11-01.md` 的目录和文件。新日记默认 `publish: false`，写完后勾选 `publish` 才会参与下次发布；模板本身请保持未发布状态。完整说明见 [Obsidian 模板说明](../../examples/obsidian/README.md)。

> [!TIP]
> 如果通过 Remotely Save 同步日记到 NAS，请确保 NAS 端保留可读的纯文本 Markdown 与附件原文件，且目录结构与部署挂载路径一致。

## AI Agent Skills

主题内置了面向 AI 编程助手的 Skills（位于 `.agents/skills/`），支持自动发现的客户端可直接调用；其他客户端按路径读取对应的 `SKILL.md` 即可。

| 使用场景 | Skill | 产出物 |
| --- | --- | --- |
| 开发新的交互小工具或 ARG 页面 | `aero-tool-development` | 可独立运行的 HTML 应用 |
| 封装已有静态前端、Ruffle 或 WASM 产物 | `aero-tool-packaging` | 单文件 HTML 或带清单的目录工具包 |
| 撰写文章、日记或引用/嵌入工具 | `aero-content-authoring` | 符合规范的 Frontmatter 与资源引用 |

工具嵌入的底层约定见[配置指南：嵌入 HTML 工具](CONFIGURATION.md#嵌入-html-工具)。

## 检查与构建

```bash
npm run check
npm run build
npm run preview
```

构建生成的静态站点文件位于 `dist/`。

## 自动编译与发布

主题内置两种自动部署到 Cloudflare Workers 的方案（共用根目录 `wrangler.json` 与 `tools/deploy.mjs`）：

- **方案一（群晖 NAS 容器定时发布）**：在 Compose 中配置 Cloudflare 凭据与只读目录挂载，由群晖 DSM 任务计划定时执行 `docker compose run --rm publisher` 完成单次构建与发布。
- **方案二（GitHub Actions 发布）**：使用主题作为仓库模板或复制 [publish.yml](../../examples/deployment/publish.yml)，将笔记提交到 `src/content/posts/` 并配置仓库 Secrets，推送或定时触发自动构建部署。

详细配置、Dry Run 验证与常见排错见[部署指南](DEPLOYMENT.md)。

## 导出发布包

在主题根目录运行 `npm run export`（需要 Git、Node.js、npm 和 `tar`），会在 `release/` 下生成两个 `.tar.gz` 压缩包，同时保留原有的 `public/` 与 `dist/`：

- `*-theme.tar.gz`：可继续配置和分享的主题源码包（包含主题代码、默认资源、使用文档、示例、`.agents/skills/` 与发布工具；不包含 `node_modules/`、构建缓存与 `release/`。打包前请留意工作区中未忽略的新文章或私密资源）。
- `*-site.tar.gz`：当前配置与已发布文章构建出的静态站点包，解压后直接上传至静态托管服务的网站根目录即可。

> [!NOTE]
> 构建 `*-site.tar.gz` 时，主题会按根目录 `.gitignore` 规则过滤 `public/` 下的文件（区分大小写）。若先排除了整个父目录，需先取消排除父目录，才能用 `!` 恢复其中的子文件。

## 主要功能

- **内容与归档**：支持自定义笔记目录、同目录附件、草稿控制（`publish`）、LaTeX 数学公式、按年份分组的归档页与标签分页（首页与标签页默认每页 10 篇）。
- **外观与配色**：支持中英文界面，侧栏提供 Windows 7 画图风格调色板与自定义色块，访客可实时切换主题色且不改变背景壁纸。
- **音乐播放器**：从静态 JSON 加载歌单，支持手动刷新与失败重试、进度拖拽及顺序 / 列表循环 / 单曲循环模式，站内切换页面保持播放不中断。
- **导航与兼容**：兼容 Windows 7 浏览器；桌面端侧栏随页面滚动配合底栏，移动端提供可折叠侧栏；站内切换带整页淡入淡出过渡（遵循系统“减少动态效果”设置）。

## 来源与许可

本主题移植自 ShinN 的 [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero)，遵循 [MIT 许可证](../../LICENSE)；部分控件样式参考 [7.css](https://github.com/khang-nd/7.css)。对外发布站点前，请确认你所使用的图片、图标与音频素材的授权范围并按需替换。
