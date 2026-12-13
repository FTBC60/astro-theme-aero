---
status: accepted
---

# 0025：同一 HTML、渐进增强 CSS 与现代端按需挂载兼容 IE6–IE11 及纯文字终端浏览器

2026-12-12（America/Los_Angeles；2026-12-13 补充现代浏览器按需挂载与文本浏览器静态 HTML 修复）。在保持 [ADR-0020](0020-windows-7-browser-compatibility.md) 所确立的 Chrome 109、Firefox 115 ESR 及现代浏览器 Aero 桌面与移动端视觉完全一致的前提下，通过“**同一套 HTML + DOM 主内容前置 + Skip Link + 默认单栏降级 CSS + `@supports (--a: 0)` 现代布局还原 + 极轻量 IE6–IE9 条件注释 + `CSS.supports` 门控纯 JS 挂件按需挂载**”方案，使单份静态构建产物同步适配 IE6–IE11 与终端纯文字浏览器（Lynx / w3m / Links）。

## 背景

在继续沿用单一静态产出、不新增 `/classic/` 子路由、不引入 IE11 JS polyfill、不添加 `<meta http-equiv>` 且不改变 UTF-8 编码的前提下，历史版本在旧版 IE 与纯文字终端下存在四类障碍：

1. **DOM 顺序不利于纯文字与无 CSS 阅读**：`.main-layout` 内 `<Sidebar />` 位于 `<main>` 之前，终端浏览器与关闭 CSS 的环境必须先跳过完整侧栏（头像、简介、播放器、标签云、调色板）才能进入文章正文，且缺少跳转到正文的无障碍 Skip Link；此外 `w3m` 仅识别 `<a name="main-content"></a>` 作为页内命名锚点，仅有 `<main id="main-content">` 会在点击“跳到正文”时报错。
2. **IE11 局部支持 Flexbox 与现代定位导致版式错位**：IE11 不支持 CSS 自定义属性（`var(--...)`）、CSS Grid、`backdrop-filter` 与 Flexbox `gap`，但会解析并执行 `display: flex`、`flex: 1`、负外边距（`margin-top: -90px`）及圆角边框，进而出现 `.main-layout` 高度塌陷导致页脚遮挡作者名、导航首页左侧残留孤立竖线、导航底线与页脚顶线两端圆角弯曲，以及归档页 `.tag-list` 标签黏连等视觉问题。
3. **IE6–IE9 语义标签与内联 ES6+ 脚本报错**：IE6–IE8 无法把 HTML5 语义标签（`header`、`nav`、`main`、`article`、`section`、`aside`、`footer`）识别为块级可样式化元素；IE6–IE9 会同步解析 `<head>` 中使用 `const`、默认参数与 `for...of` 的内联 `themeInit` 初始化脚本并触发语法错误弹窗。
4. **纯 JS / 纯视觉交互挂件污染静态 HTML 与文本浏览器排版**：静态构建输出中的 `#mobile-menu-btn`、`.avatar-bg`、音乐播放器 `.player-content`（含 `<input type="range">` 与播放列表按钮）、调色板 `.theme-dock` / `#aero-paint-palette`（含 `<input type="color">` 与色块按钮）会在无 CSS / 无 JS 终端浏览器中渲染出孤立 `(BUTTON)`、滑块及大量空按钮碎片；导航栏 `<img alt="" class="icon">` 会被 `w3m` 渲染为绿色圆点 `●`；`.tag-list` 与分页链接之间缺少空白字符会导致标签与页码（如 `12345`）粘连，纯 SVG 箭头的上下页链接在文本浏览器中缺少文字提示；且 `w3m`、`lynx` 与 IE11 均不支持 `<template>` 标签（会直接忽略标签本身并渲染内部节点）。

## 决策

1. **Skip Link、命名锚点与正文前置 DOM 顺序**（[BaseLayout.astro](../../src/layouts/BaseLayout.astro)、[ui.ts](../../src/i18n/ui.ts)、[_compatibility.scss](../../src/styles/_compatibility.scss)）：
   - 在 `UiMessages` 及 `zh-CN` / `en` 文案表中新增 `skipToContent`（`跳到正文` / `Skip to main content`）。
   - 在 `<body>` 最前面（`.container` 之前）加入 `<a class="sr-only skip-link" href="#main-content">{ui.skipToContent}</a>`，并在 `_compatibility.scss` 中补充 `.skip-link:focus, .skip-link:focus-visible` 的固定左上角高对比度可见样式及 `#main-content:focus { outline: none; }`。
   - 调换 `.main-layout` 内的 DOM 顺序，将 `<main id="main-content" tabindex="-1"><a name="main-content"></a><slot /></main>` 放在 `<Sidebar />` 之前，使终端浏览器与无 CSS 环境直接优先呈现正文并兼容 `w3m` 的锚点跳转，侧边栏信息自然退居正文之后。

