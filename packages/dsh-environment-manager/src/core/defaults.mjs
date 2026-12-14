import { resolve } from 'node:path'

// Stable defaults shared by the CLI, persistence layer, and version catalog.

export const SCHEMA_VERSION = 3
export const DEFAULT_HOST = '127.0.0.1'
export const DEFAULT_PORT = 3091

export function createDefaultCatalog(workspaceRoot) {
  const threadMapPackage = resolve(workspaceRoot, 'packages', 'dsh-threadmap')
  const releases = [
    { version: '0.1.5-rc.1', commit: '183f08e9c6dde7e36cd2318eaee70b0da08fb35e', digest: 'B2065C3BFA8B174904E23FFB8EA540E2BBD20B066AD73FB57C8B3C248CBE3491', order: 100 },
    { version: '0.1.6-alpha.1', commit: '0a15e36e7f82b6ed45af6fa9759f29b40dcd965d', digest: 'D4BB858CCC66DC4D7E7011B87874F5A2D4C8F6B6DC6A9DE0498E00DE1D6A2589', order: 120 },
    { version: '0.1.6-alpha.2', commit: 'ddefc45fbc7f8e46dd73185e68295696d1297887', digest: 'A746C3567A5C83B864CBED3A134AAFC0F1A820697C191935D55DECFAC80A3B2E', order: 120 },
    { version: '0.1.7-alpha.2', commit: '00102833dfaee1da9f48a3a8eae9d34005a75218', digest: '11F7E18A64F1FCC291AB82FAD7C57025530B21A87ED96B14A0394E851B9EF73C', order: 120 },
  ]
  return {
    versions: releases.map(release => ({
      id: `dsh-${release.version}`,
      name: `DSH ${release.version}`,
      source: {
        kind: 'git',
        location: 'https://github.com/deepseek-ai/deepseek-harness.git',
        ref: release.commit,
      },
      recipes: defaultRecipes(release.version),
      adapterStatus: 'verified',
      adapterSourceVersionId: `dsh-${release.version}`,
      protected: true,
    })),
    patches: releases.map(release => ({
      id: `threadmap-hooks-${release.version}`,
      name: `ThreadMap hooks and runtime recovery · DSH ${release.version}`,
      description: `为 DSH ${release.version} 提供 ThreadMap 分支、会话图谱与运行时恢复扩展点。`,
      file: resolve(workspaceRoot, 'patches', `dsh-${release.version}-threadmap-hooks.patch`),
      versions: [`dsh-${release.version}`],
      sha256: release.digest,
      order: release.order,
      protected: true,
    })),
    plugins: [{
      id: 'dsh-threadmap-local',
      name: 'ThreadMap（本地开发版）',
      description: '当前工作区中的 ThreadMap 插件。',
      spec: `link:${threadMapPackage.replaceAll('\\', '/')}`,
      packageName: 'dsh-threadmap',
      source: { kind: 'local', location: threadMapPackage },
      versions: releases.map(release => `dsh-${release.version}`),
      pendingVersions: [],
      protected: true,
    }],
  }
}

function defaultRecipes(version) {
  const corepack = process.platform === 'win32' ? 'corepack.cmd' : 'corepack'
  const pnpm = (...args) => ({ file: corepack, args: ['pnpm', ...args] })
  return {
    prepare: pnpm('install', '--frozen-lockfile'),
    desktopPrepare: [
      pnpm('install', '--frozen-lockfile'),
      pnpm('--filter', '@deepseek-ai/dsh-desktop', 'exec', 'install-electron'),
      pnpm('run', 'build'),
      pnpm('run', 'build:desktop'),
    ],
    desktopStart: pnpm('run', 'start:desktop'),
    ...(['0.1.6-alpha.2', '0.1.7-alpha.2'].includes(version) ? {
      desktopHostDynamicPort: true,
      desktopPluginInit: {
        file: 'node',
        args: ['--import', 'tsx/esm', '--input-type=module', '-e',
          "import { createPluginProfile } from './apps/desktop/src/project-manager.ts'; createPluginProfile(process.argv[1])", '{profileDir}'],
      },
      desktopPluginInstall: pnpm('--dir', '{profileDir}', 'install', '--no-frozen-lockfile', '--store-dir', '{storeDir}'),
    } : {}),
    start: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', '--profile', '{profile}', '--port', '{port}', '--no-open'] },
    pluginAdd: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'plugin', '--profile', '{profile}', 'add', '--store-dir', '{storeDir}', '-w', '--save-exact', '{pluginSpec}'] },
    pluginRemove: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'plugin', '--profile', '{profile}', 'remove', '--store-dir', '{storeDir}', '-w', '{pluginName}'] },
  }
}

export function createEmptyState(catalog) {
  return {
    schemaVersion: SCHEMA_VERSION,
    catalog,
    settings: createDefaultSettings(),
    official: createDefaultOfficialSource(),
    environments: [],
    activity: [],
  }
}

export function createDefaultSettings() {
  return {
    defaultProfile: 'web',
    startPort: 3081,
    pluginCompatibilityPolicy: 'inherit-pending',
    paths: {
      patchDirectory: '@workspace/patches',
      pluginDirectory: '@workspace/packages',
      portableDirectory: '@workspace/portable-copies',
      pnpmStore: '@workspace/.pnpm-store',
    },
  }
}

export function createDefaultOfficialSource() {
  return {
    repository: 'https://github.com/deepseek-ai/deepseek-harness.git',
    tagPrefix: 'dsh-v',
    lastCheckedAt: null,
    tags: [],
  }
}
