# ThreadMap 环境管理器

ThreadMap 将 DeepSeek Harness 对话组织成可分支、可回溯、可导航的问答树。本仓库同时包含 ThreadMap 插件、针对精确 DSH 版本的补丁，以及可以隔离管理多个 DSH 版本和插件组合的本地环境管理器。

## 快速开始

需要 Git，以及 Node.js `^22.19.0` 或 `>=24.0.0`；不支持 Node.js 23。

```powershell
git clone <你的仓库或 Fork 地址> dsh-threadmap
cd dsh-threadmap
npm install
npm.cmd run manager
```

Windows 可以直接运行 `start-manager.cmd`，管理器会自动打开 `http://127.0.0.1:3091/`。macOS 或 Linux 运行 `npm run manager` 后手动打开该地址。

首次启动会在 `.runtime/environment-manager/` 创建本机状态。在“源码与扩展目录”下载官方 DSH Tag，然后使用对应的内置 ThreadMap 补丁和插件创建隔离实例。仓库包含预构建的 ThreadMap 资源，新 Clone 无需先单独编译插件。设置页面支持项目相对路径、管理数据相对路径和绝对路径。

## 内置能力

- 精确 DSH 源码基线和不可静默变化的补丁摘要。
- `patches/` 中随仓库提供的多个 DSH 版本 ThreadMap 补丁。
- 每个实例隔离源码、`DSH_HOME`、插件、端口、日志和进程。
- 新 DSH 版本批量继承插件，并以“待验证”状态进行测试。
- npm、Git、本地插件来源，以及插件封面和截图画廊。
- 可移动路径编码和跨电脑便携副本。
- 在浏览器设置页面管理默认值、项目路径、兼容策略和官方仓库。

环境管理器的详细文档见[中文说明](packages/dsh-environment-manager/README.zh.md)和[英文说明](packages/dsh-environment-manager/README.md)。

## 开发验证

```powershell
npm.cmd run manager:test
```

环境管理器只使用 Node.js 内置模块，不需要单独构建前端。机器状态、下载源码、源码映射和增量编译缓存不会提交到 Git；仓库会保留新 Clone 直接装配实例所需的 ThreadMap 运行文件。

## 许可证

MIT，详见 [LICENSE](LICENSE)。
