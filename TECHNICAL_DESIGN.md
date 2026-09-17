# DSH ThreadMap 技术方案

状态：阶段 A、B 已完成；阶段 C 已完成服务启动与模块装载验证，待真实浏览器交互验收  
目标版本：DSH `0.1.5-rc.1`  
官方源码基线：`dsh-v0.1.5-rc.1` / `183f08e9c6dde7e36cd2318eaee70b0da08fb35e`

## 1. 结论

推荐采用“插件主体 + DSH 最小通用扩展点”的结构，不复制或替换 DSH 的完整输入框、聊天视图和左侧工作区浏览器。

ThreadMap 的每个已提交节点在 `0.1.5-rc.1` 上映射为一个 DSH fork Session：

- 子 Session 继承父节点的完整问答历史。
- 子 Session 自有事件只包含 fork 标记和本轮新增问答。
- 打开子 Session 时，DSH 原生中间区域自然显示从根到当前节点的祖先链。
- 图谱成员只保存用户提交时的原始问题，作为不可编辑的节点文案；不保存独立标题、摘要或回答副本。

这条路线最大程度复用 DSH 已有的模型调用、工具、附件、队列、Steer、错误恢复、会话恢复和聊天渲染能力。

## 2. 已有公开能力

### 2.1 右侧栏图谱

可以完全通过现有插件接口实现：

- `SidebarRightTabRegistry.register()` 注册 `threadmap` 类型。
- `guide` 声明在“开始”页显示“启用/打开对话图谱”。
- `ctx.sidebarRight.openTab('threadmap')` 打开正式右栏标签页。
- 图谱正文注册到 keyed `sidebar.right.pane.tab` seat。

源码依据：

- `.reference/deepseek-harness/packages/client/ui-sidebar-right/src/client/tab-registry.ts:242`
- `.reference/deepseek-harness/packages/client/ui-sidebar-right/src/client/service.ts:257`

### 2.2 会话 fork 与打开

客户端已有：

```ts
ctx.sessions.fork({ sessionId, atSeq, increaseTitle })
ctx.sessions.open(childSessionId)
```

fork 边界会校验为完整轮次结尾，正好符合“一问一答一个不可变节点”。

源码依据：

- `.reference/deepseek-harness/packages/api/session-controller/src/client/contract/sessions.ts:97`
- `.reference/deepseek-harness/packages/api/session-controller/src/client/sessions/service.ts:428`
- `.reference/deepseek-harness/packages/core/session/src/index.ts:1182`

### 2.3 原生祖先历史展示

DSH fork Session 在内存中带有继承前缀，并记录精确的 `inheritedEventCount`。打开对应 Session 后，现有 Chat View 会展示其继承历史和当前轮，不需要 ThreadMap 复制中间聊天界面。

源码依据：

- `.reference/deepseek-harness/packages/core/session/src/types.ts:108`
- `.reference/deepseek-harness/packages/core/session/src/index.ts:645`

## 3. `0.1.5-rc.1` 上游缺少、兼容补丁已实现的三个扩展点

### 3.1 发送目标解析器

当前普通输入最终直接进入 `InputHub.private sink()`，随后调用当前 Session 的 `conversation.sendSession()`。外部插件没有发送前重定向目标的公开接口。

源码依据：

- `.reference/deepseek-harness/packages/client/ui-conversation/src/client/input/hub.ts:178`
- `.reference/deepseek-harness/packages/client/ui-conversation/src/client/input/hub.ts:186`

ThreadMap 需要一个通用、非 ThreadMap 专用的注册表：

```ts
interface ConversationSubmitRouteRequest {
  sourceSessionId: SessionId
  text: string
  mode: InputSubmitMode
}

interface ConversationSubmitRouteResult {
  targetSessionId: SessionId
}
```

默认解析结果仍是当前 Session。ThreadMap 只在来源 Session 属于已启用图谱时介入：

1. 读取当前节点对应 Session 的最后一个完整 `turn/end`。
2. 由 Host 事务创建 fork Session 并写入 ThreadMap 成员关系。
3. 返回新 Session id。
4. DSH 原有发送链继续负责附件序列化、本地回显、实际 prompt、错误恢复和草稿恢复。
5. 发送成功后打开子 Session，并保持右栏 ThreadMap 标签页。

路由点必须位于附件序列化和 `beginSubmission` 之前，避免本地回显先出现在父节点。

### 3.2 左侧会话呈现解析器

当前 `sessionVisible()` 只按 `origin === 'subagent'`、归档状态和空会话状态判断，普通 fork 一律作为顶层行出现；当前 Session 也直接用于行选中。

源码依据：

- `.reference/deepseek-harness/packages/client/ui-workspace/src/client/tree.ts:145`

需要一个通用的会话呈现扩展点：

