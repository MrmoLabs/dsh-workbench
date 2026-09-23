import { resolve } from 'node:path'

// Stable defaults shared by the CLI, persistence layer, and version catalog.

export const SCHEMA_VERSION = 3
export const DEFAULT_HOST = '127.0.0.1'
export const DEFAULT_PORT = 3091

export function createDefaultCatalog(workspaceRoot) {
  const referenceRoot = resolve(workspaceRoot, '.reference', 'deepseek-harness')
  const patchFile = resolve(workspaceRoot, 'patches', 'dsh-0.1.5-rc.1-threadmap-hooks.patch')
  const threadMapPackage = resolve(workspaceRoot, 'packages', 'dsh-threadmap')
  return {
    versions: [{
      id: 'dsh-0.1.5-rc.1',
      name: 'DSH 0.1.5-rc.1',
      source: {
        kind: 'local-git',
        location: referenceRoot,
        ref: '183f08e9c6dde7e36cd2318eaee70b0da08fb35e',
      },
      recipes: {
        prepare: {
          file: 'corepack.cmd',
          args: ['pnpm', 'install', '--frozen-lockfile'],
        },
        start: {
          file: 'node',
          args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', '--profile', '{profile}', '--port', '{port}', '--no-open'],
        },
        pluginAdd: {
          file: 'node',
          args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'plugin', '--profile', '{profile}', 'add', '--store-dir', '{storeDir}', '-w', '--save-exact', '{pluginSpec}'],
        },
        pluginRemove: {
          file: 'node',
          args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'plugin', '--profile', '{profile}', 'remove', '--store-dir', '{storeDir}', '-w', '{pluginName}'],
        },
      },
      protected: true,
    }],
    patches: [{
      id: 'threadmap-hooks-0.1.5-rc.1',
      name: 'ThreadMap 通用扩展点',
      description: '为 DSH 0.1.5-rc.1 提供消息目标、会话列表投影和分支动作扩展点。',
      file: patchFile,
      versions: ['dsh-0.1.5-rc.1'],
      sha256: 'B2065C3BFA8B174904E23FFB8EA540E2BBD20B066AD73FB57C8B3C248CBE3491',
      order: 100,
      protected: true,
    }],
    plugins: [{
      id: 'dsh-threadmap-local',
      name: 'ThreadMap（本地开发版）',
      description: '当前工作区中的 ThreadMap 插件。',
      spec: `link:${threadMapPackage.replaceAll('\\', '/')}`,
      packageName: 'dsh-threadmap',
      source: { kind: 'local', location: threadMapPackage },
      versions: ['dsh-0.1.5-rc.1'],
      protected: true,
    }],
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
