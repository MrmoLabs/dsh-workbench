# ThreadMap Environment Manager

ThreadMap turns DeepSeek Harness conversations into a branchable, navigable question-and-answer tree. This repository includes the ThreadMap plugin, exact-version DSH patches, and a local environment manager that keeps multiple DSH versions and plugin combinations isolated.

## Quick start

Requirements: Git and Node.js `^22.19.0` or `>=24.0.0` (Node.js 23 is not supported).

```powershell
git clone <your-fork-or-repository-url> dsh-threadmap
cd dsh-threadmap
npm install
npm.cmd run manager
```

On Windows, `start-manager.cmd` starts the manager and opens `http://127.0.0.1:3091/`. On macOS or Linux, run `npm run manager` and open that address manually.

The first launch creates local state under `.runtime/environment-manager/`. Use **Source & extension catalog** to download an official DSH tag, then create an isolated instance with the matching built-in ThreadMap patch and plugin. Prebuilt ThreadMap assets are included so a fresh clone can assemble an instance without a separate plugin compilation step. The settings page supports project-relative, data-relative, and absolute paths.

## Included capabilities

- Exact DSH source baselines and immutable patch digests.
- Built-in ThreadMap patches for the supported DSH releases in `patches/`.
- Isolated source, `DSH_HOME`, plugins, ports, logs, and processes per instance.
- Bulk plugin compatibility inheritance for a newly downloaded DSH release, with a pending-verification state.
- npm, Git, and local plugin sources, plus plugin cover images and screenshot galleries.
- Portable path encoding and safe portable copies for moving the project to another computer.
- A browser-based settings page for defaults, paths, compatibility policy, and the official DSH source.

Detailed manager documentation is available in [English](packages/dsh-environment-manager/README.md) and [简体中文](packages/dsh-environment-manager/README.zh.md).

## Development

```powershell
npm.cmd run manager:test
```

The manager uses only Node.js built-ins and has no front-end build step. Machine state, downloaded sources, caches, source maps, and incremental compiler caches are ignored by Git. The repository intentionally keeps the ThreadMap runtime files required by a fresh clone.

## License

MIT. See [LICENSE](LICENSE).
