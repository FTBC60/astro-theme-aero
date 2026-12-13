# Astro Theme Aero

> Windows 7 Compatible — Aero looks best where it all began. (Chrome 109 / Firefox 115 ESR)
>
> Still on IE5 or Lynx? Come on in :)

[简体中文](#简体中文) · [English](#english)


![Astro Theme Aero 文章页预览 / Post Preview](docs/assets/astro_theme_aero_posts.webp)

<details>
<summary>现代浏览器预览 / Modern Browsers Screenshot</summary>

| 首页 / Frontpage | 关于页 / About |
| :---: | :---: |
| ![Frontpage](docs/assets/astro_theme_aero_frontpage.webp) | ![About](docs/assets/astro_theme_aero_about.webp) |

</details>

<details>
<summary>IE 浏览器预览 / Internet Explorer Screenshot</summary>

| IE 首页 / Frontpage | IE 关于页 / About |
| :---: | :---: |
| ![ IE Frontpage](docs/assets/astro_theme_aero_ie_frontpage.webp) | ![IE About](docs/assets/astro_theme_aero_ie_about.webp) |

</details>

<details>
<summary>Lynx 终端文本浏览器Dump输出 / Lynx Terminal Dump Text Output</summary>

```text
   [1]跳到正文

   Hello, World!
     * [2]首页
     * [3]归档
     * [4]关于

文章列表

数学公式示例

   2026-01-01
   演示构建时渲染的 LaTeX 数学公式。
   [5]阅读全文

欢迎使用 Aero / Welcome to Aero

   2026-01-01
   Aero 主题的欢迎文章 / A welcome post for the Aero theme.
   [6]阅读全文
   Author
   A place for notes and stories.

标签

   [7]#Aero [8]#写作 [9]#数学

   Copyright © 2026 Author

   由 Astro 驱动
```

</details>

<details>
<summary>W3M 终端文本浏览器Dump输出 / W3M Terminal Dump Text Output</summary>

```text
 跳到正文

Hello, World!

  • 首页
  • 归档
  • 关于

文章列表

数学公式示例

2026-01-01
演示构建时渲染的 LaTeX 数学公式。
阅读全文

欢迎使用 Aero / Welcome to Aero

2026-01-01
Aero 主题的欢迎文章 / A welcome post for the Aero theme.
阅读全文
Author
A place for notes and stories.

标签

#Aero #写作 #数学

Copyright © 2026 Author

由 Astro 驱动
```

</details>


---

## 简体中文

> **跨时代特惠福利**
>
> 您还在为 Windows 98/2000/ME/XP 无法访问现代博客而烦恼吗? 您还在为当今博客主题不再完整适配 Windows 7 而焦虑吗?
>
> 赶紧来使用这套主题吧! 本主题采用了国内外先进技术, 通过单一代码库实现渐进式降级, **现已无缝适配1995年的终端文本浏览器(Lynx/w3m), 1999年的IE5(以及后续的IE系列),  还有现代的各类主流浏览器!**
>
> **您还在犹豫什么? 不要998, 不要888, 只要`npm ci`带回家!赶紧拿起鼠标, 去Release里下载吧!** **订购地址:**  [Releases](https://github.com/FTBC60/astro-theme-aero/releases/latest)

Emm... 整活扯远了, 说回正题:

这是从 [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero) 移植到 Astro 的静态博客主题:

### 主要特性

- **浏览器渐进降级支持**：正如上面的雷霆广告, 这个主题现已在之前完整适配 Chrome 109 和 Firefox 115 ESR 的基础之上, 适配了 IE 系列和诸如 Lynx/w3m 这类90年代的终端文字浏览器 (但是把侧栏和各类视觉效果全砍了, 只有纯文字HTML了), 现在用什么年代的浏览器访问就会看到什么年代的网页。
- **经典 Aero 外观**：毛玻璃窗框、桌面双栏与移动端侧栏，最低兼容 Windows 7 浏览器(即 Chrome 109 和 Firefox 115ESR)。
- **内置主题调色**：支持以HEX Code自定义默认主题色和 Windows 7 画图调色板调节主题色，访客可在侧栏实时切换。
- **跨页音乐播放器**：加载静态歌单（`public/audio/playlist.json`），站内切换页面时保持播放不中断。
- **创作友好**：支持自定义笔记目录、同目录图片/附件、LaTeX 数学公式，以及独立 HTML 小工具嵌入。
- **自动发布**：开箱支持通过群晖 NAS Docker 或 GitHub Actions 自动构建并部署至 Cloudflare Workers。

### 快速开始

1. **下载主题包**：前往 [GitHub Releases](https://github.com/FTBC60/astro-theme-aero/releases/latest) 下载最新的 `*-theme.tar.gz`（博客作者请直接下载此打包产物，无需使用仓库的 Source code 快照）。
2. **本地启动**：使用 **Node.js 22**（`>=22.22.0`），在解压后的主题目录运行：

   ```bash
   npm ci
   npm run dev
   ```

3. **配置站点**：按需编辑 `src/config/` 下的配置文件（站点信息、主题配色、音乐播放器、笔记目录），并将 Markdown 文章放入笔记目录。

### 文档导航

| 文档 | 内容 |
| --- | --- |
| [入门指南](docs/zh-CN/README.md) | 主题安装、Obsidian 日记模板、构建与导出 |
| [配置指南](docs/zh-CN/CONFIGURATION.md) | 站点/主题/音乐/内容配置、Markdown 与 Frontmatter、工具嵌入协议 |
| [部署指南](docs/zh-CN/DEPLOYMENT.md) | 群晖 NAS 容器与 GitHub Actions 自动发布到 Cloudflare Workers |
| [AI Agent Skills](docs/zh-CN/README.md#ai-agent-skills) | 位于 `.agents/skills/`，用于辅助撰写文章或开发/封装交互工具 |

### Obsidian 快速设置

使用 Obsidian 写日记时，请在 **设置 → 文件与链接** 中调整以下四项，以便配合同目录附件布局：

| 设置项 | 建议值 |
| --- | --- |
| 使用 Wiki 链接 | 关闭 |
| 新链接格式 | 相对于当前文件的路径 |
| 新附件的默认位置 | 与当前文件相同的文件夹 |
| 自动更新内部链接 | 开启 |

正文中请使用标准 Markdown 语法引用同目录资源（如 `![照片](./photo.png)`、`[附件](./document.pdf)`）。每日笔记模板与 Frontmatter 属性设置见[入门指南](docs/zh-CN/README.md#使用-obsidian-写日记)。

### 致谢与许可

本项目移植自 ShinN 的 [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero)，部分控件样式参考 [7.css](https://github.com/khang-nd/7.css)，遵循 [MIT 许可证](LICENSE)。

---

## English

> **AS SEEN ON YOUR 1998 CRT MONITOR!**
>
>
> Tired of your Windows 98, 2000, ME, or XP machine choking on modern web bloat? Anxious that today's blog themes have abandoned Windows 7?
>
> **STOP THE MADNESS!** Powered by revolutionary, space-age progressive enhancement on a single codebase, this theme **seamlessly supports 1995 terminal text browsers (Lynx/w3m), 1999 IE5 (and every IE after it), all the way to modern browsers!**
>
> **BUT WAIT, THERE'S MORE!** You'd expect to pay $19.95, maybe even $9.95... right? **WRONG!** You can take it home today for **THREE EASY PAYMENTS OF $0.00!** Just run `npm ci`!
>
> **ACT NOW!** GitHub servers are standing by! Download from [Releases](https://github.com/FTBC60/astro-theme-aero/releases/latest) right now! *(No shipping & handling required!)*

Emm... Let's get back on topic:

This is a static blog theme based on Astro framework, ported from [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero):

### Features

- **Legacy Browser Support**: As stated above, we added an advanced progressive enhancement on a single codebase, this theme now supports Internet Explorer and terminal text browsers (but widgets and aero visualization will not be loaded).
- **Classic Aero UI**: Translucent glass panels, two-column desktop layout, collapsible mobile sidebar, and Windows 7 browser (Chrome 109 / Firefox 115 ESR) compatibility.
- **Live Theme Palette**: Customizable default theme color via HEX code, plus a Windows 7 Paint palette switchable directly in the sidebar.
- **Persistent Music Player**: Static JSON playlist (`public/audio/playlist.json`) with uninterrupted playback across internal page navigation.
- **Author-Friendly Workflow**: Configurable notes directory, colocated images/attachments, LaTeX math, and embedded standalone HTML tools.
- **Automated Publishing**: Ready-to-use deployment workflows for Cloudflare Workers via Synology NAS Docker or GitHub Actions.

### Quick Start

1. **Download the theme package**: Grab the latest `*-theme.tar.gz` from [GitHub Releases](https://github.com/FTBC60/astro-theme-aero/releases/latest) (authors should use this package rather than GitHub's automatic Source code snapshot).
2. **Run locally**: With **Node.js 22** (`>=22.22.0`), extract the archive and run:

   ```bash
   npm ci
   npm run dev
   ```

3. **Configure your site**: Edit the configuration files in `src/config/` (site metadata, theme appearance, music player, notes directory) and place your Markdown posts in the notes directory.

### Documentation

| Guide | Covers |
| --- | --- |
| [Getting Started](docs/en/README.md) | Installation, Obsidian daily note workflow, build, and export |
| [Configuration](docs/en/CONFIGURATION.md) | Site/theme/music/content options, Markdown & frontmatter, tool embedding |
| [Deployment](docs/en/DEPLOYMENT.md) | Automated publishing to Cloudflare Workers via Synology NAS or GitHub Actions |
| [AI Agent Skills](docs/en/README.md#ai-agent-skills) | Located in `.agents/skills/` for AI-assisted writing and tool packaging |

### Obsidian Quick Setup

When writing in Obsidian with colocated attachments, configure **Settings → Files and links**:

| Setting | Recommended Value |
| --- | --- |
| Use Wikilinks | Off |
| New link format | Relative path to file |
| Default location for new attachments | Same folder as current file |
| Automatically update internal links | On |

Use standard Markdown syntax for images and files (`![Photo](./photo.png)`, `[Attachment](./document.pdf)`). See [Writing with Obsidian](docs/en/README.md#writing-with-obsidian) for daily note templates and frontmatter property types.

### Credits & License

Ported from ShinN's [hexo-theme-aero](https://github.com/5h1nnN/hexo-theme-aero), with control styles inspired by [7.css](https://github.com/khang-nd/7.css). Released under the [MIT License](LICENSE).
