# DSH ThreadMap 兼容补丁说明

## 兼容基线

| DSH 标签 | 提交 | 补丁 |
| --- | --- | --- |
| `dsh-v0.1.5-rc.1` | `183f08e9c6dde7e36cd2318eaee70b0da08fb35e` | `patches/dsh-0.1.5-rc.1-threadmap-hooks.patch` |
| `dsh-v0.1.6-alpha.1` | `0a15e36e7f82b6ed45af6fa9759f29b40dcd965d` | `patches/dsh-0.1.6-alpha.1-threadmap-hooks.patch` |
| `dsh-v0.1.6-alpha.2` | `ddefc45fbc7f8e46dd73185e68295696d1297887` | `patches/dsh-0.1.6-alpha.2-threadmap-hooks.patch` |
| `dsh-v0.1.7-alpha.2` | `00102833dfaee1da9f48a3a8eae9d34005a75218` | `patches/dsh-0.1.7-alpha.2-threadmap-hooks.patch` |
| `dsh-v0.2.2-rc.5` | `9c2670d3bce5275e0d1610272958121af87787bb` | `patches/dsh-0.2.2-rc.5-threadmap-hooks.patch` |
| `dsh-v0.2.3-alpha.4` | `da0d9842537f4ce472691d53ad9467eaa5a0b0a8` | `patches/dsh-0.2.3-alpha.4-threadmap-hooks.patch` |
| `dsh-v0.3.0-rc.1` | `bb6cdc38265d7e445b9ae6e18ff025cc918a9b87` | `patches/dsh-0.3.0-rc.1-threadmap-hooks.patch` |
| `dsh-v0.3.0-rc.2` | `3c8592f5417a5cb74e52832ac656260f3a3b58ee` | `patches/dsh-0.3.0-rc.1-threadmap-hooks.patch` |
| `dsh-v0.3.0-rc.3` | `181d6850adc0aee018af2e4d66def7f42f23e3be` | `patches/dsh-0.3.0-rc.1-threadmap-hooks.patch` |
| `dsh-v0.3.0-rc.4` | `22a53e17f6b4c38096bfa655da76c46f2f9887b3` | `patches/dsh-0.3.0-rc.1-threadmap-hooks.patch` |

按表为目标 DSH 版本选择补丁。管理器内置基线的补丁固定 SHA-256，以页面中登记的摘要为准。

DSH `0.1.7-alpha.2` 的扩展点与序列化器结构相较旧版发生变化，旧补丁不能直接应用；本版本使用独立适配补丁，包含 composer 路由、Workspace Session 投影、完成轮次分支动作与 DeepSeek 未完成工具调用恢复。

DSH `0.2.3-alpha.4` 的补丁只增加原生输入框目标会话解析和工作区列表投影。切换发送目标时，原生流程会为目标重新暂存附件。导出使用 DSH 右栏的官方标签入口，在插件内调用原生 fork。

DSH Desktop `0.2.2-rc.5` 使用同样的两个扩展点。从该版本源码重建 `ui-conversation` 和 `ui-workspace` 的客户端产物后，由 Desktop Profile 中的 ThreadMap 本地包禁用原条目，再注册同名客户端模块。替换条目复用已安装 Desktop 的 Host 模块。导出使用官方右栏标签和原生会话 `fork`。

本机部署使用 `scripts/install-dsh-desktop-threadmap.ps1`。传入当前的 `DeepSeek Harness.exe` 和已构建的 `desktop-overlay` 目录，其中包含 `threadmap` 和 `overrides`。脚本核对 Desktop 版本和 Host 入口，将完整本地包写入 `$DSH_HOME/local-packages`，再用 Desktop 自带的 `dsh` CLI 切换 `desktop` Profile。安装前备份 Profile，双模块加载配置校验失败时恢复旧配置。安装完成后从 Desktop 启动并检查右栏的 ThreadMap 入口。

Desktop `0.2.2-rc.5` 的「引用并分支」复用原生文本选择和引用卡片。引用卡片保留所选答复的 `turn/end` 序号，原生输入框发送时才创建子会话。启动请求只读取会话到根会话的成员索引，完整图谱随右栏面板加载。

Desktop `0.3.0-rc.1` 使用自身发行源码构建的两个客户端模块。目标会话的附件暂存失败时，原生输入框保留草稿和附件，重试同一份草稿会复用上一次创建的子会话。

Desktop `0.3.0-rc.1` 至 `0.3.0-rc.4` 的 `ui-conversation` 与 `ui-workspace` 源码相同，四个版本共用表中的源码补丁，客户端替换模块和安装包各自按目标版本构建。

