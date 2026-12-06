# Aero 配置指南

**文档语言：** 简体中文 · [English](../en/CONFIGURATION.md)

本指南面向使用 Aero 主题搭建博客的作者。站点的四份主要配置文件位于 `src/config/`；文章默认存放在 `src/content/posts/`（也可指向外部笔记目录），关于页位于 `src/content/pages/about.md`。

- 常用写作入口：[写文章](#写文章) · [同目录附件](#同目录附件) · [嵌入 HTML 工具](#嵌入-html-工具) · [独立打开 HTML 工具](#独立打开-html-工具) · [下载工具文件](#下载工具文件) · [数学公式](#数学公式)
- AI 辅助创作与工具开发：[AI Agent Skills](README.md#ai-agent-skills)
- 自动构建与上线：[部署指南](DEPLOYMENT.md)

## 准备站点与资源

本地运行需要 **Node.js 22（`>=22.22.0`）**。在主题根目录执行 `npm ci` 与 `npm run dev` 即可预览。

放在 `public/` 下的静态资源，在配置中请写成以 `/` 开头的站点路径（**不要包含 `public` 前缀**），也支持填写完整的 HTTPS URL。

| 内容 | 默认文件或目录 | 配置位置 |
| --- | --- | --- |
| 头像 | `public/image/avatar.svg` | `site.config.ts` 的 `avatar` |
| 网站图标 | `public/image/icon/vista_pc_1.jpg` | `site.config.ts` 的 `favicon` |
| 壁纸 | `public/image/wallpaper-tile.jpg` | `theme.config.ts` 的 `wallpaper` |
| 播放器默认封面 | `public/image/default-cover.svg` | `music.config.ts` 的 `defaultCover` |
| 歌曲音频 | `public/audio/` | `public/audio/playlist.json` 中的 `src` |

## 站点信息：`src/config/site.config.ts`

编辑导出的 `siteConfig` 对象，将示例作者信息替换为你的博客配置：

| 字段 | 类型与默认值 | 说明 |
| --- | --- | --- |
| `title` | 字符串，`Aero Blog` | 站点名称及浏览器标题后缀。 |
| `subtitle` | 字符串，`Hello, World!` | 页首副标题；设为空字符串可隐藏。 |
| `author` | 字符串，`Author` | 侧栏作者名与页脚署名。 |
| `lang` | `'zh-CN'` 或 `'en'`，默认 `'zh-CN'` | 切换主题界面语言，并设置页面 HTML `lang` 属性。 |
| `signature` | 字符串数组 | 侧栏个人签名，每个元素显示为一行。 |
| `avatar` | 路径或 HTTPS 地址 | 作者头像图片；设为空字符串 `''` 时显示作者首字母徽章。 |
| `avatarLink` | 路径或 HTTPS 地址，`/about/` | 点击头像跳转的地址。 |
| `favicon` | 路径或 HTTPS 地址 | 浏览器标签页图标。 |
| `postsPerPage` | 正整数，`10` | 首页与标签页每页显示的文章数（必须大于 `0`）。 |
| `navigation` | 导航项数组 | 顶部导航按钮，按数组顺序渲染。 |

- **界面语言**：设为 `'en'` 时会将按钮、播放器提示和分页文案切换为英文；文章正文、关于页、签名与歌单名称需自行以对应语言撰写。
- **文章排序与分页**：文章按 `date` 从新到旧排列；归档页顶部展示全部标签，下方按年份一次列出所有已发布文章，不分页。
- **顶部导航**：每项包含 `label`（支持字符串或 `{ 'zh-CN': ..., en: ... }`）、`icon`（图标路径或 HTTPS URL）以及可选的 `href`（站内链接以 `/` 开头，外部链接用完整 HTTPS URL）。增删站点页面时请同步更新此处：

```ts
navigation: [
  { label: { 'zh-CN': '首页', en: 'Home' }, href: '/', icon: '/image/icon/vista_messenger.jpg' },
  { label: { 'zh-CN': '归档', en: 'Archives' }, href: '/archives/', icon: '/image/icon/vista_book_1.jpg' },
  { label: { 'zh-CN': '关于', en: 'About' }, href: '/about/', icon: '/image/icon/vista_pc_1.jpg' },
],
```

## 外观：`src/config/theme.config.ts`

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `defaultColor` | `#3C7FB1` | 默认主题主色，使用六位 HEX（大小写均可）。 |
| `wallpaper` | `/image/wallpaper-tile.jpg` | 页面背景图片路径或完整 HTTPS 地址。 |
| `wallpaperPosition` | `center center` | 壁纸定位，采用 CSS `background-position` 语法（如 `70% center`）。 |

推荐主色：

| 配色名称 | HEX |
| --- | --- |
| 经典蓝 | `#3C7FB1` |
| 翡翠绿 | `#437F68` |
| 紫罗兰 | `#73619B` |

主题会根据 `defaultColor` 自动派生毛玻璃边框、高光、底色与播放器色调，并保持正文链接的阅读对比度。访客可在侧栏调色板（Windows 7 画图风格，含 20 个基础色与 10 个自定义色槽）中实时换色，偏好保存在浏览器本地；点击侧栏红色重置按钮可恢复你设置的 `defaultColor`。

## 音乐播放器

播放器开关与行为位于 `src/config/music.config.ts`，歌曲列表位于 `public/audio/playlist.json`。

| 字段 | 类型与默认值 | 说明 |
| --- | --- | --- |
| `enabled` | 布尔值，`true` | 设为 `false` 时隐藏播放器。 |
| `defaultCover` | 路径或 HTTPS 地址 | 歌曲未提供 `cover` 时使用的默认封面。 |
| `defaultPlaybackMode` | `'list-loop'` | 首次打开站点时的默认播放模式。 |

`public/audio/playlist.json` 为 JSON 数组，按顺序展示与播放：

```json
[
  { "title": "第一首歌", "artist": "歌手", "src": "/audio/song.mp3", "cover": "/image/song-cover.jpg" },
  { "title": "第二首歌", "src": "/audio/another-song.mp3" }
]
```

- **必填与选填**：`title` 与 `src` 不能为空；`artist` 与 `cover` 选填。若歌单为空数组 `[]`，播放器会保留禁用状态外观；不需要播放器请将 `enabled` 设为 `false`。
- **路径写法**：可使用以 `/` 开头的 `public/` 路径（自动适配部署子目录）、相对于 `playlist.json` 所在目录的路径（如 `song.mp3`），或完整的 HTTPS 音频地址。外部音频源需允许 CORS 跨域读取。
- **播放模式**：支持 `sequential`（顺序播放）、`list-loop`（列表循环）和 `single-loop`（单曲循环）。首次播放需由访客点击触发，站内切换页面时播放状态会保持不断连。
- **更新歌单**：在本地修改 `public/audio/playlist.json` 或替换音频文件后，需将更新后的站点重新构建/部署到托管平台。

## 笔记目录：`src/config/content.config.ts`

```ts
export const contentConfig = {
  notesDir: './src/content/posts',
};
```

`notesDir` 指定 Markdown 文章的根目录（默认 `./src/content/posts`）。相对路径基于主题根目录解析，也可以填写绝对路径（如 `/vault/Notes`）。

- **扫描与过滤**：递归读取非隐藏目录下的 `.md` 文件（不遍历符号链接目录）。仅当顶层字段 `publish: true` 时，文章才会被校验并发布；未发布或无 Frontmatter 的私人笔记会被跳过。
- **语法检查**：若目录中存在 Frontmatter 语法损坏的文件（例如开头 `---` 未闭合），即使该文件未发布也会中断构建并提示具体路径，防止异常内容上线。
- **只读与迁移**：构建与缓存数据均写入 `.astro/` 和 `dist/`，主题不会修改笔记目录，容器部署时可安全使用只读挂载（详见[部署指南](DEPLOYMENT.md)）。若将 `notesDir` 指向主题外部目录，运行 `npm run export` 导出的源码包不会包含这些外部笔记，迁移环境时请单独备份。
- **本地热更新提示**：运行 `npm run dev` 时，修改已发布文章、撤稿或调整 `content.config.ts` 会自动刷新；若新建文章、将草稿改为 `publish: true` 或增删外部工具包清单中的文件，请重启 `npm run dev`。

## 写文章

将 `.md` 文件放入 `notesDir` 目录即可。主题自带的 `src/content/posts/welcome.md` 仅为示例，可随时修改或删除；[中文文章示例](../../examples/posts/zh-CN/) 与 [英文文章示例](../../examples/posts/en/) 默认均未发布，可复制到笔记目录并将 `publish` 设为 `true` 后使用。文章文件名默认决定访问路径（例如 `hello.md` 生成 `/posts/hello/`）。

### Frontmatter 字段

| 字段 | 要求 | 说明 |
| --- | --- | --- |
| `title` | 必填，非空字符串 | 文章标题。 |
| `date` | 必填，日期 | 发布日期，用于排序与归档；建议写成 `"YYYY-MM-DD"`。 |
| `updated` | 选填，日期 | 晚于 `date` 时在正文页显示更新日期，不影响排序。 |
| `description` | 选填，字符串 | 页面描述；未设 `excerpt` 时也用作列表摘要。 |
| `excerpt` | 选填，字符串 | 首页等文章列表中的摘要；省略时依次回退到 `description` 或正文节选。 |
| `cover` | 选填，路径或 HTTPS 地址 | 文章列表封面图，支持相对于当前文章的附件路径、`/image/...` 或 HTTPS URL。 |
| `tags` | 选填，字符串数组 | 文章标签，默认空数组。 |
| `publish` | 选填，布尔值，默认 `false` | 必须设为未加引号的 `true`（`True`/`TRUE` 均可）才会发布；字符串 `"true"`、省略或 `false` 均不发布。 |
| `slug` | 选填，字符串 | 覆盖默认由文件名/相对路径生成的文章路径。 |

```md
---
title: 一篇完整的示例文章
date: "2026-01-01"
updated: "2026-01-02"
description: 页面描述
excerpt: 首页摘要
cover: /image/wallpaper.jpg
tags: [Aero, 写作]
publish: true
---

从这里开始写正文。
```

- **Obsidian 格式兼容**：Frontmatter 使用 YAML 1.2 Core 解析。形如日期的 `title` 与 `slug`（如 `2026-10-29`）即使没有引号也会保留为字符串；`tags` 支持行内数组 `[A, B]` 或多行列表。
- **Slug 与标签路径**：中文路径与 `slug` 会自动进行 URL 编码；自定义 `slug` 请避开 `#`、`?` 与 `%`。标签中的空格与标点会转换为 `-` 且英文不区分大小写，注意避免不同标签映射出同一地址导致构建冲突。
- **关于页**：位于 `src/content/pages/about.md`，仅使用顶部的 `title`、`description` 与正文（不使用博客文章的 `publish` 开关），模板见[中文关于页模板](../../examples/pages/zh-CN/about.md)与[英文关于页模板](../../examples/pages/en/about.md)。

### 资源引用与嵌入

```md
[Download](./example.swf)

![Photo](./example.png)

[Open Tool](./tool/index.html)

![iframe: Tool](./tool/index.html)
```

- 普通 Markdown 链接用于下载附件或在新标签页独立打开工具；
- 标准图片语法用于在正文内嵌图片；
- `![iframe: 标题](./...)` 语法用于在正文内嵌交互式 HTML 工具。

### 同目录附件

推荐采用“一篇文章一个文件夹”的目录结构，直接将图片与附件放在文章同级目录（可参考[附件示例](../../examples/posts/zh-CN/attachments/)）：

```text
notesDir/
└── 2026-01-01/
    ├── 2026-01-01.md
    └── photo.svg
```

```md
---
title: "2026-01-01"
date: "2026-01-01"
publish: true
slug: "2026-01-01"
cover: ./photo.svg
---

![照片](./photo.svg)
```

构建后该文章会生成 `/posts/2026-01-01/index.html`，并将同目录被引用的 `photo.svg` 复制到同一输出目录。

- **按引用交付**：仅复制已发布文章通过标准 Markdown 链接、图片（含引用式写法）或 `cover` 实际引用的文件，不会上传原始 `.md` 或未被引用的私密文件。本地图片保持原始格式与文件名，不经过 Astro 图片压缩。
- **共享附件**：位于 `notesDir` 内但跨目录引用的资源（如 `../shared/photo.jpg`）会自动复制到当前文章的 `_attachments/` 子目录中。
- **文章互链**：使用相对路径链接其他已发布 `.md` 文章时，会自动转换为目标文章的站点地址（并保留查询参数与 `#` 锚点）；若目标文章未发布则构建报错。
- **路径与字符限制**：文件名若包含 `#` 或 `%`，在 Markdown 链接中需写成 `%23` 或 `%25`。附件不允许指向 `notesDir` 外部、使用符号链接，也不支持 Obsidian 的 `![[...]]` Wiki 链接或原生 `<img>` 标签里的本地相对路径。

### 嵌入 HTML 工具

#### 1. 单文件 HTML 工具

将单个自包含的 `.html` 文件放在文章同目录，使用精确的小写 `iframe:` 前缀嵌入（同样支持引用式写法）：

```md
![iframe: 2048 小游戏](./2048.html)
```

完整示例见[工具示例目录](../../examples/posts/zh-CN/tools/)（示例文章默认 `publish: false`，确认内容后可设为 `true` 预览）。

#### 2. 多文件目录工具包

如果工具包含多个 JS/CSS/WASM/数据文件，请将其放入子目录，入口命名为 `index.html`，并在同目录放置 `manifest.json`（参考[时间戳工具示例](../../examples/posts/zh-CN/tools/timestamp.md)）：

```md
![iframe: 时间戳转换](./timestamp/index.html)
```

```json
{
  "version": 1,
  "download": true,
  "files": ["index.html", "app.js", "style.css"]
}
```

清单与目录包要求：

- `version` 固定为 `1`；`files` 必须显式列出所有需要发布的文件路径（区分大小写，必须包含 `index.html`）；`download` 为可选布尔值。
- `files` 不支持通配符、`..`、反斜杠、重复项或符号链接，且不能包含根目录的 `manifest.json` 本身或 `.md` / `.mdx` / `.astro` 文件。
- 工具 HTML 内部请使用 `./app.js` 等相对路径引用同包资源，避免使用站点根路径，并确保工具自带全部本地依赖（主题不会自动安装或打包工具依赖）。
- `iframe:` 的方括号内必须填写非空标题，目标只能是相对路径的本地 `.html` 文件（不支持远程 URL、查询参数或 `#` 锚点）。

#### 3. 显示与安全说明

- **布局**：嵌入式工具默认占满正文宽度、高度 `480px`，内部可滚动；请为工具适配窄屏与键盘操作。离开文章后不保留运行状态。
- **沙箱权限**：iframe 固定使用 `sandbox="allow-scripts allow-downloads allow-same-origin"` 与 `referrerpolicy="no-referrer"`，允许运行脚本、导出文件及使用同源 Fetch / WebAssembly / 浏览器存储，禁止表单提交、弹窗与顶层导航。
- **审查责任**：由于开启了 `allow-same-origin` 且工具托管在站点同源下，工具脚本可访问父页面 DOM 与站点存储。**请只嵌入和发布经过你亲自审查的工具。**

### 独立打开 HTML 工具

当文章中使用普通 Markdown 链接指向工具目录的 `index.html` 时，主题同样会按 `manifest.json` 发布完整目录包，并在新标签页独立打开该工具（参考[独立链接示例](../../examples/posts/zh-CN/tools/timestamp-linked.md)）：

```md
[打开时间戳工具](./timestamp/index.html?mode=standalone#result)
```

普通链接会保留查询参数、锚点及行内格式，并允许浏览器针对该独立工具页面单独授予设备权限；若同一篇文章同时内嵌并链接了同一个工具包，两者共用同一份构建副本。

### 下载工具文件

| 工具形式 | 清单设置 | 文章中的下载入口 |
| --- | --- | --- |
| 单 HTML | 无需清单 | 默认提供原 HTML 文件下载 |
| 目录包 | `"download": true` | 自动打包生成同级 `.zip` 下载 |
| 目录包 | `"download": false` 或省略 | 不显示下载按钮 |

- 嵌入式工具的下载按钮位于框架上方工具栏；独立链接的下载按钮紧随链接之后。
- 目录包 ZIP 位于工具目录同级（例如 `./timestamp/index.html` 对应 `./timestamp.zip`），包含 `index.html`、`files` 所列全部文件及 `manifest.json`。若工具需要本地 HTTP 服务器才能运行，可在 `files` 中附带 `README.txt` 说明。

### 数学公式

文章与关于页支持 LaTeX 数学公式，并在构建阶段直接渲染为静态 HTML（无需访客端额外加载 MathJax 脚本）。行内公式用 `$...$`，块级公式用 `$$...$$`：

```md
勾股定理为 $a^2+b^2=c^2$。

$$
E = mc^2
$$
```

更多多行公式用法见[公式示例文章](../../examples/posts/zh-CN/math.md)。正文中表示货币金额的美元符号请写作 `\$`，代码片段请放入反引号或代码块中以免被误识别为公式。

## 发布前检查

```bash
npm run check
npm run build
npm run preview
```

检查无误后，可运行 `npm run export` 在 `release/` 下生成 `*-site.tar.gz` 用于静态托管部署，或按[部署指南](DEPLOYMENT.md)配置自动化发布。

**常见问题速查：**
- **图片或音频不显示 / 无法播放**：确认文件位于 `public/` 内，配置路径以 `/` 开头且不包含 `public`，并检查浏览器是否支持该音频格式（外链需允许 CORS）。
- **文章未出现在站点**：确认文章位于 `notesDir` 对应目录下，且 Frontmatter 中写了未加引号的 `publish: true`。
- **导出站点包时缺少 `public/` 文件**：`npm run export` 会在构建前按主题根目录 `.gitignore` 过滤 `public/`，请检查对应资源是否被忽略规则排除。
