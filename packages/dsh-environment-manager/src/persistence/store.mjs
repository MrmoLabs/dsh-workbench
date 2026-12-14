import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { hostname } from 'node:os'
import { createDefaultCatalog, createDefaultOfficialSource, createDefaultSettings, createEmptyState, SCHEMA_VERSION } from '../core/defaults.mjs'
import { hydrateManagerState, PortablePathCodec, serializeManagerState } from '../core/portable-paths.mjs'
import { environmentPorts, supportsDesktopPlugins, validateTarget } from '../core/environment-target.mjs'
import { assertId, assertPort, exists, nowIso, writeJsonAtomic } from '../core/util.mjs'

export class ManagerStore {
  constructor({ dataRoot, workspaceRoot }) {
    this.dataRoot = resolve(dataRoot)
    this.workspaceRoot = resolve(workspaceRoot)
    this.stateFile = join(this.dataRoot, 'manager.json')
    this.pathCodec = new PortablePathCodec({ dataRoot: this.dataRoot, workspaceRoot: this.workspaceRoot })
    this.state = undefined
    this.pendingSave = Promise.resolve()
  }

  async load() {
    await mkdir(this.dataRoot, { recursive: true })
    if (!(await exists(this.stateFile))) {
      this.state = createEmptyState(createDefaultCatalog(this.workspaceRoot))
      await this.save()
      return this.state
    }
    const stored = JSON.parse(await readFile(this.stateFile, 'utf8'))
    if (![1, 2, SCHEMA_VERSION].includes(stored.schemaVersion)) throw new Error(`不支持的管理数据版本：${stored.schemaVersion}`)
    const previousOrigin = stored.runtimeOrigin
    stored.schemaVersion = SCHEMA_VERSION
    this.state = hydrateManagerState(stored, this.pathCodec)
    const relocated = previousOrigin && (previousOrigin.hostname !== hostname() || resolve(previousOrigin.workspaceRoot) !== this.workspaceRoot)
    if (relocated) {
      const relocatedAt = nowIso()
      for (const environment of this.state.environments) {
        delete environment.process
        if (environment.build) {
          delete environment.build
          environment.relocation = {
            requiresRebuild: true,
            fromHostname: previousOrigin.hostname,
            fromWorkspaceRoot: previousOrigin.workspaceRoot,
            detectedAt: relocatedAt,
          }
        }
      }
      this.state.activity.unshift({
        id: crypto.randomUUID(),
        type: 'manager.relocated',
        message: '检测到管理器已移动：旧进程记录已清除，已构建实例需要在本机重建',
        subject: 'manager',
        at: relocatedAt,
      })
    }
    this.state.official ??= createDefaultOfficialSource()
    this.state.settings = mergeSettings(createDefaultSettings(), this.state.settings)
    for (const plugin of this.state.catalog.plugins ?? []) plugin.pendingVersions ??= []
    this.syncBuiltInCatalog()
    this.migrateLegacyAdapters()
    await this.save()
    return this.state
  }