Windows Desktop `0.3.0-rc.2` 至 `0.3.0-rc.4` 的 [独立 ZIP 构建和安装入口](packages/dsh-threadmap/DESKTOP.md) 会重建 ThreadMap 和两个替换模块，并在目标机器安装时绑定其本机 Host。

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

- 2026-12-19 从独立 ZIP 离线安装到 Windows Desktop `0.3.0-rc.4` 的隔离 Profile。用本机模型夹具在原生窗口验证输入框自动分支、祖先历史、左栏只显示根会话、废纸篓和恢复，以及导出为普通会话后带原历史继续对话。33 项插件测试通过。日常 Profile 已升级，客户端文件与隔离验收版本的 SHA-256 一致。
- 2026-12-17 从独立 ZIP 离线安装到 Windows Desktop `0.3.0-rc.3` 的隔离 Profile。在原生窗口验证追问分支、祖先历史、左栏根会话、废纸篓和恢复；使用同版本的独立 Host 和本机模型夹具验证历史引用与兄弟分支隔离、附件暂存失败重试、导出续聊。33 项插件测试通过。日常 Profile 已安装，客户端文件与隔离验收版本的 SHA-256 一致。
- 2026-12-14 在 Windows PowerShell 5.1 中，从独立 ZIP 离线安装 ThreadMap 到由原生 Desktop `0.3.0-rc.2` 初始化的隔离 Profile。使用带空格的 Desktop 路径验证 Host 绑定，在原生窗口验证追问分支、祖先历史、左栏根会话、废纸篓和恢复。故意禁用替换模块后，安装器恢复了原插件链接和 Profile 文件，随后通过 Desktop CLI 卸载。33 项插件测试通过。
- 2026-12-14 使用本机 Desktop `0.3.0-rc.2` 的独立 Profile 和本机模型夹具验证原生发送、左栏根会话投影、历史引用与兄弟分支隔离、附件暂存失败重试以及导出续聊。原生窗口验证短预览缓存和刷新、4,321 节点图谱的滚动缩放，以及请求取消。日常 Profile 已安装相同适配包，31 项插件测试通过。
- 2026-12-13 使用已安装的 Desktop `0.3.0-rc.1` Host、独立 Profile 和本机模型夹具验证原生自动分支、左栏仅显示根会话、历史引用与兄弟分支隔离、导出后续聊。故意中断目标会话的附件暂存后，草稿与附件保留，重试复用原子会话，图谱节点数只增加 1。日常 Desktop Profile 已安装相同适配包，通过 DSH 自带的版本兼容检查。
- 2026-12-12 在本机已安装的 Windows DSH Desktop `0.2.2-rc.5` 使用 DeepSeek-V4.1-Flash（High）验收。原生输入框发送后，图谱从 1 个节点变为 2 个，子节点回复 `LANTERN/DESKTOP-BRANCH`，左栏继续显示和高亮根会话。导出生成独立的普通会话，续聊得到 `LANTERN/DESKTOP-BRANCH/CONTINUED`。ThreadMap 测试 22 项通过。
- 将适配部署到 DSH 本地插件目录后，Desktop 重启恢复原图谱。从根会话再发一条消息，生成与已有分支同层的新节点。模型复述根会话的 `LANTERN` 和 `ROOT-READY`，新节点的聊天区只包含根会话和本次追问。在隔离 Profile 禁用其中一个替换条目，安装器的校验失败并恢复了旧插件依赖。
- 在已拥有第 2 轮答复的子会话中，选中继承自第 1 轮的答复片段并点击「引用并分支」。原生输入框显示第 1 轮来源，图谱在发送前仍有 3 个节点。发送后生成第 4 个节点，与原有子会话同层。DeepSeek-V4.1-Flash 回复 `LANTERN|1|ROOT-READY`，核对了继承轮次和兄弟分支隔离。
- 安装成员索引版本并冷启动 Desktop 后，在右栏关闭时验证左栏会话投影。进入根会话后，右栏按需恢复 4 个节点，重新打开引用分支可读到原回复。插件测试 24 项通过。
- DSH `0.2.3-alpha.4` 补丁通过发行源码的 `git apply --check`。使用 DSH 发布的 npm 运行时和按发行源码重建的两个 Web 客户端模块，在隔离浏览器里验证了原生输入框连续分支、兄弟路径隔离、上传文件转送、左栏只显示且高亮根会话，以及从右栏导出后在普通会话中续聊。空白根会话在导出后也仍显示。模型响应由本机测试服务提供。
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