```ts
interface SessionPresentation {
  visible: boolean
  selectionAlias?: SessionId
}
```

ThreadMap 的解析规则：

- 根 Session：`visible = true`。
- 内部成员 Session：`visible = false`。
- 当前 Session 是内部成员时：`selectionAlias = rootSessionId`，所以左侧仍高亮根入口。
- 不属于 ThreadMap 的普通 fork：沿用默认呈现，完全不受影响。
- 搜索结果、分组列表、平铺列表和最近会话入口使用同一解析器，避免内部 Session 从其他入口泄漏。

不采用“自动归档内部 Session”的变通方案，因为 DSH 会在当前 Session 被归档时清除选择；归档也表达了错误的产品语义。

### 3.3 原生分支动作解析器

当前聊天尾部把分支图标、固定本地化文案和 `forkAt()` 回调写在内建组件中。现有扩展 seat 只能在动作行追加按钮，不能替换这个动作的名称和语义。

源码依据：

- `.reference/deepseek-harness/packages/client/ui-chat/src/client/chat/TurnTailNodeView.tsx:48`
- `.reference/deepseek-harness/packages/client/ui-chat/src/client/chat/MessageIconActions.tsx:92`
- `.reference/deepseek-harness/packages/client/ui-chat/src/client/locale.ts:71`

需要一个动作解析器，默认返回现有“在新对话中分支”。ThreadMap 模式返回：

```text
label: 导出为普通 DSH 对话
action: 使用原生 fork，但不写入 ThreadMap 成员关系
```

导出的 Session 因没有成员标记，会正常出现在左侧列表中。

## 4. ThreadMap 插件组成

```text
dsh-threadmap
├─ host
│  ├─ ThreadMapService
│  ├─ ThreadMapRemoteApi
│  ├─ ThreadMapRepository
│  └─ forkAndAttach transaction
├─ client
│  ├─ ThreadMapStore
│  ├─ ThreadMapRightTab
│  ├─ GuideEntry
│  ├─ submit route contribution
│  ├─ session presentation contribution
│  └─ branch action contribution
├─ shared
│  ├─ schemas
│  └─ remote contracts
└─ tests
```

### 4.1 Host 服务

Host 负责持久化和一致性：

- 启用某个根 Session 的 ThreadMap。
- 查询 map、根 Session 和成员关系。
- `forkAndAttach(parentSessionId, atSeq)`：创建子 Session 后登记成员关系；成员登记失败时不会发布图谱节点，但当前原型可能留下一个不属于图谱的普通孤立 Session，正式版需加入补偿清理或事务边界。
- 从普通 Session 导入已有历史。
- 软删除或恢复节点子树。
- 保证一个内部 Session 只属于一个 ThreadMap。

### 4.2 Client 服务

Client 负责交互和投影：

- 把 Host 返回的成员关系投影成树。
- 直接读取成员关系中随提交写入的用户原始问题。
- 管理当前节点和图谱视口。
- 点击节点后打开对应 Session。
- Session 切换后重新打开/聚焦 `threadmap` 右栏标签页。
- 为发送目标、左侧呈现和分支动作提供插件贡献。

## 5. 数据模型

图谱节点不复制问答内容：

```text
ThreadMapRecord
├─ id
├─ rootSessionId
├─ createdAt
└─ deletedAt?

ThreadMapMember
├─ mapId
├─ sessionId
├─ parentSessionId?
├─ question
├─ turnEndSeq
└─ deletedAt?
```

图谱显示文本按以下方式读取：

```text
member.question
  → 用户提交时的原始问题文本
  → 作为不可编辑的节点文案
```

AI 回答、工具调用和过程事件只存在于 DSH Session 日志中。ThreadMap 不保存第二份回答内容。

## 6. 节点创建时序

```text
用户点击父节点 P
  → 打开 P 对应 Session
  → 中间区显示其继承的祖先历史
  → 用户在原生编辑器发送问题 Q
  → submit route 识别 P 属于 ThreadMap
  → Host forkAndAttach(P, P.turnEndSeq)
  → 创建内部 Session C 并登记 P → C
  → 原生发送链把 Q 发送到 C
  → Client 打开 C
  → 图谱出现只显示 Q 的节点并高亮 P → C 路径
```

失败规则：

- fork 或成员登记失败：不发送，原生草稿恢复，父节点不变。
- prompt admission 失败：保留已创建但失败的内部 Session，允许从中间区重试；不覆盖父节点。
- 刷新页面：Host 成员索引和 Session 日志共同重建图谱。

## 7. 已有对话迁移

### 7.1 空会话

第一轮先写入根 Session，完成后登记为根节点。第二轮开始，每次发送前 fork。

### 7.2 已有 N 轮对话