2. **默认降级层 + `@supports (--a: 0)` 现代布局还原**（[_legacy.scss](../../src/styles/_legacy.scss)、[style.scss](../../src/styles/style.scss)）：
   - **默认降级层（IE 及不支持 CSS 变量的旧浏览器生效）**：
     - 显式声明 `header, nav, main, article, section, aside, footer { display: block; }`；
     - `.container` 与 `.main-layout` 退化为居中定宽单栏文档流（`.container` 为 `display: block; max-width: 960px; min-height: auto; margin: 0 auto; padding: 0 20px;`，`.main-layout` 为 `display: block; flex: none;`）；
     - 重置页头与导航（`.header` 静态定位、`.header > header` 自适应高度、`.blog-title` 居中归零、`.header > nav` 静态流式展示并清除圆角 `border-radius: 0` 与底部横线、`.link-home` 去除左边框）；
     - 隐藏依赖现代配色与脚本的 `.avatar-widget` 与 `.sidebar-sticky-group`（音乐播放器、侧栏标签、调色板），仅保留并重置居中的 `.profile-widget`、`.profile`、`.about` 作为页尾作者信息；
     - 重置 `.rm-link` 下外边距为 `0`，为 `.tag-list a` 增加 `margin-right: 12px; margin-bottom: 6px;` 解决 IE11 不支持 Flexbox `gap` 导致的标签黏连，并将 `.container > footer` 与 `.copyright` 简化为块级居中页脚并设置 `border-radius: 0`。
   - **现代增强层（包裹于 `@supports (--a: 0) { ... }` 内）**：
     - 完整还原上述被降级层覆盖的 Aero 桌面端布局属性（逐项对齐 `_main.scss`、`_header.scss`、`_profile.scss`、`_post.scss`、`_footer.scss` 原值，包括 `.header > header` 的 `padding: 0 60px 0 0`、`.blog-title` 的 `margin: 1em 0`、`.header > nav` 的 `margin: 0 0 0 360px` / `border-radius: 15px`、`.container > footer` 的 `border-radius: 15px 15px 0 0` 以及 `.tag-list a` 外边距归零）；
     - 在 `.main-layout` 的 Grid 布局下显式固定两栏位置：`#sidebar { grid-column: 1; grid-row: 1; }`、`#main-content { grid-column: 2; grid-row: 1; }`，确保调整 DOM 顺序后桌面端仍维持左栏侧边、右栏正文；
     - 在 [style.scss](../../src/styles/style.scss) 中将 `@use "legacy";` 放在 `@use "_partial/markdown";` 之后、`@use "_partial/responsive";` **之前**，保证 `@media screen and (max-width: 768px)` 中的移动端布局、侧栏抽屉与页脚表现不受 `@supports (--a: 0)` 规则影响，同时保持 `_markdown.scss` 的正文、表格与图片排版不变。

3. **极轻量 IE6–IE9 条件注释**（[BaseLayout.astro](../../src/layouts/BaseLayout.astro)）：
   - 在 `<head>` 内通过 `<Fragment set:html={...} />` 输出两处条件注释（避免 Astro 默认编译剔除普通 HTML 注释）：
     - 1 行 IE8 及以下内联 HTML5 Shiv：`<!--[if lt IE 9]><script>for(var e="header,nav,main,article,section,aside,footer".split(","),i=0;i<e.length;i++)document.createElement(e[i]);</script><![endif]-->`；
     - 使用 `<!--[if !IE]><!-->` 与 `<!--<![endif]-->` 包裹现有的 `<script is:inline set:html={themeInit}></script>`，使 IE6–IE9 跳过该内联 ES6+ 初始化脚本而避免错误弹窗，同时保持现代浏览器原有的同步执行与防主题闪烁，不将内联脚本改为 `type="module"`。

