# 与 GitFlow Studio 方案的偏离说明（A0）

依据：《GitFlow_Studio_插件开发技术方案_V1.0.docx》。本插件以“渐进扩展、不重写”为原则，以下偏离均为有意决策，需保持记录。

| 编号 | 方案要求 | 本插件实现 | 理由 | 后续 |
|---|---|---|---|---|
| D1 | TypeScript + pnpm Monorepo + 构建 | 单包纯 JavaScript，无构建步骤，JSDoc 注释 | 保持 git 直接安装、无需构建；降低迁移成本 | 若必须 TS，另立迁移阶段 |
| D2 | Monaco DiffEditor | 自绘 unified/side diff + 轻量语法高亮 | 避免 Monaco 体积与客户端加载/CSP 风险 | 若 DSH 提供编辑器再评估 |
| D3 | Remote Workspace Agent（P5） | 仅本地仓库 + 远程 origin | 远程执行需要 Agent 端能力，规模独立 | 单独立项 |
| D4 | 响应 `{ success, data, error, requestId }` | `{ ok, value, requestId }` / `{ ok:false, requestId, error }` | 继承既有契约，减少回归 | 客户端层做映射即可 |
| D5 | 仓库注册 + repositoryId | A1 起支持注册表 + 会话级活动仓库覆盖（repositoryId/path） | 兼容“会话 cwd 即仓库”的既有行为 | 后续可升级为显式 repositoryId 全链路 |
| D6 | 插件命名 GitFlow Studio | 包名/id 仍为 `dsh-git-dock`，界面可呈现品牌名 | 避免破坏已发布安装与用户配置 | 发布策略确定后再改名 |
| D7 | 文件监听 300ms 防抖 + 3–5s 轮询 | 12s 轮询 + 窗口 focus + 应用内事件 | 降低大仓库开销；功能上满足刷新需求 | A2/A5 可调低频率或引入 watch |
| D8 | 单元测试工具链 | 真实临时仓库集成烟测（150+ 断言） | 无构建 + 零依赖，覆盖核心路径 | A7 补 `node:test` 单元测试 |
| D9 | Diff 使用 Monaco | 自绘 diff 支持按行选择并配合 `git apply --cached` 实现部分暂存 | 部分暂存需要 hunk/行级语义，Monaco 仍需自建 patch 逻辑 | 若后续引入编辑器，patch 生成保持在本插件 |
| D10 | 右侧栏 tab 通过 `ctx.inject` 延迟注册 | 声明 `inject` 后直读 + `ctx.inject` + 退避重试三条路径注册 tab 类型 | DSH 0.3 中 `sidebarRightTabs` 可能晚于插件 apply 出现；单一路径曾在升级后静默失败 | 保留重试；若 0.3 提供就绪事件可简化 |

所有偏离不影响方案的功能目标（P1–P3 日常 Git 工作流），只影响实现形态与交付工具链。

## 兼容性记录（DSH 0.3.0-rc.1 / 0.3.0-rc.4 / 0.4.0-rc.1）

- 运行版本先后为 0.3.0-rc.1、0.3.0-rc.4 与 0.4.0-rc.1；`engines.dsh` 现为 `^0.4.0-rc.1`
  （0.1.2 起）。0.4.0-rc.1 升级后曾因旧的 `^0.3.0-rc.1` 被插件管理器判定不兼容而整包跳过
  （`Plugin dsh-git-dock@0.1.1 is incompatible with dsh 0.4.0-rc.1: requirements {"engines.dsh":"^0.3.0-rc.1"}`），
  表现为底部 chip、分支面板与「Git 变更」页签全部无入口；更新声明后插件立即重新组合并恢复。
- 0.4 升级指南核对（v0.3.0-rc.4 → v0.4.0-alpha.1/2/3）：插件不使用 `ctx.agentLoop.create`
  （仅 `agents.get` + `followup`）、不注入 `timer`（未用到 `std:timer`）、不使用关联服务键
  （`connection:authentication` 等）、不监听 `ctx.on` 的布尔 `prepend`、不依赖 transcript 宽度变量
  或 `session/search`，因此无需代码改动；`llm` 类型映射条目导入是类型层要求，纯 JS 插件不受影响。
- 0.4.0-rc.1 实测：Host 路由（未授权探测 401）、`git_branch` 工具出现在工具表、
  `conversation.composer.dock` 的 `git-dock`、`shell.overlay` 的 `git-dock-panel/merge/base/preview`、
  `sidebar.right.pane.tab` 的 `dsh-git-dock:changes` 均 active；`sidebarRightTabs` 仍提供 tab 类型注册。
- 客户端运行在 React 19：仅使用 `createElement` / 标准 hooks / `ref` as prop，无移除 API。
- Host 路由增加 `auth: 'required'`，并复用 0.3+ 传入的已鉴权 Peer；原有 `connection` 信任围栏保留为兜底。
- 实测通过：`webServer.register`（未授权探测返回 401 而非 404）、`tools.register`（`git_branch` 出现在工具表）、
  `sessions.get`、`workingDirectory.get`、`agents.get`/`followup`、`agentDefaultModel.currentSelection`、
  `llm.listProviders`/`listModels`/`stream`。
- 客户端 Slot 实测：`conversation.composer.dock` 的 `git-dock` 与 `shell.overlay` 各面板在位，右侧栏 tab 类型注册成功（`sidebarRight.openTab` 可用）；
  guide 卡片未列出扩展优先级（`priority: 'extension'`）类型，因此入口以底部 chip 与页签为准。
- 回归：`node test/smoke.mjs` 全量通过（Host 行为，含扫描/缓存与工具栏合并、冲突动作背后的接口）；无头渲染夹具全部组件通过。