按每个 `turn/end` 边界创建只读节点 Session：

- 原会话继续作为左侧唯一根入口和 ThreadMap 身份入口。
- 第 1 轮前缀 Session 是图谱根节点。
- 第 2…N 轮依次形成线性父子链。
- 当前节点指向第 N 轮节点 Session。
- 中间区实际打开节点 Session，左侧通过 `selectionAlias` 高亮原会话根入口。

迁移必须幂等；中断后重试不能创建重复节点。

## 8. 存储复杂度与正式版本路线

`0.1.5-rc.1` 的 native fork 会把父 Session 前缀作为 child seed，并在发布时通过 `appendUnstoredSuffix()` 把完整 seed 写入 child 的持久化日志。因此“一节点一 fork Session”在长线性链上会产生近似 O(n²) 的事件存储。

源码依据：

- `.reference/deepseek-harness/packages/core/session/src/index.ts:1201`
- `.reference/deepseek-harness/packages/core/agent-loop/src/index.ts:749`
- `.reference/deepseek-harness/packages/core/agent-loop/src/index.ts:751`

分阶段处理：

1. 最小原型：使用 native fork，重点验证完整交互闭环；设置节点数量提示，不宣称适合超长会话。
2. 可用版本：增加存储量、节点数和迁移耗时指标，验证真实负载。
3. 正式版本：推动 DSH Session persistence 支持“父 Session + cut + 自有增量”的引用式 fork，恢复时组装共享祖先事件；ThreadMap 数据模型无需变化。

不在插件内另造一套 LLM 对话日志，因为那会重复实现 DSH 的工具事件、附件、队列、Steer、compaction 和恢复逻辑。

## 9. 兼容性策略

- 插件声明兼容 `@deepseek-ai/dsh` / UI packages `0.1.5-rc.1`。
- 启动时检查三个扩展点是否存在；缺失时不进行 DOM monkey patch，而是在图谱入口说明版本不兼容。
- 右栏只使用公开的 tab registry 和 slot，不使用生成 CSS 类名。
- `.reference/deepseek-harness` 仅作源码证据，不进入插件发布包，并已加入 `.gitignore`。
- 运行、安装和验收统一使用 `dsh web`。

## 10. 实施拆分

### 阶段 A：兼容扩展点

1. [x] 加入 `conversationSubmitTargets` registry 与发送路由测试。
2. [x] 加入 `workspaceSessionPresentation` registry，并覆盖分组、平铺、搜索和当前选择。
3. [x] 加入 `conversation.chat.branch-action` replacement slot 与默认回退测试。
4. [x] 更新双语契约、实现记录和生成的 Client slot catalog。
5. [x] 导出与 DSH `0.1.5-rc.1` 对齐的可维护源码补丁。

### 阶段 B：插件骨架

1. [x] 建立 host/client/shared 包结构。
2. [x] 完成配置、远程协议、持久化 schema 和版本检查。
3. [x] 注册右栏 `threadmap` tab 与 Guide 入口。

### 阶段 C：核心闭环

1. [x] 启用空会话 ThreadMap；根 Session 只作为基准入口，第一问创建独立子 Session。
2. [x] 自动 fork、发送、打开子 Session。
3. [x] 图谱渲染原始问题，点击节点切换 Session。
4. [x] 左侧只显示根入口并保持根入口高亮。
5. [x] ThreadMap Session 中显示“导出为普通 DSH 对话”，普通 Session 保留原生分支动作。
6. [ ] 在真实 `dsh web` 环境验证完整时序与视觉表现。
   - [x] 隔离 Profile 启动、首页 HTTP 200、Client 清单与插件包路由验证。
   - [ ] 浏览器内启用、分叉、节点切换、左栏投影与导出动作验证。

### 阶段 D：迁移与删除

1. 已有 N 轮对话线性迁移。
2. 非根节点子树软删除与恢复。
3. 页面刷新和进程重启恢复。

### 阶段 E：验收

1. 单元测试和集成测试。
2. 使用 `dsh web` 启动真实 `0.1.5-rc.1` Profile。
3. 在浏览器中验证左、中、右三栏闭环、普通 DSH fork 不受影响、重启恢复。

## 11. 不采用的方案

- 复制整个 DSH 输入框：会丢失附件、命令、模型选择、Queue/Steer 和后续兼容性。
- 替换整个 `sidebar.workspaces`：会复制工作区、搜索、归档、排序、拖拽等大量内建行为。
- 根据 `geFEbW_guide` 等生成类名注入 DOM：版本变化后不可维护。
- 把内部 Session 自动归档：归档当前 Session 会触发清除选择，且语义错误。
- 仅用浏览器 `localStorage` 保存图谱成员关系：无法保证 Host 一致性、跨页面恢复和 fork 事务完整性。
