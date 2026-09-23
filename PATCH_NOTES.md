# DSH ThreadMap 兼容补丁说明

## 兼容基线

| DSH 标签 | 提交 | 补丁 |
| --- | --- | --- |
| `dsh-v0.1.5-rc.1` | `183f08e9c6dde7e36cd2318eaee70b0da08fb35e` | `patches/dsh-0.1.5-rc.1-threadmap-hooks.patch` |
| `dsh-v0.1.6-alpha.1` | `0a15e36e7f82b6ed45af6fa9759f29b40dcd965d` | `patches/dsh-0.1.6-alpha.1-threadmap-hooks.patch` |
| `dsh-v0.1.6-alpha.2` | `ddefc45fbc7f8e46dd73185e68295696d1297887` | `patches/dsh-0.1.6-alpha.2-threadmap-hooks.patch` |
| `dsh-v0.1.7-alpha.2` | `00102833dfaee1da9f48a3a8eae9d34005a75218` | `patches/dsh-0.1.7-alpha.2-threadmap-hooks.patch` |

四个补丁只声明兼容各自的精确 DSH 版本，不应交叉应用。管理器会对补丁固定 SHA-256，以页面中当前登记的摘要为准。

DSH `0.1.7-alpha.2` 的扩展点与序列化器结构相较旧版发生变化，旧补丁不能直接应用；本版本使用独立适配补丁，包含 composer 路由、Workspace Session 投影、完成轮次分支动作与 DeepSeek 未完成工具调用恢复。

## 补丁提供的能力

1. `conversationSubmitTargets`：普通 composer 发送前可异步解析目标 Session；无人认领时仍发送到当前 Session，斜杠命令保持原行为。
   解析器返回尚未被页面保留的新 Session 时，输入中枢会在整次发送期间临时持有该 Session，避免 `resolved no binding` 竞态。
   在 DSH 0.1.6-alpha.2 中，输入中枢还会从目标解析开始一直持有来源 Session，直到目标消息发送完成，避免跳转释放旧页面时把 `session/prompt` 中止为 `gateway/cancelled`。
   ThreadMap 节点和导出分支的页面跳转统一经过 `uiWorkspace.openSession()`，不直接调用版本相关的 Session Controller 内部导航方法。
2. `workspaceSessionPresentation`：只改变左侧 Workspace 浏览器看到的 Session 列表和当前选择，不修改 Host 数据或导航状态。
3. `conversation.chat.branch-action`：按 Session 选择性替换已完成轮次的内置分支按钮；所有贡献都拒绝时，普通 DSH 的“在新对话中分支”完全保留。

补丁包含公共类型、生命周期管理、双语文档、Agent Note、生成目录与测试。

## 应用与检查

在精确的 DSH 基线上执行：

```powershell
git apply --check D:\Projects\dsh-threadmap\patches\dsh-0.1.6-alpha.2-threadmap-hooks.patch
git apply D:\Projects\dsh-threadmap\patches\dsh-0.1.6-alpha.2-threadmap-hooks.patch
```

应用后按 DSH 仓库约定安装依赖并执行完整 `pnpm run build`。alpha 版本的 Web 启动会同时检查 Host 与 Client 产物，仅构建 Host 不足以启动。实际安装和浏览器验收只使用受管实例的版本命令，不使用 `start-dsh-web.cmd`。

## 当前验证结果

- DSH `0.1.6-alpha.2` 完整受管构建通过，记录 248 个 Client 产物并安装隔离的 ThreadMap 插件快照。
- DSH `0.1.6-alpha.2` 工具调度器改用 `Symbol.for()`，避免重复加载模块时调度器键不一致导致 `Cannot read properties of undefined (reading 'prepare')`；DeepSeek Messages 序列化器会在后续用户消息到来时为历史中缺失结果的未完成工具调用补上失败结果，避免会话持续卡在 `DeepSeek Messages tool calls need immediate results`。本轮工具、Agent Loop 与 Messages 序列化聚焦回归：3 个文件、223 项通过。
- ThreadMap 插件测试：5 个文件、21 项通过；覆盖 Typert 双格式和 Workspace 公共导航入口，验证 strict codec 同时提供旧版 `schema` 和新版 `create()`，并禁止重新引入 `sessions.open()`。
- DSH 管理器测试：32 项通过；本地插件手动同步会刷新隔离快照，不再被未变化的目录签名错误短路。
- DSH `0.1.6-alpha.2` 会话编排聚焦回归：1 个文件、32 项通过；覆盖解析到未保留 Session 后持有 binding，以及导航释放来源页面时仍保持提交信号有效的完整生命周期。
- DSH `0.1.6-alpha.1` 会话编排聚焦回归：1 个文件、29 项通过。
- 2026-09-19 曾验证受管实例 `threadmap-alpha2` 的浏览器面板与节点导航；本轮重建后当前进程在 `127.0.0.1:3083` 运行，启动令牌交换返回 303、携带 Cookie 访问返回 HTTP 200（页面 HTML 32,767 字节）。受限环境无法完成浏览器视觉回归，面板显示与节点点击仍待人工复核。
- 插件 Host、Client、Remote 描述与浏览器包构建通过，`typert.host` 和 `typert.remote-client` 产物已生成。
- DSH `0.1.6-alpha.1` Host 构建及 `ui-chat`、`ui-conversation`、`ui-sidebar-right`、`ui-workspace`、`cordis-client-runner` TypeScript 检查通过。
- Agent Note、双语配对、文档预算、Client UI 国际化、Cordis 目录与公共 JSDoc 检查通过。
- 补丁在 alpha.1 与 alpha.2 精确基线上的 `git apply --check` 均通过；alpha.2 实例源码的反向应用检查通过，证明构建内容与登记补丁一致。
- DSH 管理器环境 `threadmap-alpha2` 已使用包含 ThreadMap 扩展与运行时修复的精确 alpha.2 补丁重建；alpha.1 补丁也已更新并登记，但其既有实例因补丁摘要变化需重建后才会恢复为当前状态。
- DSH `0.1.7-alpha.2`（`00102833dfaee1da9f48a3a8eae9d34005a75218`）补丁通过精确基线 `git apply --check`；管理器构建的 DSH Host/Client 通过，ThreadMap 插件 bundle 生成并由管理器同步，18 个 peer 依赖关联成功。实例 `threadmap-alpha2-017` 在 `127.0.0.1:3084` 运行，配置状态 `current`，受管理器访问入口凭据访问页面返回 HTTP 200；最终构建 SHA-256 为 `11F7E18A64F1FCC291AB82FAD7C57025530B21A87ED96B14A0394E851B9EF73C`。
- 插件兼容性检查覆盖 0.1.5-rc.1、0.1.6-alpha.1、0.1.6-alpha.2 与 0.1.7-alpha.2 的精确 Typert 生成；DSH 0.1.7-alpha.2 定向回归覆盖 tools、Messages 序列化、chat、conversation、sidebar、workspace 共 7 个测试文件、543 项通过。ThreadMap 测试 21 项通过，管理器测试 32 项通过。当前工作区默认 `.reference` 仍指向旧 DSH 类型，因此常规 `npm run build` 的完整 TypeScript 检查不能作为 0.1.7 插件源码检查；已用目标版生成 Typert 并成功 bundle，浏览器视觉回归未能完成。

插件目前完成 Host 存储、分叉登记、右栏入口、左栏投影和分支动作接入。当前自动化验收已覆盖新建目标 Session 的发送竞态；包含用户实际历史数据的完整三栏交互仍应继续做人工回归。
