# ThreadMap for DSH

ThreadMap 将一个 DSH 基准对话组织成可分支、可回溯的一问一答树。

当前支持 DSH `0.1.5-rc.1`、`0.1.6-alpha.1`、`0.1.6-alpha.2`、`0.1.7-alpha.2`、`0.2.3-alpha.4`，以及 Desktop `0.2.2-rc.5`、`0.3.0-rc.1`、`0.3.0-rc.2` 和 `0.3.0-rc.3`。构建 DSH 时应用对应版本的扩展点补丁。ThreadMap 的数据、界面和交互逻辑都在插件中。

详见 [Windows Desktop 独立安装包的构建和安装说明](DESKTOP.md)。

## 当前能力

- 在右侧栏“开始”页提供 ThreadMap 入口。
- 每次从当前节点提问时创建独立子 Session，并继承祖先对话。
- 在已适配的 Desktop `0.2.2-rc.5` 及 `0.3.0-rc.1` 至 `0.3.0-rc.3` 中，选中一段已完成的历史答复，点「引用并分支」，再从原生输入框发送。新分支继承到该答复所在的轮次。移除引用卡片可恢复默认分支起点。
- 图谱节点只显示用户的原始问题。
- 提供焦点路径、全树和紧凑三种布局，并记住上次选择。
- 支持方向键导航、当前路径高亮和非当前分支折叠。
- 点击节点后，中间区域打开该节点对应的完整祖先对话。
- 左侧会话列表只显示图谱的基准对话入口。
- Desktop `0.2.2-rc.5`、Desktop `0.3.0-rc.1` 至 `0.3.0-rc.3` 和 DSH `0.2.3-alpha.4` 在 ThreadMap 右栏提供“导出为普通 DSH 对话”。较早的已适配版本在会话的原生分支动作位置提供导出。
- 导出期间显示处理中状态并阻止重复点击；刚导出的超长普通对话仅绘制视口附近内容，降低页面卡顿。
- 不属于 ThreadMap 的普通 DSH 对话保持原有行为。

## DSH 0.2.3-alpha.4

在 DSH 标签 `dsh-v0.2.3-alpha.4` 的源码根目录执行，使用 Node.js `^24.22.3 || >=26.13.1`。

```powershell
git apply --check D:/Projects/dsh-threadmap/patches/dsh-0.2.3-alpha.4-threadmap-hooks.patch
git apply D:/Projects/dsh-threadmap/patches/dsh-0.2.3-alpha.4-threadmap-hooks.patch
pnpm install --frozen-lockfile
pnpm run build
pnpm run dsh plugin --profile web add link:D:/Projects/dsh-threadmap/packages/dsh-threadmap
pnpm run dsh --profile web --no-open
```

打开会话右栏的「开始 → ThreadMap」，启用后用原生输入框发送。要导出某条路径，先在图谱选中已完成的节点，再点右栏的导出按钮。

## 开发状态

这是早期开发版本，当前构建已完成本地 `dsh web` 的三栏交互、布局切换、键盘导航、分支折叠、重启恢复与导出流程验收，但仍不建议用于重要会话。启动和验收统一使用 `dsh web`，不依赖项目外的启动脚本环境。