  migrateLegacyAdapters() {
    const legacy = ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'web', '--profile', '{profile}', '--port', '{port}']
    const corrected = ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', '--profile', '{profile}', '--port', '{port}', '--no-open']
    for (const version of this.state.catalog.versions) {
      const start = version.recipes?.start
      if (start?.file === 'node' && JSON.stringify(start.args) === JSON.stringify(legacy)) {
        start.args = corrected
      }
    }
  }

  syncBuiltInCatalog() {
    const builtIns = createDefaultCatalog(this.workspaceRoot)
    for (const kind of ['versions', 'patches', 'plugins']) {
      for (const builtIn of builtIns[kind]) {
        const index = this.state.catalog[kind].findIndex(item => item.id === builtIn.id)
        if (index === -1) this.state.catalog[kind].push(builtIn)
        else {
          const existing = this.state.catalog[kind][index]
          this.state.catalog[kind][index] = { ...builtIn, ...existing, protected: true }
          if (kind === 'versions' && existing.source.ref === builtIn.source.ref) {
            this.state.catalog[kind][index].recipes = { ...builtIn.recipes, ...existing.recipes }
          }
        }
      }
    }
  }

  get() {
    if (!this.state) throw new Error('ManagerStore 尚未加载')
    return this.state
  }

  async save() {
    const portable = serializeManagerState(this.get(), this.pathCodec)
    portable.schemaVersion = SCHEMA_VERSION
    portable.runtimeOrigin = { hostname: hostname(), workspaceRoot: this.workspaceRoot }
    const save = this.pendingSave.then(() => writeJsonAtomic(this.stateFile, portable))
    this.pendingSave = save.catch(() => {})
    await save
  }

  environmentRoot(id) {
    return join(this.dataRoot, 'environments', assertId(id))
  }

  sourceRoot(id) {
    return join(this.dataRoot, 'sources', assertId(id))
  }

  pluginSourceRoot(id) {
    return join(this.dataRoot, 'plugin-sources', assertId(id))
  }

  pluginMediaRoot(id) {
    return join(this.dataRoot, 'plugin-media', assertId(id))
  }

  archiveRoot() {
    return join(this.dataRoot, 'archives', 'environments')
  }

  resolveConfiguredPath(value) {
    const decoded = this.pathCodec.decode(String(value || ''))
    if (!/^(?:[A-Za-z]:[\\/]|\/)/.test(decoded)) throw new Error(`路径必须使用 @workspace/、@data/ 或绝对路径：${value}`)
    return resolve(decoded)
  }

  async updateSettings(input) {
    const settings = this.get().settings
    settings.defaultProfile = assertId(input.defaultProfile || 'web', '默认 Profile')
    settings.startPort = assertPort(input.startPort)
    if (!['inherit-pending', 'prompt', 'none'].includes(input.pluginCompatibilityPolicy)) throw new Error('不支持的新版本插件继承策略')
    settings.pluginCompatibilityPolicy = input.pluginCompatibilityPolicy
    for (const key of ['patchDirectory', 'pluginDirectory', 'portableDirectory', 'pnpmStore']) {
      const value = String(input.paths?.[key] || '').trim()
      this.resolveConfiguredPath(value)
      settings.paths[key] = value
    }
    const repository = String(input.officialRepository || '').trim()
    if (!/^https?:\/\//i.test(repository)) throw new Error('官方仓库必须是 HTTP(S) 地址')
    this.get().official.repository = repository
    this.get().official.tagPrefix = String(input.officialTagPrefix || 'dsh-v').trim()
    await this.record('settings.updated', '环境管理器设置已更新', 'manager')
    return settings
  }

  findVersion(id) {
    const version = this.get().catalog.versions.find(item => item.id === id)
    if (!version) throw new Error(`找不到 DSH 版本：${id}`)
    return version
  }

  findEnvironment(id) {
    const environment = this.get().environments.find(item => item.id === id)
    if (!environment) throw new Error(`找不到环境：${id}`)
    return environment
  }

  validateSelection(versionId, patchIds, pluginIds) {
    this.findVersion(versionId)
    const patches = patchIds.map(id => {
      const item = this.get().catalog.patches.find(entry => entry.id === id)
      if (!item) throw new Error(`找不到补丁：${id}`)
      if (item.versions?.length && !item.versions.includes(versionId)) {
        throw new Error(`补丁 ${item.name} 不兼容 ${versionId}`)
      }
      return item
    })
    const plugins = pluginIds.map(id => {
      const item = this.get().catalog.plugins.find(entry => entry.id === id)
      if (!item) throw new Error(`找不到插件：${id}`)
      if (pluginCompatibility(item, versionId) === 'unsupported') {
        throw new Error(`插件 ${item.name} 不兼容 ${versionId}`)
      }
      return item
    })
    return { patches, plugins }
  }

  async upsertEnvironment(input, { mode = 'upsert' } = {}) {
    const id = assertId(input.id)
    const patchIds = [...new Set(input.patchIds ?? [])]
    const pluginIds = [...new Set(input.pluginIds ?? [])]
    this.validateSelection(input.versionId, patchIds, pluginIds)
    const previous = this.get().environments.find(item => item.id === id)
    if (!previous && (/\.$/.test(id) || /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(id))) {
      throw new Error(`环境标识 ${id} 不能用作 Windows 目录名`)
    }
    if (this.get().environments.some(item => item.id !== id && item.id.replace(/\.+$/, '').toLowerCase() === id.toLowerCase())) {
      throw new Error(`环境标识 ${id} 与已有实例目录冲突`)
    }
    if (mode === 'create' && previous) {
      throw new Error(`环境标识 ${id} 已被实例“${previous.name}”使用`)
    }
    if (mode === 'update' && !previous) {
      throw new Error(`找不到要编辑的环境：${id}`)
    }
    if (!['create', 'update', 'upsert'].includes(mode)) throw new Error(`不支持的保存模式：${mode}`)
    const name = String(input.name || id).trim()
    const duplicateName = this.get().environments.find(item => item.id !== id && item.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())
    if (duplicateName) {
      throw new Error(`显示名称“${name}”已被环境 ${duplicateName.id} 使用`)
    }
    const target = input.target ?? previous?.target ?? 'web'
    const port = assertPort(input.port)
    const version = this.findVersion(input.versionId)
    validateTarget(target, port, version)
    const ports = environmentPorts({ target, port })
    for (const item of this.get().environments) {
      if (item.id === id) continue
      const conflict = environmentPorts(item).find(candidate => ports.includes(candidate))
      if (conflict !== undefined) throw new Error(`端口 ${conflict} 已被环境 ${item.name} 使用`)
    }
    if (target === 'desktop' && pluginIds.length && !supportsDesktopPlugins(version)) {
      throw new Error(`${version.name} 未配置 Desktop 插件部署适配器`)
    }
    if (previous?.build && (previous.target ?? 'web') !== target) {
      throw new Error('已构建环境不能原地更换运行类型，请复制为新实例')
    }
    if (previous?.build && previous.versionId !== input.versionId) {
      throw new Error('已构建环境不能原地切换 DSH 版本；请新建环境以保护原有 Session 数据')
    }
    const timestamp = nowIso()
    const environment = {
      id,
      name,
      versionId: input.versionId,
      patchIds,
      pluginIds,
      target,
      port,
      profile: target === 'desktop' ? 'desktop' : assertId(input.profile || 'web', 'Profile'),
      createdAt: previous?.createdAt ?? timestamp,
      updatedAt: timestamp,
      build: previous?.build,
      process: previous?.process,
    }
    const index = this.get().environments.findIndex(item => item.id === id)
    if (index === -1) this.get().environments.push(environment)
    else this.get().environments[index] = environment
    await this.record('environment.saved', `${environment.name} 配置已保存`, id)
    return environment
  }

  async removeEnvironmentExtension(environmentId, kind, extensionId) {
    const environment = this.findEnvironment(assertId(environmentId))
    const field = kind === 'patches' ? 'patchIds' : kind === 'plugins' ? 'pluginIds' : undefined
    if (!field) throw new Error(`不支持的扩展类型：${kind}`)
    const id = assertId(extensionId)
    if (!environment[field].includes(id)) return environment
    environment[field] = environment[field].filter(item => item !== id)
    environment.updatedAt = nowIso()
    const label = kind === 'patches' ? '补丁' : '插件'
    await this.record('environment.extension-removed', `${environment.name} 已移除${label} ${id}，等待重建`, environment.id)
    return environment
  }

  async removeEnvironment(environmentId) {
    const environment = this.findEnvironment(assertId(environmentId))
    this.get().environments = this.get().environments.filter(item => item.id !== environment.id)
    await this.record('environment.removed', `${environment.name} 已从管理器移除`, environment.id)
    return environment
  }

  async removeCatalogItem(kind, itemId) {
    if (!['versions', 'patches', 'plugins'].includes(kind)) throw new Error(`不支持的目录类型：${kind}`)
    const id = assertId(itemId)
    const item = this.get().catalog[kind].find(entry => entry.id === id)
    if (!item) throw new Error(`找不到目录项：${id}`)
    if (item.protected) throw new Error('这是管理器内置项目，不能删除；可以编辑其配置或在实例中停用')
    const usedBy = this.get().environments.filter(environment => {
      if (kind === 'versions') return environment.versionId === id
      if (kind === 'patches') return environment.patchIds.includes(id)
      return environment.pluginIds.includes(id)
    })
    if (usedBy.length) throw new Error(`仍被实例使用：${usedBy.map(environment => environment.name).join('、')}`)
    this.get().catalog[kind] = this.get().catalog[kind].filter(entry => entry.id !== id)
    await this.record('catalog.removed', `${item.name} 已从${kind}目录删除`, id)
    return item
  }

  async registerPatch(input, digest) {
    const previous = this.get().catalog.patches.find(entry => entry.id === input.id)
    const item = {
      id: assertId(input.id),
      name: String(input.name || input.id).trim(),
      description: String(input.description || '').trim(),
      file: resolve(input.file),
      versions: [...new Set(input.versions ?? [])],
      sha256: digest,
      order: Number.isFinite(Number(input.order)) ? Number(input.order) : 100,
      protected: previous?.protected ?? Boolean(input.protected),
    }
    for (const versionId of item.versions) this.findVersion(versionId)
    const index = this.get().catalog.patches.findIndex(entry => entry.id === item.id)
    if (index === -1) this.get().catalog.patches.push(item)
    else this.get().catalog.patches[index] = item
    await this.record('patch.registered', `${item.name} 已登记`, item.id)
    return item
  }

  async registerVersion(input) {
    const previous = this.get().catalog.versions.find(entry => entry.id === input.id)
    const item = {
      id: assertId(input.id),
      name: String(input.name || input.id).trim(),
      source: input.source,
      recipes: input.recipes,
      adapterStatus: input.adapterStatus ?? previous?.adapterStatus ?? 'verified',
      adapterSourceVersionId: input.adapterSourceVersionId ?? previous?.adapterSourceVersionId,
      officialTag: input.officialTag ?? previous?.officialTag,
      officialCommit: input.officialCommit ?? previous?.officialCommit,
      adapterReviewedAt: input.adapterReviewedAt ?? previous?.adapterReviewedAt,
      protected: previous?.protected ?? Boolean(input.protected),
    }
    if (!['git', 'local-git'].includes(item.source?.kind)) throw new Error('版本来源必须是 git 或 local-git')
    if (!item.source.location || !item.source.ref) throw new Error('版本来源缺少 location 或 ref')
    if (!item.recipes?.start?.file) throw new Error('版本缺少启动命令')
    const index = this.get().catalog.versions.findIndex(entry => entry.id === item.id)
    if (index === -1) this.get().catalog.versions.push(item)
    else this.get().catalog.versions[index] = item
    if (!previous && this.get().settings.pluginCompatibilityPolicy === 'inherit-pending') {
      const availableSource = this.get().catalog.versions.find(version => version.id === item.adapterSourceVersionId)
        ?? this.get().catalog.versions.filter(version => version.id !== item.id).at(-1)
      if (availableSource) await this.inheritPluginCompatibility(item.id, availableSource.id, undefined, { record: false })
    }
    await this.record('version.registered', `${item.name} 已登记`, item.id)
    return item
  }

  async reviewVersionAdapter(versionId, input) {
    const version = this.findVersion(assertId(versionId))
    if (!input.recipes?.start?.file) throw new Error('版本缺少启动命令')
    version.recipes = input.recipes
    version.adapterStatus = 'verified'
    version.adapterReviewedAt = nowIso()
    await this.record('version.adapter-reviewed', `${version.name} 的命令适配器已复核`, version.id)
    return version
  }

  async registerPlugin(input) {
    const previous = this.get().catalog.plugins.find(entry => entry.id === input.id)
    const item = {
      id: assertId(input.id),
      name: String(input.name || input.id).trim(),
      description: String(input.description || '').trim(),
      spec: String(input.spec || '').trim(),
      packageName: String(input.packageName || '').trim() || undefined,
      source: input.source,
      versions: [...new Set(input.versions ?? [])],
      pendingVersions: [...new Set(previous?.pendingVersions ?? [])].filter(versionId => !(input.versions ?? []).includes(versionId)),
      media: previous?.media ?? [],
      coverMediaId: previous?.coverMediaId,
      protected: previous?.protected ?? Boolean(input.protected),
    }
    if (!item.spec) throw new Error('插件缺少安装 spec')
    for (const versionId of item.versions) this.findVersion(versionId)
    const index = this.get().catalog.plugins.findIndex(entry => entry.id === item.id)
    if (index === -1) this.get().catalog.plugins.push(item)
    else this.get().catalog.plugins[index] = item
    await this.record('plugin.registered', `${item.name} 已登记`, item.id)
    return item
  }

  async addPluginMedia(pluginId, media) {
    const plugin = this.get().catalog.plugins.find(item => item.id === assertId(pluginId))
    if (!plugin) throw new Error(`找不到插件：${pluginId}`)
    plugin.media ??= []
    if (plugin.media.length >= 6) throw new Error('每个插件最多保存 6 张截图')
    plugin.media.push(media)
    plugin.coverMediaId ??= media.id
    await this.record('plugin.media-added', `${plugin.name} 已添加截图`, plugin.id)
    return media
  }

  async removePluginMedia(pluginId, mediaId) {
    const plugin = this.get().catalog.plugins.find(item => item.id === assertId(pluginId))
    if (!plugin) throw new Error(`找不到插件：${pluginId}`)
    const media = plugin.media?.find(item => item.id === mediaId)
    if (!media) throw new Error('找不到插件截图')
    plugin.media = plugin.media.filter(item => item.id !== mediaId)
    if (plugin.coverMediaId === mediaId) plugin.coverMediaId = plugin.media[0]?.id
    await this.record('plugin.media-removed', `${plugin.name} 已移除截图`, plugin.id)
    return media
  }

  async setPluginCover(pluginId, mediaId) {
    const plugin = this.get().catalog.plugins.find(item => item.id === assertId(pluginId))
    if (!plugin?.media?.some(item => item.id === mediaId)) throw new Error('找不到插件截图')
    plugin.coverMediaId = mediaId
    await this.record('plugin.cover-updated', `${plugin.name} 已更新封面`, plugin.id)
    return plugin
  }

  async inheritPluginCompatibility(targetVersionId, sourceVersionId, pluginIds, { record = true, status = 'pending' } = {}) {
    this.findVersion(targetVersionId)
    if (!['pending', 'verified'].includes(status)) throw new Error('插件兼容状态必须是 pending 或 verified')
    const source = sourceVersionId ? this.findVersion(sourceVersionId) : undefined
    const eligible = this.get().catalog.plugins.filter(plugin => {
      if (pluginIds && !pluginIds.includes(plugin.id)) return false
      return source ? pluginCompatibility(plugin, source.id) !== 'unsupported' : true
    })
    for (const plugin of eligible) {
      plugin.versions ??= []
      plugin.pendingVersions ??= []
      plugin.versions = plugin.versions.filter(id => id !== targetVersionId)
      plugin.pendingVersions = plugin.pendingVersions.filter(id => id !== targetVersionId)
      if (status === 'verified') plugin.versions.push(targetVersionId)
      else plugin.pendingVersions.push(targetVersionId)
    }
    if (record) await this.record('plugin.compatibility-inherited', `${eligible.length} 个插件已${status === 'verified' ? '确认兼容' : '继承为待验证'} ${targetVersionId}`, targetVersionId)
    return eligible.map(plugin => plugin.id)
  }

  async record(type, message, subject) {
    this.get().activity.unshift({ id: crypto.randomUUID(), type, message, subject, at: nowIso() })
    this.get().activity = this.get().activity.slice(0, 100)
    await this.save()
  }
}

export function pluginCompatibility(plugin, versionId) {
  if (plugin.versions?.includes(versionId) || !plugin.versions?.length && !plugin.pendingVersions?.length) return 'verified'
  if (plugin.pendingVersions?.includes(versionId)) return 'pending'
  return 'unsupported'
}

function mergeSettings(defaults, stored) {
  return { ...defaults, ...stored, paths: { ...defaults.paths, ...stored?.paths } }
}
