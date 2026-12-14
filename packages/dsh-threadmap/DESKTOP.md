# ThreadMap for DSH Desktop 0.3.0-rc.2

## 安装 / Install

在 [ThreadMap GitHub 预发行版](https://github.com/MrmoLabs/dsh-workbench/releases/tag/threadmap-v0.1.0-alpha.1) 下载 ZIP。已启动 Workbench 的 Windows 用户也可以打开「源码与扩展目录」，在「为本机 DSH Desktop 安装 ThreadMap」中填写 Desktop 路径，由 Workbench 下载并校验同一份安装包。

Download the ZIP from the [ThreadMap GitHub prerelease](https://github.com/MrmoLabs/dsh-workbench/releases/tag/threadmap-v0.1.0-alpha.1). On Windows, the Workbench source and extensions catalog can also download and verify the same ZIP for an existing Desktop installation.

安装只需要 ZIP 和 Windows DSH Desktop `0.3.0-rc.2`。如果是刚安装的 Desktop，先打开一次来初始化 Profile，然后从菜单完全退出。将 ZIP 解压到任意目录，从该目录运行下面的 PowerShell 命令，并把 `-DesktopExe` 改成你机器上的 `DeepSeek Harness.exe` 路径。

Installation requires the ZIP and DSH Desktop `0.3.0-rc.2` for Windows. If this is a new Desktop installation, open the app once to initialize its profile, then fully quit it from the menu. Extract the ZIP and run the command below from the extracted directory with `-DesktopExe` set to your installed `DeepSeek Harness.exe`.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install-dsh-desktop-threadmap.ps1 -DesktopExe 'D:\Program\DSHDesktop\DeepSeek Harness.exe'
```

重新打开 Desktop，在会话右侧栏选择「开始 → ThreadMap」。隔离安装时，初始化和启动 Desktop 都要使用同一个 `DSH_HOME`，安装时加 `-DshHome 'D:\DSH-ThreadMap-Test'` 指向该目录。

Reopen Desktop and choose **Guide → ThreadMap** in the right sidebar. For an isolated installation, use the same `DSH_HOME` when you initialize and launch Desktop, and pass that directory to the installer with `-DshHome 'D:\DSH-ThreadMap-Test'`.

安装器校验已安装的版本和两个原始客户端模块，备份 Desktop Profile，随后绑定当前安装的 Host 模块。安装校验失败时恢复旧的插件配置。升级 DSH Desktop 前可用下方命令卸载适配包，ThreadMap 会话数据保留在原来的 DSH Home 中。

The installer checks the installed version and both stock client modules, backs up the Desktop profile, and binds to the installed Host modules. It restores the previous plugin configuration if the installation check fails. Before upgrading DSH Desktop, use the command below to remove the adapter. ThreadMap conversations remain in the existing DSH home.

```powershell
& 'D:\Program\DSHDesktop\resources\runtime\cli\bin\dsh.cmd' plugin --profile desktop remove dsh-threadmap
```

## 构建 / Build

在 `dsh-workbench` 源码目录运行下面的命令。先按仓库开发说明准备 ThreadMap 的 `.reference/deepseek-harness` 工具链和插件依赖。`--dsh-source` 指向 DSH `0.3.0-rc.2` 源码，精确提交为 `3c8592f5417a5cb74e52832ac656260f3a3b58ee`。在该源码目录执行 `pnpm install --frozen-lockfile`，准备客户端编译工具和 Lexical 等编辑器依赖。也可以用 `--build-deps` 指定已准备好的 `node_modules` 目录。

Run the following command from the `dsh-workbench` checkout. Prepare the ThreadMap `.reference/deepseek-harness` development toolchain and plugin dependencies as described in the repository's development instructions. `--dsh-source` points to DSH `0.3.0-rc.2` source at commit `3c8592f5417a5cb74e52832ac656260f3a3b58ee`. Run `pnpm install --frozen-lockfile` in that checkout to install the build tools and editor dependencies, or pass a prepared `node_modules` directory via `--build-deps`.

```powershell
npm.cmd run threadmap:desktop:build -- --desktop-exe 'D:\Program\DSHDesktop\DeepSeek Harness.exe' --dsh-source 'D:\src\deepseek-harness-0.3.0-rc.2'
```

默认输出到 `.runtime/threadmap-desktop-release/`。ZIP 文件名同时带 ThreadMap 和 DSH Desktop 版本，并附有 `.sha256` 校验文件。可用 `--output-dir` 指定输出目录。

The default output directory is `.runtime/threadmap-desktop-release/`. The ZIP name includes the ThreadMap and DSH Desktop versions, and the build writes an accompanying `.sha256` file. Use `--output-dir` to choose a different directory.

GitHub Actions 中的 [ThreadMap Desktop 工作流](https://github.com/MrmoLabs/dsh-workbench/actions/workflows/threadmap-desktop.yml) 从固定版本构建 ZIP，并验证在全新 Desktop Profile 中安装和卸载。

The [ThreadMap Desktop workflow](https://github.com/MrmoLabs/dsh-workbench/actions/workflows/threadmap-desktop.yml) builds the ZIP from pinned inputs and checks installation and removal in a fresh Desktop profile.
