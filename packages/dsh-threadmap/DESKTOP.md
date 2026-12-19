# ThreadMap for DSH Desktop on Windows

## 安装 / Install

中英文 README 提供安装、升级和卸载的一行 PowerShell 命令。脚本会自动查找 Desktop。如果发现多个安装，可加 `-DesktopExe 'D:\Program\DSHDesktop\DeepSeek Harness.exe'`。使用独立 Profile 时可加 `-DshHome 'D:\DSH-ThreadMap-Test'`。 [一行 PowerShell](https://github.com/MrmoLabs/dsh-workbench/blob/main/README.zh-CN.md#一行-powershell)

The README has one-line commands for installation, upgrades, and removal. Use `-DesktopExe` to choose a specific installation and `-DshHome` to choose an isolated profile. [One-line PowerShell setup](https://github.com/MrmoLabs/dsh-workbench/blob/main/README.md#one-line-powershell-setup)

有与本机 Desktop 匹配的本地构建 ZIP 时，把 ZIP 和同名 `.zip.sha256` 放在同一文件夹，然后从仓库运行以下命令。升级时把 `Install` 改成 `Upgrade`。

For a locally built ZIP matching your Desktop version, keep the ZIP and its `.zip.sha256` file together and run the command below from the repository. Use `Upgrade` to update an existing installation.

```powershell
& .\scripts\threadmap-desktop.ps1 Install -Package 'D:\Downloads\dsh-threadmap-0.1.0-alpha.2-desktop-0.3.0-rc.3-windows.zip'
```

### 手动安装 ZIP / Install the ZIP manually

按本机 Desktop 版本下载 Windows x64 ZIP。 For manual installation, choose the Windows x64 ZIP matching your Desktop version.

| DSH Desktop | ThreadMap | ZIP | SHA-256 |
| --- | --- | --- | --- |
| `0.3.0-rc.4` | `0.1.0-alpha.3` | [下载 / Download](https://github.com/MrmoLabs/dsh-threadmap/releases/download/threadmap-v0.1.0-alpha.3/dsh-threadmap-0.1.0-alpha.3-desktop-0.3.0-rc.4-windows.zip) | [校验 / Checksum](https://github.com/MrmoLabs/dsh-threadmap/releases/download/threadmap-v0.1.0-alpha.3/dsh-threadmap-0.1.0-alpha.3-desktop-0.3.0-rc.4-windows.zip.sha256) |
| `0.3.0-rc.3` | `0.1.0-alpha.2` | [下载 / Download](https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.2/dsh-threadmap-0.1.0-alpha.2-desktop-0.3.0-rc.3-windows.zip) | [校验 / Checksum](https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.2/dsh-threadmap-0.1.0-alpha.2-desktop-0.3.0-rc.3-windows.zip.sha256) |
| `0.3.0-rc.2` | `0.1.0-alpha.1` | [下载 / Download](https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.1/dsh-threadmap-0.1.0-alpha.1-desktop-0.3.0-rc.2-windows.zip) | [校验 / Checksum](https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.1/dsh-threadmap-0.1.0-alpha.1-desktop-0.3.0-rc.2-windows.zip.sha256) |

首次使用 Desktop 时先打开一次，初始化 Profile 后从应用菜单完全退出。解压 ZIP，打开解压后的文件夹，在资源管理器地址栏输入 `powershell` 并回车。粘贴下面整段命令，然后在弹窗里选中 `DeepSeek Harness.exe`。

Open a new Desktop installation once to initialize its profile, then fully quit it from the app menu. Extract the ZIP, open the extracted folder, and type `powershell` into the File Explorer address bar. Paste the block below, then select `DeepSeek Harness.exe` in the window that opens.

```powershell
Add-Type -AssemblyName System.Windows.Forms
$desktopPicker = New-Object System.Windows.Forms.OpenFileDialog
$desktopPicker.Filter = 'DeepSeek Harness.exe|DeepSeek Harness.exe'
if ($desktopPicker.ShowDialog() -eq 'OK') {
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install-dsh-desktop-threadmap.ps1 -DesktopExe $desktopPicker.FileName
}
$desktopPicker.Dispose()
```

使用 Desktop `0.3.0-rc.2` 的用户也可以从 Workbench 的「源码与扩展目录」安装。

For Desktop `0.3.0-rc.2`, installation is also available in the Workbench source and extensions catalog.

### 指定路径或隔离 Profile / Explicit path or isolated profile

从解压后的目录运行以下命令，将 `-DesktopExe` 改为本机路径。隔离安装时另加 `-DshHome 'D:\DSH-ThreadMap-Test'`，并在初始化和启动 Desktop 时使用同一个 `DSH_HOME`。

Run the following command from the extracted folder with your own executable path. For an isolated installation, add `-DshHome 'D:\DSH-ThreadMap-Test'` and use that same `DSH_HOME` when initializing and launching Desktop.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install-dsh-desktop-threadmap.ps1 -DesktopExe 'D:\Program\DSHDesktop\DeepSeek Harness.exe'
```

看到 `check completed` 后重新打开 Desktop，在会话右侧栏选择「开始 → ThreadMap → 为当前对话启用」。

After you see `check completed`, reopen Desktop and choose **Guide → ThreadMap → Enable for this conversation** in the conversation's right sidebar.

安装器校验已安装的版本和两个原始客户端模块，备份 Desktop Profile，随后绑定当前安装的 Host 模块。安装校验失败时恢复旧的插件配置。升级 DSH Desktop 前可用下方命令卸载适配包，ThreadMap 会话数据保留在原来的 DSH Home 中。

The installer checks the installed version and both stock client modules, backs up the Desktop profile, and binds to the installed Host modules. It restores the previous plugin configuration if the installation check fails. Before upgrading DSH Desktop, use the command below to remove the adapter. ThreadMap conversations remain in the existing DSH home.

```powershell
& 'D:\Program\DSHDesktop\resources\runtime\cli\bin\dsh.cmd' plugin --profile desktop remove dsh-threadmap
```

## 构建 / Build

在 `dsh-workbench` 源码目录运行下面的命令。先按仓库开发说明准备 ThreadMap 的 `.reference/deepseek-harness` 工具链和插件依赖。`--dsh-source` 指向与 Desktop 匹配的 DSH 源码，精确提交见下表。在该源码目录执行 `pnpm install --frozen-lockfile`，准备客户端编译工具和 Lexical 等编辑器依赖。也可以用 `--build-deps` 指定已准备好的 `node_modules` 目录。

Run the following command from the `dsh-workbench` checkout. Prepare the ThreadMap `.reference/deepseek-harness` development toolchain and plugin dependencies as described in the repository's development instructions. Point `--dsh-source` to the DSH source matching the Desktop version in the table below. Run `pnpm install --frozen-lockfile` in that checkout to install the build tools and editor dependencies, or pass a prepared `node_modules` directory via `--build-deps`.

| Desktop | DSH source commit |
| --- | --- |
| `0.3.0-rc.2` | `3c8592f5417a5cb74e52832ac656260f3a3b58ee` |
| `0.3.0-rc.3` | `181d6850adc0aee018af2e4d66def7f42f23e3be` |
| `0.3.0-rc.4` | `22a53e17f6b4c38096bfa655da76c46f2f9887b3` |

```powershell
npm.cmd run threadmap:desktop:build -- --desktop-exe 'D:\Program\DSHDesktop\DeepSeek Harness.exe' --dsh-source 'D:\src\deepseek-harness-0.3.0-rc.4'
```

默认输出到 `.runtime/threadmap-desktop-release/`。ZIP 文件名同时带 ThreadMap 和 DSH Desktop 版本，并附有 `.sha256` 校验文件。可用 `--output-dir` 指定输出目录。

The default output directory is `.runtime/threadmap-desktop-release/`. The ZIP name includes the ThreadMap and DSH Desktop versions, and the build writes an accompanying `.sha256` file. Use `--output-dir` to choose a different directory.

GitHub Actions 中的 [ThreadMap Desktop 工作流](https://github.com/MrmoLabs/dsh-workbench/actions/workflows/threadmap-desktop.yml) 从固定版本构建 ZIP，并验证在全新 Desktop Profile 中安装和卸载。

The [ThreadMap Desktop workflow](https://github.com/MrmoLabs/dsh-workbench/actions/workflows/threadmap-desktop.yml) builds the ZIP from pinned inputs and checks installation and removal in a fresh Desktop profile.
