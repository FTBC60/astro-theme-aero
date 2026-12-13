---
status: accepted
---

# 0025：同一 HTML 与渐进增强 CSS 兼容 IE6–IE11 及纯文字终端浏览器

2026-12-12（America/Los_Angeles）。在保持 [ADR-0020](0020-windows-7-browser-compatibility.md) 所确立的 Chrome 109、Firefox 115 ESR 及现代浏览器 Aero 桌面与移动端视觉完全一致的前提下，通过“**同一套 HTML + DOM 主内容前置 + Skip Link + 默认单栏降级 CSS + `@supports (--a: 0)` 现代布局还原 + 极轻量 IE6–IE9 条件注释**”方案，使单份静态构建产物同步适配 IE6–IE11 与终端纯文字浏览器（Lynx / w3m / Links）。

## 背景

在继续沿用单一静态产出、不新增 `/classic/` 子路由、不引入 IE11 JS polyfill、不添加 `<meta http-equiv>` 且不改变 UTF-8 编码的前提下，历史版本在旧版 IE 与纯文字终端下存在三类障碍：

1. **DOM 顺序不利于纯文字与无 CSS 阅读**：`.main-layout` 内 `<Sidebar />` 位于 `<main>` 之前，终端浏览器与关闭 CSS 的环境必须先跳过完整侧栏（头像、简介、播放器、标签云、调色板）才能进入文章正文，且缺少跳转到正文的无障碍 Skip Link。
2. **IE11 局部支持 Flexbox 与现代定位导致版式错位**：IE11 不支持 CSS 自定义属性（`var(--...)`）、CSS Grid、`backdrop-filter` 与 Flexbox `gap`，但会解析并执行 `display: flex`、`flex: 1`、负外边距（`margin-top: -90px`）及圆角边框，进而出现 `.main-layout` 高度塌陷导致页脚遮挡作者名、导航首页左侧残留孤立竖线、导航底线与页脚顶线两端圆角弯曲，以及归档页 `.tag-list` 标签黏连等视觉问题。
3. **IE6–IE9 语义标签与内联 ES6+ 脚本报错**：IE6–IE8 无法把 HTML5 语义标签（`header`、`nav`、`main`、`article`、`section`、`aside`、`footer`）识别为块级可样式化元素；IE6–IE9 会同步解析 `<head>` 中使用 `const`、默认参数与 `for...of` 的内联 `themeInit` 初始化脚本并触发语法错误弹窗。

## 决策

1. **Skip Link 与正文前置 DOM 顺序**（[BaseLayout.astro](../../src/layouts/BaseLayout.astro)、[ui.ts](../../src/i18n/ui.ts)、[_compatibility.scss](../../src/styles/_compatibility.scss)）：
   - 在 `UiMessages` 及 `zh-CN` / `en` 文案表中新增 `skipToContent`（`跳到正文` / `Skip to main content`）。
   - 在 `<body>` 最前面（`.container` 之前）加入 `<a class="sr-only skip-link" href="#main-content">{ui.skipToContent}</a>`，并在 `_compatibility.scss` 中补充 `.skip-link:focus, .skip-link:focus-visible` 的固定左上角高对比度可见样式及 `#main-content:focus { outline: none; }`。
   - 调换 `.main-layout` 内的 DOM 顺序，将 `<main id="main-content" tabindex="-1"><slot /></main>` 放在 `<Sidebar />` 之前，使终端浏览器与无 CSS 环境直接优先呈现正文，侧边栏信息自然退居正文之后。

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

## 取舍与影响

- **单份构建与零运行时代价**：相比独立 `/classic/` 路由或客户端 UA/polyfill 分流，所有浏览器共用一套构建产物与 URL；现代浏览器仅多解析一小段 `@supports (--a: 0)` 规则，行为与渲染结果与改动前保持一致。
- **旧版浏览器功能裁剪**：IE6–IE11 隐藏头像与动态小组件（播放器、侧栏标签、调色板），聚焦标题、导航、正文、归档与作者签名；外部模块脚本沿用浏览器对 `type="module"` 的原生忽略机制，不引入转译构建目标降级。
- **后续样式维护约束**：`_legacy.scss` 中的降级规则与 `@supports (--a: 0)` 还原规则成对存在；若后续调整桌面端页头、`.profile-widget`、`.rm-link` 或页脚的原始布局属性，需同步更新 `_legacy.scss` 内的还原值，且保持 `legacy` 在 `responsive` 之前引入。

## 落地与验证

- 全部改动位于 [ui.ts](../../src/i18n/ui.ts)、[BaseLayout.astro](../../src/layouts/BaseLayout.astro)、[_legacy.scss](../../src/styles/_legacy.scss)、[style.scss](../../src/styles/style.scss) 与 [_compatibility.scss](../../src/styles/_compatibility.scss)。
- **最终状态构建与产物核对**：最后一次修改后，本机执行 `npm run check`（85 文件，0 错误 / 0 警告 / 0 提示）与 `npm run build`（8 个静态页面）均通过；核对生成的 `dist/index.html` 确认 DOM 顺序为 Skip Link → Header → `#main-content` → `#sidebar` → Footer，且 `<head>` 完整保留两处 IE 条件注释；核对生成的 `dist/_astro/BaseLayout.*.css` 确认层叠顺序为默认降级层 → `@supports (--a:0)`（含 `#sidebar{grid-area:1/1}#main-content{grid-area:1/2}`）→ `@media screen and (width<=768px)` → 兼容层。
- **测试与实机边界**：
  - 作者反馈在 IE11 实机测试后发现导航底线/页脚顶线圆角及归档页标签间距问题，上述两处细节修正已合入最终代码；
  - 第一轮主体改动完成后运行 `npm run test:release` 共 141 项用例中 138 项通过、0 项失败、3 项因测试自带超时上限（180s / 60s）被取消（[content.test.mjs](../../tools/test/content.test.mjs) 第 173、290 行与 [release.test.mjs](../../tools/test/release.test.mjs) 第 40 行）；后续两轮微调（IE11 圆角与标签间距、IE6–IE9 条件注释）后重跑了 `npm run check`、`npm run build` 及构建产物检查，未重跑 `npm run test:release`，亦未在本机实测 IE6–IE9、Lynx/w3m/Links 或 Chrome 109 / Firefox 115 ESR。

## 依据

- 本轮讨论、IE11 实机反馈、实施与验证记录见 [S26](SOURCES.md#s26)，变更追溯见 [HISTORY.md](HISTORY.md)。
- 关联前期决策：[ADR-0020](0020-windows-7-browser-compatibility.md)。