4. **禁止 `<template>` 并改为 `CSS.supports` 门控的按需挂载与文本浏览修复**：
   - **导航图标 CSS 化**（[Header.astro](../../src/components/Header.astro)、[_header.scss](../../src/styles/_partial/_header.scss)）：将 `<img src={withBase(item.icon)} alt="" class="icon">` 替换为 `<span class="icon" aria-hidden="true" style="background-image: ..."></span>`，并在 `.header .icon` 补全 `display: inline-block; width: 24px; height: 24px; background-size: contain; background-position: center; background-repeat: no-repeat; flex-shrink: 0;`。
   - **空挂载点与现代端按需注入**（全数以 `window.CSS?.supports?.('--a', '0')` 叠加 Astro `type="module"` 门控，不使用 `<template>`）：
     - [BaseLayout.astro](../../src/layouts/BaseLayout.astro)、[Sidebar.astro](../../src/components/Sidebar.astro)、[sidebar.ts](../../src/scripts/sidebar.ts)：移除静态 `#mobile-menu-btn`，`.avatar-widget` 改为仅保留 `<div class="widget avatar-widget" data-avatar-mount></div>`；`sidebar.ts` 新增幂等 `mountSidebar(doc)` 负责插入 `#mobile-menu-btn`（位于 `.main-layout` 之前）并挂载 `.avatar-bg`（保留空头像 `.is-fallback` 与图片 `onerror` 兜底逻辑），同时在 `astro:before-swap` 提前挂载 `event.newDocument` 并在 `astro:page-load` 保持原有 `AbortController` 清理与重绑定。
     - [MusicWidget.astro](../../src/components/MusicWidget.astro)、[music.ts](../../src/scripts/music.ts)：`.astro` 仅保留带 `transition:persist="aero-music-player"`、`data-music-player`、`data-playlist-url` 与 `data-playback-mode` 的空 `<section>`；`music.ts` 在 `initializePlayer()` 入口进行门控，在 `mountPlayer(player)` 开头当缺少 `[data-audio]` 时由 `buildPlayerDom()` 一次性生成 `<audio data-audio preload="auto">` 与完整 `.player-content`（全部路径经 `withBase()` 处理，文案取自 `ui`，初始模式与图标取自 `player.dataset.playbackMode`），切页时复用持久化节点而不重复注入、不中断播放。
     - [ThemeSwitcher.astro](../../src/components/ThemeSwitcher.astro)、[theme.ts](../../src/scripts/theme.ts)：`.astro` 仅保留空的 `<section class="widget theme-widget" aria-label={ui.themeTitle} data-theme-switcher></section>`；`theme.ts` 导入 `win7PaintColors` 并新增幂等 `mountSwitcher(doc)` 注入 `.theme-dock`、`.theme-accordion`（调色盘窗口、预设与自定义色块、`<input type="color">`、清除按钮）与 `[data-theme-status]`，在初始执行、`astro:before-swap`（针对 `event.newDocument`）及 `astro:page-load` 同步状态。
   - **文本浏览器空白分隔与屏幕阅读文案**（[Sidebar.astro](../../src/components/Sidebar.astro)、[ArchiveTags.astro](../../src/components/ArchiveTags.astro)、[Pagination.astro](../../src/components/Pagination.astro)）：在 `.tag-list` 与分页相邻 `<a>` 之间显式补充 `{' '}` 消除粘连；在分页上下页 `<a class="extend">` 内部补充 `<span class="sr-only">{ui.previousPage}</span>` 与 `<span class="sr-only">{ui.nextPage}</span>`（现代浏览器视觉仍仅显示箭头图标）。

5. **首屏防布局抖动（CLS）占位**（[_profile.scss](../../src/styles/_partial/_widgets/_profile.scss)、[_music.scss](../../src/styles/_partial/_widgets/_music.scss)、[_legacy.scss](../../src/styles/_legacy.scss)）：
   - 为 `.avatar-widget` 设置 `min-height: 90px`（与挂载后 `.avatar-bg` 负外边距折叠后的占位高度对齐），为 `.music-widget` 设置 `min-height: 158px`，确保模块脚本挂载前现代浏览器的侧栏高度稳定、无首屏跳动；同时 [_legacy.scss](../../src/styles/_legacy.scss) 在不命中 `@supports (--a: 0)` 时继续以 `display: none` 隐藏 `.avatar-widget` 与 `.sidebar-sticky-group`，IE11 下不占空间。

## 取舍与影响

- **单份构建与零运行时代价**：相比独立 `/classic/` 路由或客户端 UA/polyfill 分流，所有浏览器共用一套构建产物与 URL；现代浏览器仅多解析一小段 `@supports (--a: 0)` 规则并在模块加载阶段挂载少量纯交互挂件 DOM。
- **脚本构建 DOM 替代 `<template>` 与 CSS 隐藏**：由于 `w3m`、`lynx` 和 IE11 会直接渲染 `<template>` 内部节点，且 `display: none` 对纯文字终端浏览器无效，将纯 JS 挂件下沉到 `CSS.supports` 门控的模块脚本创建是唯一能同时净化静态 HTML、IE11 与终端浏览器阅读体验的方案；其代价是后续调整这些挂件的 DOM 结构或高度时，需同步维护对应 `.ts` 挂载逻辑与 `_profile.scss` / `_music.scss` 的 `min-height` 占位值。
- **旧版浏览器功能裁剪**：IE6–IE11 与纯文字终端浏览器不挂载移动端菜单按钮、头像、音乐播放器与调色板，聚焦标题、导航、正文、归档与作者签名；外部模块脚本沿用浏览器对 `type="module"` 的原生忽略机制，不引入转译构建目标降级。
- **后续样式维护约束**：`_legacy.scss` 中的降级规则与 `@supports (--a: 0)` 还原规则成对存在；若后续调整桌面端页头、`.profile-widget`、`.rm-link` 或页脚的原始布局属性，需同步更新 `_legacy.scss` 内的还原值，且保持 `legacy` 在 `responsive` 之前引入。

