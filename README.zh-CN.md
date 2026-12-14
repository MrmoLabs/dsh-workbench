# DSH 多实例工作台

这是一个用于维护 DeepSeek Harness（DSH）版本、补丁、插件和多实例运行的本地工作台，内置 ThreadMap 插件作为首个核心扩展。ThreadMap 将 DSH 对话组织成可分支、可回溯、可导航的问答树；工作台也可以继续登记其他 DSH 插件和版本组合。

[English](README.md) · [环境管理器完整说明](packages/dsh-environment-manager/README.zh.md) · [贡献指南](CONTRIBUTING.md)

已有 DSH Desktop `0.3.0-rc.2` 的用户可以直接使用 [ThreadMap Windows 安装包](packages/dsh-threadmap/DESKTOP.md)。

## 为什么有这个项目

ThreadMap 依赖 DSH 提供的会话投影、分支操作和右侧面板扩展点，而不同 DSH 版本的接口并不完全相同。本项目把“精确 DSH 源码 + 对应补丁 + ThreadMap 插件 + 独立运行数据”作为一个可复现组合管理，避免覆盖全局 `dsh`，也避免升级时破坏仍可工作的旧实例。

## 主要能力

- 同时启动同版本或不同版本的 DSH Web 与 DSH Desktop，每个实例隔离源码、`DSH_HOME`、Profile、插件、端口、日志和进程。
- 内置 ThreadMap 专属 DSH 版本、精确 Commit、补丁文件和固定 SHA-256。
- 新 DSH 版本可以一次继承上一版本的插件兼容清单，并先标记为“待验证”；补丁仍必须按精确版本维护。
- 插件支持 npm、Git 仓库和本地源码目录，可上传截图、设置封面并浏览图片画廊。
- “源码与扩展目录”提供插件、源码版本、补丁和缓存的快捷入口；保存插件后不会跳到无关页面。
- 设置页面集中管理默认 Profile、起始端口、插件继承策略、官方仓库和项目路径。
- 路径支持项目相对、管理数据相对和绝对三种模式，页面会显示最终解析位置。
- 支持生成便携副本，把项目、配置、插件媒体和用户数据移动到另一台电脑后重建机器相关内容。
- 仓库保留 ThreadMap 必需的预构建运行文件，新 Clone 可以直接装配实例。

## 内置 ThreadMap 基线

| DSH 版本 | 源码基线 | ThreadMap 补丁 |
| --- | --- | --- |
| `0.1.5-rc.1` | `183f08e9c6dde7e36cd2318eaee70b0da08fb35e` | `patches/dsh-0.1.5-rc.1-threadmap-hooks.patch` |
| `0.1.6-alpha.1` | `0a15e36e7f82b6ed45af6fa9759f29b40dcd965d` | `patches/dsh-0.1.6-alpha.1-threadmap-hooks.patch` |
| `0.1.6-alpha.2` | `ddefc45fbc7f8e46dd73185e68295696d1297887` | `patches/dsh-0.1.6-alpha.2-threadmap-hooks.patch` |
| `0.1.7-alpha.2` | `00102833dfaee1da9f48a3a8eae9d34005a75218` | `patches/dsh-0.1.7-alpha.2-threadmap-hooks.patch` |

版本和补丁是一一对应的。不要因为补丁能勉强应用，就把它声明为兼容另一个 DSH 版本；应在目标 Commit 的干净源码上重新生成并验证。

## 快速开始

需要：

- Git
- Node.js `^22.19.0` 或 `>=24.0.0`；不支持 Node.js 23

```powershell
git clone https://github.com/MrmoLabs/dsh-workbench.git dsh-workbench
cd dsh-workbench
npm.cmd run manager
```

Windows 也可以直接运行 `start-manager.cmd`。管理器默认打开 `http://127.0.0.1:3091/`；macOS 或 Linux 运行 `npm run manager` 后手动访问该地址。

环境管理器只使用 Node.js 内置模块，因此首次启动不要求先安装项目依赖。它会在 `.runtime/environment-manager/` 创建本机状态。推荐操作顺序：

1. 打开“源码与扩展目录”，检查并下载所需的官方 DSH Tag。
2. 对新版本使用“继承 / 确认插件”，批量建立待验证兼容关系。
3. 新建实例，选择运行类型、DSH 版本、对应补丁和端口。Web 和已适配的 Desktop 实例可以预选 ThreadMap 等插件。
4. 构建并启动实例。从实例卡片打开 Web，或直接启动本机 Desktop 窗口。Desktop 的构建与并行验证流程见 [环境管理器说明](packages/dsh-environment-manager/README.zh.md#并行验证-desktop)。
5. 实际验证插件后，将兼容状态从“待验证”确认成“已验证”。

## 设置与路径

设置页可以管理：

- 新实例默认 Profile 和起始端口；
- 新 DSH 版本的插件继承策略；
- 亮色或深色主题；
- 官方 DSH Git 仓库与 Tag 前缀；
- 补丁、本地插件、便携副本和共享 pnpm Store 路径。

路径模式：

- **项目相对路径**：跟随仓库移动，适合 `patches`、`packages` 等项目内容。
- **管理数据相对路径**：跟随管理数据目录移动，适合缓存或用户数据。
- **绝对路径**：绑定当前电脑上的固定目录，移动项目后需要重新确认。

## 插件截图

在“源码与扩展目录”编辑插件即可添加 PNG、JPEG 或 WebP 图片。每个插件最多 6 张、单张不超过 5 MB；点击缩略图可设置封面。截图保存在管理数据目录中，并会包含在便携副本里。

## 移动到另一台电脑

Windows 可以运行：

```powershell
create-portable-copy.cmd E:\DSH-Manager
```

便携副本保留版本登记、补丁、插件、插件截图、实例配置和用户数据；`node_modules`、运行日志、临时文件和实例源码副本等可重建内容不会复制。目标电脑安装 Git 和受支持的 Node.js 后，启动管理器并重新构建实例即可。

## 仓库结构

```text
packages/dsh-threadmap/             ThreadMap 插件源码与可直接使用的运行文件
packages/dsh-environment-manager/   本地环境管理器
patches/                            各 DSH 精确版本的 ThreadMap 补丁
scripts/                            兼容性检查、生成和便携复制脚本
.github/workflows/ci.yml            管理器跨平台测试
```

## 开发与验证

管理器测试：

```powershell
npm.cmd run manager:test
```

ThreadMap 源码开发必须针对一个精确 DSH 版本进行。管理器测试可以在新 Clone 后直接运行；ThreadMap 的完整 `npm run check` 还需要 `.reference/deepseek-harness` 开发工具链，以及管理器下载的各目标版本源码和已构建实例依赖。先用管理器准备这些 DSH 基线，再设置 `DSH_TARGET_ROOT` 指向正在开发的目标源码并运行相应检查。该变量只指定类型/API 生成所用的源码，不会自动下载或准备其他版本的依赖；不要用另一个版本的 `.reference` 结果判断兼容性。

机器状态、下载源码、源码映射和增量编译缓存不会提交到 Git。仓库只保留新 Clone 直接装配实例所需的 ThreadMap 运行文件。

## 开源状态

本项目的公开仓库地址为 [MrmoLabs/dsh-workbench](https://github.com/MrmoLabs/dsh-workbench)，采用 MIT License，欢迎提交贡献与兼容性更新。

## 许可证

MIT，详见 [LICENSE](LICENSE)。
