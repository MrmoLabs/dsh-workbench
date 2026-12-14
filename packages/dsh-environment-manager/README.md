# DSH Environment Manager

The DSH Environment Manager is the local control plane shipped with ThreadMap. It manages exact DSH sources, compatibility patches, plugin sources, isolated instances, shared download caches, and portable project paths without modifying a global DSH installation.

See the [complete Chinese guide](README.zh.md) for patch development, isolation boundaries, deletion rules, and troubleshooting. The repository-level [English README](../../README.md) contains the quick start, built-in ThreadMap release matrix, settings overview, plugin screenshot workflow, and portable-copy instructions.

## Start

From the repository root:

```powershell
npm.cmd run manager
```

On Windows, `start-manager.cmd` starts the service and opens `http://127.0.0.1:3091/`. The launcher resolves the repository from its own location, so moving the project does not retain an old drive or working-directory dependency.

Optional command-line configuration:

```powershell
node packages/dsh-environment-manager/src/cli.mjs --port 3092 --data-root D:\DSH-Environments
```

Supported environment variables: `DSH_ENV_MANAGER_HOME`, `DSH_ENV_MANAGER_HOST`, `DSH_ENV_MANAGER_PORT`, and `DSH_ENV_MANAGER_PNPM_STORE`.

## Core workflow

1. Check official DSH tags in **Source & extension catalog** and fetch the target release.
2. Review the inherited command adapter when required.
3. Inherit or verify plugin compatibility in bulk for the new release.
4. Register any exact-version patch and npm, Git, or local-source plugins.
5. Create an isolated instance, then build, start, stop, synchronize, or archive it from the manager.

Patches are never inferred as compatible with a new DSH release. Plugins may be inherited as pending so they can be tested without editing every plugin record individually.

Select **DSH Desktop** when creating an instance to build the native development app from the chosen source and patches. The built-in adapter requires Corepack on `PATH` and downloads the pinned Electron binary on the first build. Desktop reserves three consecutive debug ports and keeps its own `DSH_HOME`, `desktop` profile, and persistent Electron user data. On `0.1.6-alpha.2` and `0.1.7-alpha.2`, the operating system selects the internal HTTP Host port, and the manager can deploy selected npm, Git, and local plugins. Stop the instance before synchronizing plugins, which preserves packages and activation choices managed through Desktop. Earlier versions manage plugins in the native app. Duplicate an instance to compare a different version or patch with fresh session data.

## Settings and portability

The settings page controls instance defaults, plugin inheritance policy, appearance, official source metadata, and configurable paths. Each path can be workspace-relative, manager-data-relative, or absolute, and the resolved location is shown before saving.

Plugin PNG, JPEG, and WebP screenshots are stored with manager data and included in portable copies. A portable copy preserves configuration and user data while invalidating machine-specific builds so they are rebuilt safely on the destination.

## Test

```powershell
npm.cmd run manager:test
```

The manager uses Node.js built-ins and serves its front end directly; it has no separate front-end build step.
