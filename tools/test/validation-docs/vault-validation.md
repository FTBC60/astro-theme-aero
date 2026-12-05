# 完整 Vault 与附件验收指南

本验收用于验证多目录笔记、同目录与共享附件、中英文与空格路径编码以及撤稿清理行为（参考 [ADR-0007](../../../docs/adr/0007-notes-directory-and-attachments.md) 与 [ADR-0011](../../../docs/adr/0011-publication-before-validation.md)）。

## 1. 合成样本结构与预期产物

[tools/test/vault/Notes](../vault/Notes/) 为独立合成测试 Vault：

```text
Notes/
├── 2026-10-28/
│   ├── 2026-10-28.md          # publish: true, slug: 2026-10-28
│   ├── 照片 早晨.svg
│   ├── 行程 说明.pdf
│   └── 未引用.txt
├── 旅行记录/2026-10-29/
│   ├── 2026-10-29.md          # publish: True, 不设 slug
│   └── 附件/路线 图.svg
├── 共享资料/共用 图.svg         # 两篇文章共同引用
├── 私人笔记.md                 # 无 Frontmatter
├── 草稿/                      # 字符串 publish、私人附件
├── 模板/日记模板.md             # publish: false，含模板占位符
└── .obsidian/                 # 隐藏目录与隐藏笔记
```

笔记内使用标准相对引用（如 `` `![早晨](./照片%20早晨.svg)` ``、`` `[行程说明](./行程%20说明.pdf#page=1)` ``；共享图片使用 `../共享资料/共用%20图.svg` 或 `../../共享资料/共用%20图.svg`）。

| 源文件 / 设置 | 预期输出路径（相对于 `dist/`） |
| --- | --- |
| 首篇笔记（显式 `slug: "2026-10-28"`） | `posts/2026-10-28/index.html` |
| 首篇同目录图片与 PDF | `posts/2026-10-28/照片 早晨.svg`、`posts/2026-10-28/行程 说明.pdf` |
| 首篇共享图片 | `posts/2026-10-28/_attachments/共享资料/共用 图.svg` |
| 次篇笔记（未设 `slug`） | `posts/旅行记录/2026-10-29/2026-10-29/index.html` |
| 次篇局部附件 | `posts/旅行记录/2026-10-29/2026-10-29/附件/路线 图.svg` |
| 次篇共享图片 | `posts/旅行记录/2026-10-29/2026-10-29/_attachments/共享资料/共用 图.svg` |
| 私人笔记、模板、隐藏文件、原始 `.md`、未引用附件 | 不生成也不复制 |

- 未设置 `slug` 时，文章 ID 由相对于 `notesDir` 的完整路径逐段生成，URL 按路径段编码，磁盘附件保留原始中文与空格文件名。
- 共享文件会在每篇引用文章的输出目录下各自保留副本；单篇撤稿不会影响其他文章仍引用的副本。

## 2. 本地自动验收

使用 **Node.js 22（`>=22.22.0`）** 运行：

```sh
npm run test:content
```

也可单独运行混合 Vault 发布与撤稿用例：

```sh
node --test --test-name-pattern="mixed Vaults" tools/test/publication.test.mjs
```

手动分步验收时，可按以下四轮动作验证：
1. **初始发布**：仅两篇已发布笔记生成页面，图片、PDF、共享附件与文章互链均正确输出；归档按日期倒序。
2. **仅修改共享附件**：两篇正文不变，各自输出目录中的共享附件副本同步更新。
3. **单篇撤稿**：将首篇设为 `publish: false`，重新构建后其 HTML、独占附件、自身 `_attachments/` 副本及独有标签消失，次篇及其共享副本保留。
4. **清空全部文章**：删除或撤稿最后一篇后，剩余文章、标签与附件均被清除，仅保留首页、归档与关于页（构建不会回退到其他示例目录）。

## 3. 容器与线上验收

将 `Notes/` 复制到独立的测试目录，在独立的 Compose 测试项目中将 `/theme/src/content/posts` 只读挂载到该测试 Vault，并映射独立的 `./publisher-data:/data`：

```sh
docker compose run --rm publisher --build-only
```

1. 先检查 `publisher-data/dist/` 与 `publisher-data/published-notes.json` 是否符合上表预期。
2. 确认无误后，使用测试 Worker 配置执行干跑与真实发布：

```sh
docker compose run --rm publisher --dry-run
docker compose run --rm publisher
```

3. 通过站点访问两篇文章、同目录图片、PDF、共享图片与子目录图片。
4. 按上节第 2–4 步修改或撤稿并重新发布，确认已撤稿文章及其独占附件的线上 URL 返回 404，而未撤稿文章的共享附件副本仍可正常访问。
