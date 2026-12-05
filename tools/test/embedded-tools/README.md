# 嵌入式工具：分阶段验证脚本说明

本目录包含嵌入式 HTML 工具开发过程中的分阶段复现与验证脚本（仅供开发维护使用，不进入作者源码包或 Publisher 镜像）：

- **阶段 A**：早期隔离沙箱与路由实验（记录见[阶段 A 记录](../validation-docs/embedded-tools-phase-a-2026-11-03.md)）。
- **阶段 B**：接入实际 Markdown 编译与开发预览检查（记录见[阶段 B 记录](../validation-docs/embedded-tools-phase-b-2026-11-03.md)）。
- **阶段 C**：Publisher `build-only` 构建、导出及双浏览器本地验收（记录见[阶段 C 记录](../validation-docs/embedded-tools-phase-c-2026-11-03.md)）。
- **阶段 D**：NAS 容器只读挂载与线上 Worker 探测（记录见[阶段 D 记录](../validation-docs/embedded-tools-phase-d-2026-11-03.md)）。

## 环境要求

- **Node.js 22（`>=22.22.0`）**，依赖已在根目录 `package-lock.json` 中锁定。
- 浏览器脚本直接使用已安装的 Playwright 库与对应版本浏览器（可通过 `PLAYWRIGHT_MODULE_PATH` 指定库路径，`PLAYWRIGHT_CHANNEL` 指定 Chrome 频道）。

## 常用复现命令

### 阶段 B：编译接入验证

```powershell
node tools/test/embedded-tools/phase-b.mjs --sample examples/posts/en/tools/2048.html
```

在临时主题中写入测试 Markdown，分别以 `/` 和 `/blog/` 执行构建，并启动 `astro dev` 验证 HTML MIME 类型、未引用资源过滤、JSON 导入导出及开发热更新。结果与截图保存在 `.astro/embedded-tools-phase-b/`。

### 阶段 C：本地打包与浏览器验收

```powershell
node tools/test/embedded-tools/phase-c.mjs --sample examples/posts/en/tools/2048.html
```

执行多轮 Publisher `build-only`（涵盖根路径、`base` 子目录、工具更新、撤稿与包导出），并使用本地 Wrangler 与浏览器脚本检验，输出保留在 `.astro/embedded-tools-phase-c/run-*`（可加 `--skip-browser` 仅运行构建与导出部分）。

如需针对某次输出单独重跑浏览器检查：

```powershell
# 将 run-XXXXXX 替换为实际目录名，在另一个终端运行浏览器脚本
node node_modules/wrangler/bin/wrangler.js dev --config .astro/embedded-tools-phase-c/run-XXXXXX/wrangler-initial.json --local --ip 127.0.0.1 --port 18866 --inspector-port 19366
node tools/test/embedded-tools/phase-c-browser.mjs --manifest .astro/embedded-tools-phase-c/run-XXXXXX/manifest.json --url http://127.0.0.1:18866 --engine chromium
node tools/test/embedded-tools/phase-c-browser.mjs --manifest .astro/embedded-tools-phase-c/run-XXXXXX/manifest.json --url http://127.0.0.1:18866 --engine webkit
```

### 阶段 A 隔离实验与诊断工具

```powershell
# 生成阶段 A 隔离副本并启动本地 Wrangler
node tools/test/embedded-tools/prepare.mjs --sample tools/test/embedded-tools/fixtures/2048.html
node tools/test/embedded-tools/routing.mjs --action inspect
$fixture = Get-Content .astro/embedded-tools-phase-a/manifest.json -Raw | ConvertFrom-Json
node node_modules/wrangler/bin/wrangler.js dev --config $fixture.cloudConfig --local --ip 127.0.0.1 --port 18865 --inspector-port 19365 --persist-to (Join-Path $fixture.run 'wrangler-state')
```

在另一个终端执行路由与浏览器脚本：

```powershell
node tools/test/embedded-tools/routing.mjs --url http://127.0.0.1:18865 --label local --phase initial
node tools/test/embedded-tools/browser.mjs --url http://127.0.0.1:18865 --label local --base /
node tools/test/embedded-tools/browser.mjs --url http://127.0.0.1:18865 --label local --base /blog/ --engines chromium
```

专项诊断（WebKit 长页对比与触屏手势诊断）可使用 `webkit-diagnostic.mjs` 与 `touch-diagnostic.mjs`。

### 阶段 D：NAS 与线上探测（需自备私有会话文件）

```powershell
node tools/test/embedded-tools/phase-d.mjs --session .astro/embedded-tools-phase-d/session.json --phase initial --action inspect
node tools/test/embedded-tools/phase-d.mjs --session .astro/embedded-tools-phase-d/session.json --phase initial --action probe --url https://your-configured-host.example
```

- `--phase` 可选 `initial`、`update`、`withdraw`、`removed`。
- 探测仅读取部署状态与线上入口，不自动修改源文件或执行部署；`phase-d-browser.mjs` 与 `phase-d-nas-check.mjs` 分别用于标准 Chrome 线上交互复查与容器内只读挂载核对。

### 临时 Worker 云端实验（显式执行）

`cloud.mjs` 用于在 Cloudflare 创建/更新/清理独立临时测试 Worker（不影响博客根目录 `wrangler.json`），不纳入常规 npm 测试：

```powershell
node tools/test/embedded-tools/cloud.mjs names
node tools/test/embedded-tools/cloud.mjs deploy initial
# ... 执行 routing.mjs / browser.mjs 校验，实验结束后务必清理：
node tools/test/embedded-tools/cloud.mjs cleanup
```

### 工具下载包独立校验

`package-integration.mjs` 与 `package-browser.ps1` 运行后，可使用 Python 标准库脚本解压并验证下载归档的完整性，再用 `extracted-browser.js` 验证运行：

```sh
python tools/test/embedded-tools/verify-downloads.py
```
