# DSH Workbench

A local workbench for managing DeepSeek Harness (DSH) releases, patches, plugins, and isolated instances. Its built-in ThreadMap plugin turns a conversation into a question-and-answer tree. Return to an earlier answer and explore another direction while preserving each branch's context.

[简体中文](README.zh-CN.md) · [Install ThreadMap](#install-threadmap-in-dsh-desktop) · [Manager guide](packages/dsh-environment-manager/README.md) · [Contributing](CONTRIBUTING.md)

![ThreadMap in DSH Desktop with the root session on the left, the selected branch in the center, and four example nodes on the right.](docs/screenshots/threadmap-desktop.png)

## Install ThreadMap in DSH Desktop

The public ZIP supports **DSH Desktop `0.3.0-rc.2` on Windows x64**. Open a new Desktop installation once to initialize its profile.

### Install from the ZIP

1. Fully quit DSH Desktop from the app menu. Download and extract the ZIP. [Download the Windows ZIP](https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.1/dsh-threadmap-0.1.0-alpha.1-desktop-0.3.0-rc.2-windows.zip) · [SHA-256 checksum](https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.1/dsh-threadmap-0.1.0-alpha.1-desktop-0.3.0-rc.2-windows.zip.sha256)
2. Open the extracted folder, type `powershell` into the File Explorer address bar, and press Enter. Paste the whole block below and press Enter, then select `DeepSeek Harness.exe` in the window that opens. To locate it, use **Open file location** on the Desktop shortcut.

   ```powershell
   Add-Type -AssemblyName System.Windows.Forms
   $desktopPicker = New-Object System.Windows.Forms.OpenFileDialog
   $desktopPicker.Filter = 'DeepSeek Harness.exe|DeepSeek Harness.exe'
   if ($desktopPicker.ShowDialog() -eq 'OK') {
       powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install-dsh-desktop-threadmap.ps1 -DesktopExe $desktopPicker.FileName
   }
   $desktopPicker.Dispose()
   ```

3. After you see `check completed`, reopen Desktop. In a conversation's right sidebar, choose **Guide → ThreadMap → Enable for this conversation**. Send a message to see a child node appear.

### Install through Workbench

Quit DSH Desktop. In Workbench, open the **Source & extension catalog** (源码与扩展目录), paste the path to `DeepSeek Harness.exe` into the Desktop ThreadMap installer, and select **Install from GitHub** (从 GitHub 安装). Workbench detects your Desktop version, downloads the same ZIP, and checks its SHA-256. When Workbench confirms installation, reopen Desktop and enable ThreadMap in the conversation's right sidebar. [Start Workbench](#quick-start)

![The Workbench installation form with a Desktop executable field, an optional DSH Home field, and the Install from GitHub button.](docs/screenshots/workbench-threadmap-install.png)

For removal, isolated installation, and build instructions, see the [Desktop guide](packages/dsh-threadmap/DESKTOP.md).

## Why the plugin alone is insufficient

ThreadMap is a DSH plugin. It uses public APIs to add the map to the right sidebar and fork native sessions with their ancestor history. The full three-pane workflow on stock DSH Desktop `0.3.0-rc.2` needs two additional client extension points.

- **Native composer routing.** With ThreadMap enabled, each send first creates a child session from the current node and delivers the prompt and attachments to that child. The stock fork API can create a session, while the composer still sends to the current session. The `ui-conversation` patch lets ThreadMap choose the target before sending.
- **Native sidebar presentation.** Each branch is a separate DSH session. When a child is open, the left sidebar should show and highlight only the root conversation. The `ui-workspace` patch lets ThreadMap supply that presentation rule and keeps the underlying session data intact.

The plugin owns the map, branching rules, and data. The Windows ZIP loads both patched client modules through the Desktop profile and reuses the installed DSH host. Workbench manages the exact DSH release, matching patch, and plugin as a reproducible combination. [Compatibility and patch details](PATCH_NOTES.md#补丁提供的能力)

## Highlights

- Run DSH Web and source-built DSH Desktop instances side by side with isolated source trees, `DSH_HOME`, profiles, plugins, ports, logs, and processes.
- Keep built-in ThreadMap DSH releases, exact commits, patches, and immutable SHA-256 registrations.
- Inherit plugin compatibility for a new DSH release in one operation and mark it pending until verified; patches remain exact-version assets.
- Register npm, Git, or local-source plugins and attach screenshots, choose a cover, and browse a gallery.
- Jump directly between plugins, source versions, patches, and cache sections without losing the catalog workflow after an edit.
- Configure defaults, compatibility policy, official source, and project paths from a dedicated settings page.
- Store paths relative to the workspace, relative to manager data, or as explicit absolute paths.
- Create a portable copy containing configuration, plugin media, and user data while rebuilding machine-specific files on the destination.
- Use the checked-in ThreadMap runtime assets immediately after cloning; a separate plugin compilation is not required to assemble an instance.

## Built-in ThreadMap baselines

| DSH release | Exact source commit | ThreadMap patch |
| --- | --- | --- |
| `0.1.5-rc.1` | `183f08e9c6dde7e36cd2318eaee70b0da08fb35e` | `patches/dsh-0.1.5-rc.1-threadmap-hooks.patch` |
| `0.1.6-alpha.1` | `0a15e36e7f82b6ed45af6fa9759f29b40dcd965d` | `patches/dsh-0.1.6-alpha.1-threadmap-hooks.patch` |
| `0.1.6-alpha.2` | `ddefc45fbc7f8e46dd73185e68295696d1297887` | `patches/dsh-0.1.6-alpha.2-threadmap-hooks.patch` |
| `0.1.7-alpha.2` | `00102833dfaee1da9f48a3a8eae9d34005a75218` | `patches/dsh-0.1.7-alpha.2-threadmap-hooks.patch` |

Each patch belongs to its exact DSH baseline. A patch should be regenerated and verified against the clean target commit instead of being declared compatible merely because it still applies.

## Quick start

Requirements:

- Git
- Node.js `^22.19.0` or `>=24.0.0`; Node.js 23 is not supported

```powershell
git clone https://github.com/MrmoLabs/dsh-workbench.git dsh-workbench
cd dsh-workbench
npm.cmd run manager
```

On Windows, `start-manager.cmd` also starts the manager and opens `http://127.0.0.1:3091/`. On macOS or Linux, run `npm run manager` and open that address manually.

The manager uses Node.js built-ins, so installing project dependencies is not required for the first launch. It creates local state under `.runtime/environment-manager/`. The recommended flow is:

1. Open **Source & extension catalog** and fetch the required official DSH tag.
2. Use **Inherit / verify plugins** to establish pending compatibility for a new release in bulk.
3. Create an instance and select its runtime, DSH release, matching patch, and port. Web instances and supported Desktop releases can also preselect plugins such as ThreadMap.
4. Build and start the instance, then open its Web page or launch its native Desktop window. See the [manager guide](packages/dsh-environment-manager/README.md) for Desktop requirements.
5. After runtime verification, promote plugin compatibility from pending to verified.

## Settings and paths

The settings page manages instance defaults, plugin inheritance policy, appearance, official source metadata, and patch, local-plugin, portable-copy, and shared pnpm-store paths.

- **Workspace-relative** paths move with the repository and suit project content such as `patches` and `packages`.
- **Manager-data-relative** paths move with the manager data directory and suit caches or user data.
- **Absolute** paths bind to one machine and must be reviewed after moving the project.

## Plugin screenshots

Edit a plugin in the catalog to add PNG, JPEG, or WebP images. A plugin may contain up to six images, each no larger than 5 MB. Select a thumbnail to make it the cover. Media is stored under the manager data root and is included in portable copies.

## Moving to another computer

On Windows:

```powershell
create-portable-copy.cmd E:\DSH-Manager
```

The portable copy retains version registrations, patches, plugins, screenshots, instance configuration, and user data. Rebuildable content such as `node_modules`, logs, temporary files, and instance source copies is excluded. Install Git and a supported Node.js release on the destination, start the manager, and rebuild the instances.

## Repository layout

```text
packages/dsh-threadmap/             ThreadMap source and ready-to-use runtime files
packages/dsh-environment-manager/   Local environment manager
patches/                            Exact-version ThreadMap patches for DSH
docs/screenshots/                   Screenshots used in this README
scripts/                            Compatibility, generation, and portable-copy tools
.github/workflows/ci.yml            Cross-platform manager tests
.github/workflows/threadmap-desktop.yml  Windows standalone package build and verification
```

## Development and verification

```powershell
npm.cmd run manager:test
```

The standalone package builds on a Windows runner from pinned DSH source and a fixed Desktop release. The workflow checks installation and removal in a fresh profile. [ThreadMap Desktop workflow](https://github.com/MrmoLabs/dsh-workbench/actions/workflows/threadmap-desktop.yml)

ThreadMap source development must target one exact DSH release. Manager tests can run immediately after cloning. The full `npm run check` workflow also requires the `.reference/deepseek-harness` development toolchain, source checkouts for the supported DSH releases, and dependencies from built manager instances. Prepare those DSH baselines with the manager, then set `DSH_TARGET_ROOT` to the source being developed and run the relevant checks. This variable selects the source used for generated API types; it does not download or prepare dependencies for the other releases. Do not use a different `.reference` release as evidence of compatibility.

Machine state, downloaded source, source maps, and incremental compiler caches are ignored. The repository intentionally keeps only the ThreadMap runtime files required to assemble an instance from a fresh clone.

## Open-source status

The canonical public repository is [MrmoLabs/dsh-workbench](https://github.com/MrmoLabs/dsh-workbench). The project is released under the MIT License; contributions and compatibility updates are welcome.

## License

MIT. See [LICENSE](LICENSE).