## 落地与验证

- 全部改动分布在：
  - 首轮提交 `e6b87e2`：[ui.ts](../../src/i18n/ui.ts)、[BaseLayout.astro](../../src/layouts/BaseLayout.astro)、[_legacy.scss](../../src/styles/_legacy.scss)、[style.scss](../../src/styles/style.scss)、[_compatibility.scss](../../src/styles/_compatibility.scss)。
  - 本轮按需挂载与文本浏览器修复：[BaseLayout.astro](../../src/layouts/BaseLayout.astro)、[Header.astro](../../src/components/Header.astro)、[_header.scss](../../src/styles/_partial/_header.scss)、[Sidebar.astro](../../src/components/Sidebar.astro)、[sidebar.ts](../../src/scripts/sidebar.ts)、[MusicWidget.astro](../../src/components/MusicWidget.astro)、[music.ts](../../src/scripts/music.ts)、[ThemeSwitcher.astro](../../src/components/ThemeSwitcher.astro)、[theme.ts](../../src/scripts/theme.ts)、[ArchiveTags.astro](../../src/components/ArchiveTags.astro)、[Pagination.astro](../../src/components/Pagination.astro)、[_profile.scss](../../src/styles/_partial/_widgets/_profile.scss)、[_music.scss](../../src/styles/_partial/_widgets/_music.scss)。
- **最终状态构建、测试、产物核对与终端实机验证**：
  - `npm run check`（87 文件，0 错误 / 0 警告 / 0 提示）、`npm run build`（8 个静态页面）及 `npm run test:release`（`tools/test/*.test.mjs` 共 146 项全部通过）。
  - 核对 `dist/index.html`、`dist/archives/index.html` 与 `dist/posts/welcome/index.html`：确认静态 HTML 中已不含 `mobile-menu-btn`、`avatar-bg`、`player-content`、`theme-dock`、`aero-paint-palette`、`type="color"`、`type="range"`、`<template` 及导航 `<img class="icon">`；包含 `<main id="main-content" tabindex="-1"><a name="main-content"></a>`、`<span class="icon" aria-hidden="true"`、`data-avatar-mount`、`data-music-player`、`data-theme-switcher`，且 `.tag-list` 标签之间存在空格分隔。
  - 核对 `dist/_astro/BaseLayout.*.css`：确认包含 `.header .icon` 背景图标规则、`min-height:90px`、`min-height:158px` 与 `@supports (--a:0)` 还原规则，并保持降级层 → `@supports` → 移动端 `@media` → 兼容层的层叠顺序。
  - **作者线上终端浏览器实机 `dump` 验证**：第二阶段改动部署至作者线上 Cloudflare Workers 站点后，作者提供了文章页在 `w3m -dump -cols 80` 与 `lynx -dump -display_charset=utf-8 -width=80` 下的实机输出：两款终端均正确按“跳到正文 → 站点副标题 → 导航（首页 / 归档 / 关于）→ 文章正文 → 作者签名 → 标签 → 页脚版权”顺序输出；`w3m` 中不再出现导航圆点 `●`，`lynx` 顶部不再出现孤立 `(BUTTON)` 且 `[1]跳到正文` 正确指向 `#main-content`；全页无头像兜底字符、播放器滑块/按钮或调色板残留，底部标签以空格清晰分隔。
- **验证边界**：
  - 首轮曾获取作者反馈并在 IE11 实机测试后合入圆角与标签间距微调；
  - 示例站点当前共 2 篇文章而 `postsPerPage` 为 10，构建产物未触发多页分页条，[Pagination.astro](../../src/components/Pagination.astro) 由源码与 `astro check` 核对；
  - 本轮已获得作者提供的线上文章页 `w3m -dump` 与 `lynx -dump` 实机输出，但 `w3m` 交互态点击“跳到正文”锚点跳转、多页分页与归档页 `-dump`、`links` 表现，以及第二阶段改动后的 IE6–IE11、Chrome 109 / Firefox 115 ESR、View Transitions 与 CLS 实机表现仍待补充复验。

## 依据

- 本轮讨论、IE11 实机反馈、按需挂载改造与验证记录见 [S26](SOURCES.md#s26)，变更追溯见 [HISTORY.md](HISTORY.md)。
- 关联前期决策：[ADR-0020](0020-windows-7-browser-compatibility.md)。
