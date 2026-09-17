# DSH ThreadMap 兼容补丁说明

## 兼容基线

| DSH 标签 | 提交 | 补丁 |
| --- | --- | --- |
| `dsh-v0.1.5-rc.1` | `183f08e9c6dde7e36cd2318eaee70b0da08fb35e` | `patches/dsh-0.1.5-rc.1-threadmap-hooks.patch` |
| `dsh-v0.1.6-alpha.1` | `0a15e36e7f82b6ed45af6fa9759f29b40dcd965d` | `patches/dsh-0.1.6-alpha.1-threadmap-hooks.patch` |

两个补丁只声明兼容各自的精确 DSH 版本，不应交叉应用。管理器会对补丁固定 SHA-256，以页面中当前登记的摘要为准。

## 补丁提供的能力

1. `conversationSubmitTargets`：普通 composer 发送前可异步解析目标 Session；无人认领时仍发送到当前 Session，斜杠命令保持原行为。
2. `workspaceSessionPresentation`：只改变左侧 Workspace 浏览器看到的 Session 列表和当前选择，不修改 Host 数据或导航状态。
3. `conversation.chat.branch-action`：按 Session 选择性替换已完成轮次的内置分支按钮；所有贡献都拒绝时，普通 DSH 的“在新对话中分支”完全保留。

补丁包含公共类型、生命周期管理、双语文档、Agent Note、生成目录与测试。

## 应用与检查

在精确的 DSH 基线上执行：

```powershell
git apply --check D:\Projects\dsh-threadmap\patches\dsh-0.1.6-alpha.1-threadmap-hooks.patch
git apply D:\Projects\dsh-threadmap\patches\dsh-0.1.6-alpha.1-threadmap-hooks.patch
```

应用后按 DSH 仓库约定安装依赖并执行完整 `pnpm run build`。alpha.1 的 Web 启动会同时检查 Host 与 Client 产物，仅构建 Host 不足以启动。实际安装和浏览器验收只使用 `dsh web`，不使用 `start-dsh-web.cmd`。

## 当前验证结果

- DSH `0.1.6-alpha.1` 扩展点聚焦回归：6 个文件、231 项通过。
- ThreadMap 插件领域与投影测试：2 个文件、7 项通过。
- 插件 Host、Client、Remote 描述与浏览器包构建通过，`typert.host` 和 `typert.remote-client` 产物已生成。
- DSH `0.1.6-alpha.1` Host 构建及 `ui-chat`、`ui-conversation`、`ui-sidebar-right`、`ui-workspace`、`cordis-client-runner` TypeScript 检查通过。
- Agent Note、双语配对、文档预算、Client UI 国际化、Cordis 目录与公共 JSDoc 检查通过。
- `git diff --check`、生成目录、公共 JSDoc、依赖边界、Client UI 国际化与 UTF-8 无 BOM 检查通过。
- 补丁反向应用检查通过，证明导出内容与当前实现一致。
- DSH 管理器环境 `threadmap-alpha1` 已从精确提交干净克隆、校验补丁摘要、应用补丁、执行完整构建并安装隔离的 ThreadMap 插件快照。
- 受管实例在 `127.0.0.1:3082` 保持运行；浏览器已通过 token 进入实际页面，插件列表确认 `threadmap / thread-map` 为“运行中、已启用”，页面控制台无警告或错误。

插件目前完成 Host 存储、分叉登记、右栏入口、左栏投影和分支动作接入。空白 Profile 下尚无既有会话，因此本轮真实页面验收覆盖启动、模块装载与插件激活状态；包含历史会话的三栏业务流仍需在实际会话数据下继续验收。
