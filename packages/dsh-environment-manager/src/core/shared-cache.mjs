import { cp, mkdir, readFile, readdir, rename, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { exists, makeId } from './util.mjs'

export class SharedCacheManager {
  constructor(store, { environment = process.env, platform = process.platform } = {}) {
    this.store = store
    this.environment = environment
    this.platform = platform
    const settingStore = typeof store.get === 'function' ? store.get().settings?.paths?.pnpmStore : undefined
    const configuredStore = environment.DSH_ENV_MANAGER_PNPM_STORE
      || settingStore && store.resolveConfiguredPath(settingStore)
    const workspaceStore = join(store.workspaceRoot, '.pnpm-store')
    const useWorkspaceStore = !configuredStore && existsSync(workspaceStore)
    this.paths = {
      root: join(store.dataRoot, 'shared-cache'),
      corepack: join(store.dataRoot, 'shared-cache', 'corepack'),
      npm: join(store.dataRoot, 'shared-cache', 'npm'),
      pnpmStore: configuredStore
        ? resolve(configuredStore)
        : useWorkspaceStore ? workspaceStore : join(store.dataRoot, 'shared-cache', 'pnpm-store'),
    }
    this.pnpmStoreSource = configuredStore ? 'configured' : useWorkspaceStore ? 'workspace' : 'managed'
  }

  async ensure() {
    await Promise.all(Object.values(this.paths).map(path => mkdir(path, { recursive: true })))
  }

  environmentVariables() {
    return {
      COREPACK_HOME: this.paths.corepack,
      COREPACK_ENABLE_DOWNLOAD_PROMPT: '0',
      COREPACK_DEFAULT_TO_LATEST: '0',
      npm_config_cache: this.paths.npm,
      npm_config_store_dir: this.paths.pnpmStore,
      npm_config_prefer_offline: 'true',
    }
  }

  describe() {
    return {
      strategy: 'shared-downloads-isolated-runtime',
      corepack: this.paths.corepack,
      npm: this.paths.npm,
      pnpmStore: this.paths.pnpmStore,
      pnpmStoreSource: this.pnpmStoreSource,
    }
  }

  async prepareForSource(sourceDir, log = () => {}) {
    await this.ensure()
    let manifest
    try {
      manifest = JSON.parse(await readFile(join(sourceDir, 'package.json'), 'utf8'))
    } catch (error) {
      if (error.code === 'ENOENT') return
      throw error
    }
    const requirement = parsePackageManager(manifest.packageManager)
    if (!requirement) return
    const target = join(this.paths.corepack, 'v1', requirement.name, requirement.version)
    if (await exists(target)) {
      log(`复用共享工具缓存 ${requirement.name}@${requirement.version}`)
      return
    }
    for (const candidate of await this.corepackCandidates()) {
      const source = join(candidate, 'v1', requirement.name, requirement.version)
      if (!(await exists(source)) || resolve(source) === resolve(target)) continue
      await copyDirectoryOnce(source, target)
      log(`从本机缓存导入 ${requirement.name}@${requirement.version}，后续实例直接复用`)
      return
    }
    log(`共享工具缓存尚无 ${requirement.name}@${requirement.version}；首次构建将下载一次`)
  }

  async corepackCandidates() {
    const candidates = new Set()
    if (this.environment.COREPACK_HOME) candidates.add(resolve(this.environment.COREPACK_HOME))
    if (this.platform === 'win32' && this.environment.LOCALAPPDATA) {
      candidates.add(resolve(this.environment.LOCALAPPDATA, 'node', 'corepack'))
    }
    if (this.environment.XDG_CACHE_HOME) candidates.add(resolve(this.environment.XDG_CACHE_HOME, 'node', 'corepack'))
    if (this.environment.HOME) candidates.add(resolve(this.environment.HOME, '.cache', 'node', 'corepack'))
    const environmentsRoot = join(this.store.dataRoot, 'environments')
    try {
      for (const entry of await readdir(environmentsRoot, { withFileTypes: true })) {
        if (entry.isDirectory()) candidates.add(join(environmentsRoot, entry.name, 'cache', 'corepack'))
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    candidates.delete(resolve(this.paths.corepack))
    return [...candidates]
  }
}

export function parsePackageManager(value) {
  const match = String(value ?? '').trim().match(/^([A-Za-z0-9._-]+)@([^+\s]+)(?:\+.*)?$/)
  return match ? { name: match[1], version: match[2] } : undefined
}

async function copyDirectoryOnce(source, target) {
  if (await exists(target)) return
  await mkdir(dirname(target), { recursive: true })
  const temporary = `${target}.import-${makeId()}`
  try {
    await cp(source, temporary, { recursive: true, force: false, errorOnExist: true })
    try {
      await rename(temporary, target)
    } catch (error) {
      if (!(await exists(target))) throw error
    }
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}
