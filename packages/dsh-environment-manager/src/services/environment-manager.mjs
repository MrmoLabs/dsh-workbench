import { cp, mkdir, readFile, readdir, realpath, rename, rm, stat, symlink } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { createServer } from 'node:net'
import { materializeRecipe, isProcessRunning, runCommand, spawnDetached, stopProcessTree } from '../core/command.mjs'
import { SharedCacheManager } from '../core/shared-cache.mjs'
import { environmentPorts, supportsDesktopPlugins, validateTarget } from '../core/environment-target.mjs'
import { assertInside, exists, makeId, nowIso, sha256File, writeJsonAtomic } from '../core/util.mjs'
import { configureDesktopHostPort, deployDesktopProfile, desktopPluginDeploymentPending } from './desktop-profile.mjs'

export class EnvironmentManager {
  constructor(store, { cache = new SharedCacheManager(store) } = {}) {
    this.store = store
    this.cache = cache
    this.operations = new Set()
  }

  async withEnvironmentOperation(id, action) {
    const key = id.toLowerCase()
    if (this.operations.has(key)) throw new Error('该实例已有操作正在运行，请等待完成')
    this.operations.add(key)
    try {
      return await action()
    } finally {
      this.operations.delete(key)
    }
  }

  paths(environment) {
    const root = this.store.environmentRoot(environment.id)
    return {
      root,
      source: join(root, 'source'),
      home: join(root, 'dsh-home'),
      profile: join(root, 'dsh-home', 'profiles', environment.profile),
      electronUserData: join(root, 'electron-user-data'),
      store: this.cache.paths.pnpmStore,
      cache: join(root, 'cache'),
      temp: join(root, 'temp'),
      pnpmHome: join(root, 'pnpm-home'),
      plugins: join(root, 'plugins'),
      logs: join(root, 'logs'),
      buildLog: join(root, 'logs', 'build.log'),
      runLog: join(root, 'logs', 'runtime.log'),
      buildManifest: join(root, 'build.json'),
    }
  }

  status(environment) {
    const pid = environment.process?.pid
    if (isProcessRunning(pid)) return 'running'
    const drift = this.configurationDrift(environment)
    if (drift === 'unbuilt') return 'unbuilt'
    if (drift === 'core') return 'outdated'
    if (drift === 'plugins') return 'plugins-outdated'
    return 'stopped'
  }

  configurationDrift(environment) {
    if (!environment.build) return 'unbuilt'
    const builtPatches = environment.build.patches ?? []
    const builtPluginIds = (environment.build.plugins ?? []).map(item => item.id)
    const version = this.store.findVersion(environment.versionId)
    const currentPatches = environment.patchIds
      .map(id => this.store.get().catalog.patches.find(item => item.id === id))
      .sort((left, right) => (left?.order ?? 100) - (right?.order ?? 100))
    const currentPlugins = environment.pluginIds.map(id => this.store.get().catalog.plugins.find(item => item.id === id))
    const coreCurrent = environment.build.versionId === environment.versionId
      && (environment.build.target ?? 'web') === (environment.target ?? 'web')
      && (environment.target !== 'desktop' || Boolean(version.recipes?.desktopHostDynamicPort) === Boolean(environment.build.desktopHostDynamicPort))
      && environment.build.sourceRef === version.source.ref
      && builtPatches.length === currentPatches.length
      && currentPatches.every((item, index) => item?.id === builtPatches[index].id && item.sha256 === builtPatches[index].sha256)
    if (!coreCurrent) return 'core'
    const pluginsCurrent = JSON.stringify(builtPluginIds) === JSON.stringify(environment.pluginIds)
      && currentPlugins.every((item, index) => item && environment.build.plugins[index]?.catalogSignature === pluginSignature(item))
    return pluginsCurrent ? 'current' : 'plugins'
  }

  variables(environment, paths, pluginSpec = '', pluginName = '') {
    return {
      profile: environment.profile,
      profileDir: paths.profile,
      port: environment.port,
      sourceDir: paths.source,
      dshHome: paths.home,
      electronUserData: paths.electronUserData,
      storeDir: paths.store,
      pluginSpec,
      pluginName,
    }
  }

  runtimeEnvironment(paths) {
    return {
      ...this.cache.environmentVariables(),
      DSH_HOME: paths.home,
      PNPM_HOME: paths.pnpmHome,
      XDG_CACHE_HOME: paths.cache,
      TEMP: paths.temp,
      TMP: paths.temp,
    }
  }

  desktopEnvironment(environment, paths) {
    const [main, renderer, host] = environmentPorts(environment)
    const cleared = Object.keys(process.env).filter(key => /^(?:DSH_DESKTOP_|DSH_LAUNCH_|NODE_OPTIONS$|ELECTRON_RUN_AS_NODE$|ELECTRON_OVERRIDE_DIST_PATH$|electron_config_cache$)/i.test(key))
    return {
      ...Object.fromEntries(cleared.map(key => [key, undefined])),
      ...this.runtimeEnvironment(paths),
      electron_config_cache: join(this.cache.paths.root, 'electron'),
      DSH_DESKTOP_MAIN_INSPECT_PORT: String(main),
      DSH_DESKTOP_RENDERER_DEBUG_PORT: String(renderer),
      DSH_DESKTOP_HOST_INSPECT_PORT: String(host),
      DSH_DESKTOP_OPEN_DEVTOOLS: '0',
      DSH_DESKTOP_UPDATE_JOURNAL_DIR: join(paths.home, 'desktop-update-journal'),
    }
  }

  async linkDesktopUserData(paths) {
    const link = join(paths.source, 'apps', 'desktop', '.desktop-build', 'development', 'electron-user-data')
    await mkdir(paths.electronUserData, { recursive: true })
    await mkdir(dirname(link), { recursive: true })
    try {
      await symlink(paths.electronUserData, link, process.platform === 'win32' ? 'junction' : 'dir')
    } catch (error) {
      if (error.code !== 'EEXIST' || await realpath(link) !== await realpath(paths.electronUserData)) throw error
    }
  }

  async deployDesktopPlugins(version, environment, paths, pluginDetails, log) {
    if (!supportsDesktopPlugins(version)) {
      if (pluginDetails.size) throw new Error(`${version.name} 未配置 Desktop 插件部署适配器`)
      return undefined
    }
    const run = recipe => runCommand(materializeRecipe(recipe, this.variables(environment, paths)), {
      cwd: paths.source,
      env: this.desktopEnvironment(environment, paths),
      logFile: paths.buildLog,
      onLine: log,
    })
    return deployDesktopProfile({
      profileDir: paths.profile,
      plugins: pluginDetails,
      initialize: () => run(version.recipes.desktopPluginInit),
      install: () => run(version.recipes.desktopPluginInstall),
      log,
    })
  }

  async ensureRuntimeDirectories(paths) {
    await this.cache.ensure()
    await Promise.all([
      paths.home,
      paths.cache,
      paths.temp,
      paths.pnpmHome,
      paths.logs,
    ].map(path => mkdir(path, { recursive: true })))
  }

  async build(environmentId, { prepare = true } = {}, log = () => {}) {
    const environment = this.store.findEnvironment(environmentId)
    if (this.status(environment) === 'running') throw new Error('请先停止环境再重建')
    const version = this.store.findVersion(environment.versionId)
    const target = environment.target ?? 'web'
    validateTarget(target, environment.port, version)
    const desktop = target === 'desktop'
    if (desktop && !prepare) throw new Error('Desktop 需要完整构建')
    if (version.adapterStatus === 'inherited') {
      throw new Error(`${version.name} 的命令适配器尚未复核，请先在“版本与扩展”中完成复核`)
    }
    const selection = this.store.validateSelection(environment.versionId, environment.patchIds, environment.pluginIds)
    const paths = this.paths(environment)
    if (environment.relocation?.requiresRebuild) {
      log('清理旧电脑生成的依赖链接，保留 Profile 配置与用户数据')
      await Promise.all([
        join(paths.home, 'profiles', 'node_modules'),
        paths.pnpmHome,
        paths.cache,
        paths.temp,
        paths.buildManifest,
      ].map(path => rm(path, { recursive: true, force: true })))
    }
    const staging = assertInside(paths.root, join(paths.root, `.staging-${makeId()}`), '临时构建目录')
    const stagingSource = join(staging, 'source')
    const stagingPlugins = join(staging, 'plugins')
    const previousSource = assertInside(paths.root, join(paths.root, `.previous-${Date.now()}`), '旧构建目录')
    const previousPlugins = assertInside(paths.root, join(paths.root, `.previous-plugins-${Date.now()}`), '旧插件目录')
    let sourceBackedUp = false
    let pluginsBackedUp = false
    let sourceSwapped = false
    let pluginsSwapped = false
    let desktopDeployment
    const previousBuild = environment.build
    await mkdir(staging, { recursive: true })
    try {
      log(version.source.kind === 'local-git'
        ? `从管理器本地源码基线创建 ${version.name} 的实例副本（不会访问 GitHub）`
        : `从远程 Git 源获取 ${version.name} 的实例源码`)
      await this.cloneVersion(version, stagingSource, paths.buildLog, log)
      const orderedPatches = [...selection.patches].sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
      for (const patch of orderedPatches) {
        const actualDigest = await sha256File(patch.file)
        if (actualDigest !== patch.sha256) {
          throw new Error(`补丁 ${patch.name} 的 SHA-256 已变化，请重新登记后再启用`)
        }
        log(`检查补丁 ${patch.name}`)
        await runCommand({ file: 'git', args: ['apply', '--check', patch.file] }, {
          cwd: stagingSource,
          logFile: paths.buildLog,
          onLine: log,
        })
        log(`应用补丁 ${patch.name}`)
        await runCommand({ file: 'git', args: ['apply', patch.file] }, {
          cwd: stagingSource,
          logFile: paths.buildLog,
          onLine: log,
        })
      }
      if (desktop && version.recipes.desktopHostDynamicPort) await configureDesktopHostPort(stagingSource)
      const pluginDetails = await this.preparePluginSnapshots(selection.plugins, stagingPlugins, paths.plugins, log)
      if (await exists(paths.source)) {
        await rename(paths.source, previousSource)
        sourceBackedUp = true
      }
      if (await exists(paths.plugins)) {
        await rename(paths.plugins, previousPlugins)
        pluginsBackedUp = true
      }
      await mkdir(paths.root, { recursive: true })
      await rename(stagingSource, paths.source)
      sourceSwapped = true
      await rename(stagingPlugins, paths.plugins)
      pluginsSwapped = true
      await this.ensureRuntimeDirectories(paths)
      const prepareRecipe = desktop ? version.recipes.desktopPrepare : version.recipes?.prepare
      if (prepare && prepareRecipe) {
        await this.cache.prepareForSource(paths.source, log)
        log('安装并准备 DSH 源码依赖')
        const prepareSteps = Array.isArray(prepareRecipe) ? prepareRecipe : [prepareRecipe]
        for (const step of prepareSteps) {
          await runCommand(materializeRecipe(step, this.variables(environment, paths)), {
            cwd: paths.source,
            env: desktop ? this.desktopEnvironment(environment, paths) : this.runtimeEnvironment(paths),
            logFile: paths.buildLog,
            onLine: log,
          })
        }
      }
      if (desktop) await this.linkDesktopUserData(paths)
      await this.linkPluginRuntimeDependencies(pluginDetails, paths, log)
      if (desktop) desktopDeployment = await this.deployDesktopPlugins(version, environment, paths, pluginDetails, log)
      const selectedPluginIds = new Set(selection.plugins.map(item => item.id))
      const removedPlugins = desktop ? [] : (environment.build?.plugins ?? []).filter(item => !selectedPluginIds.has(item.id))
      for (const plugin of removedPlugins) {
        if (!version.recipes?.pluginRemove) {
          throw new Error(`${version.name} 没有配置插件卸载命令`)
        }
        const packageName = plugin.packageName
          || this.store.get().catalog.plugins.find(item => item.id === plugin.id)?.packageName
          || inferPackageName(plugin.sourceSpec)
        if (!packageName) throw new Error(`无法确定插件 ${plugin.id} 的包名，请在插件目录中补充 packageName 后重试`)
        log(`从实例 Profile 卸载插件 ${plugin.id}`)
        await runCommand(materializeRecipe(version.recipes.pluginRemove, this.variables(environment, paths, '', packageName)), {
          cwd: paths.source,
          env: this.runtimeEnvironment(paths),
          logFile: paths.buildLog,
          onLine: log,
        })
      }
      for (const plugin of desktop ? [] : selection.plugins) {
        if (!version.recipes?.pluginAdd) {
          throw new Error(`${version.name} 没有配置插件安装命令`)
        }
        log(`安装插件 ${plugin.name}`)
        const variables = this.variables(environment, paths, pluginDetails.get(plugin.id).installSpec)
        await runCommand(materializeRecipe(version.recipes.pluginAdd, variables), {
          cwd: paths.source,
          env: this.runtimeEnvironment(paths),
          logFile: paths.buildLog,
          onLine: log,
        })
      }
      const manifest = {
        schemaVersion: 2,
        environmentId: environment.id,
        versionId: environment.versionId,
        target,
        ...(desktop && version.recipes.desktopHostDynamicPort ? { desktopHostDynamicPort: true } : {}),
        sourceRef: version.source.ref,
        patches: orderedPatches.map(item => ({ id: item.id, sha256: item.sha256 })),
        plugins: selection.plugins.map(item => ({
          id: item.id,
          sourceSpec: item.spec,
          installSpec: pluginDetails.get(item.id).installSpec,
          packageName: pluginDetails.get(item.id).packageName,
          isolatedSnapshot: pluginDetails.get(item.id).isolatedSnapshot,
          catalogSignature: pluginSignature(item),
        })),
        isolation: {
          source: paths.source,
          dshHome: paths.home,
          cache: paths.cache,
          temp: paths.temp,
          plugins: paths.plugins,
          port: environment.port,
          ...(desktop ? { electronUserData: paths.electronUserData } : {}),
        },
        sharedCache: this.cache.describe(),
        builtAt: nowIso(),
      }
      await writeJsonAtomic(paths.buildManifest, manifest)
      environment.build = manifest
      delete environment.relocation
      environment.updatedAt = nowIso()
      await this.store.record('environment.built', `${environment.name} 构建完成`, environment.id)
      await desktopDeployment?.commit()
      await rm(previousSource, { recursive: true, force: true }).catch(error => {
        log(`旧源码副本稍后可清理：${error.message}`)
      })
      await rm(previousPlugins, { recursive: true, force: true }).catch(error => {
        log(`旧插件快照稍后可清理：${error.message}`)
      })
      log('环境构建完成')
    } catch (error) {
      await desktopDeployment?.rollback()
      if (desktop && environment.build !== previousBuild) await this.restoreBuild(environment, paths, previousBuild)
      if (pluginsSwapped) {
        await rm(paths.plugins, { recursive: true, force: true })
      }
      if (pluginsBackedUp && await exists(previousPlugins)) await rename(previousPlugins, paths.plugins)
      if (sourceSwapped) {
        await rm(paths.source, { recursive: true, force: true })
      }
      if (sourceBackedUp && await exists(previousSource)) await rename(previousSource, paths.source)
      throw error
    } finally {
      await rm(staging, { recursive: true, force: true })
    }
  }

  async syncPlugins(environmentId, log = () => {}) {
    const environment = this.store.findEnvironment(environmentId)
    const status = this.status(environment)
    const localPluginIds = new Set(this.store.get().catalog.plugins
      .filter(item => item.source?.kind === 'local' || String(item.spec).startsWith('link:'))
      .map(item => item.id))
    const refreshesLocalSnapshots = environment.pluginIds.some(id => localPluginIds.has(id))
    const desktop = environment.target === 'desktop'
    if (status === 'running') throw new Error('请先停止实例再同步插件')
    if (status === 'unbuilt') throw new Error('环境尚未构建，请先完成首次构建')
    if (status === 'outdated') throw new Error('DSH 版本或补丁已变化，需要重新构建')
    if (status === 'stopped' && !refreshesLocalSnapshots && !desktop) {
      log('插件配置已经是最新状态，无需重复安装')
      return
    }
    const version = this.store.findVersion(environment.versionId)
    if (version.adapterStatus === 'inherited') {
      throw new Error(`${version.name} 的命令适配器尚未复核，请先在“版本与扩展”中完成复核`)
    }
    const selection = this.store.validateSelection(environment.versionId, environment.patchIds, environment.pluginIds)
    const paths = this.paths(environment)
    if (!(await exists(paths.source)) || !(await exists(paths.buildManifest))) throw new Error('实例构建文件不完整，需要重新构建')

    const commandPaths = { ...paths, store: await this.resolveProfileStore(paths, environment, log) }
    const staging = assertInside(paths.root, join(paths.root, `.staging-plugins-${makeId()}`), '插件同步临时目录')
    const stagingPlugins = join(staging, 'plugins')
    const previousPlugins = assertInside(paths.root, join(paths.root, `.previous-plugins-${Date.now()}`), '旧插件目录')
    let pluginsBackedUp = false
    let pluginsSwapped = false
    let desktopDeployment
    const previousBuild = environment.build
    await mkdir(staging, { recursive: true })
    try {
      const pluginDetails = await this.preparePluginSnapshots(selection.plugins, stagingPlugins, paths.plugins, log)
      if (await exists(paths.plugins)) {
        await rename(paths.plugins, previousPlugins)
        pluginsBackedUp = true
      }
      await rename(stagingPlugins, paths.plugins)
      pluginsSwapped = true
      await this.ensureRuntimeDirectories(paths)
      await this.linkPluginRuntimeDependencies(pluginDetails, paths, log)
      if (desktop) desktopDeployment = await this.deployDesktopPlugins(version, environment, commandPaths, pluginDetails, log)

      const configured = new Map(selection.plugins.map(item => [item.id, item]))
      const installed = new Map((environment.build.plugins ?? []).map(item => [item.id, item]))
      const removed = [...installed.values()].filter(item => !configured.has(item.id))
      const changed = selection.plugins.filter(item => {
        const previous = installed.get(item.id)
        return localPluginIds.has(item.id)
          || !previous
          || previous.catalogSignature !== pluginSignature(item)
      })
      const replacedIds = new Set(changed.filter(item => installed.has(item.id)).map(item => item.id))

      for (const plugin of desktop ? [] : [...removed, ...[...installed.values()].filter(item => replacedIds.has(item.id))]) {
        if (!version.recipes?.pluginRemove) throw new Error(`${version.name} 没有配置插件卸载命令`)
        const packageName = plugin.packageName
          || this.store.get().catalog.plugins.find(item => item.id === plugin.id)?.packageName
          || inferPackageName(plugin.sourceSpec)
        if (!packageName) throw new Error(`无法确定插件 ${plugin.id} 的包名，请在插件目录中补充 packageName 后重试`)
        log(`从实例 Profile 卸载插件 ${plugin.id}`)
        await runCommand(materializeRecipe(version.recipes.pluginRemove, this.variables(environment, commandPaths, '', packageName)), {
          cwd: paths.source,
          env: this.runtimeEnvironment(paths),
          logFile: paths.buildLog,
          onLine: log,
        })
      }
      for (const plugin of desktop ? [] : changed) {
        if (!version.recipes?.pluginAdd) throw new Error(`${version.name} 没有配置插件安装命令`)
        log(`向实例 Profile 安装插件 ${plugin.name}`)
        await runCommand(materializeRecipe(version.recipes.pluginAdd, this.variables(environment, commandPaths, pluginDetails.get(plugin.id).installSpec)), {
          cwd: paths.source,
          env: this.runtimeEnvironment(paths),
          logFile: paths.buildLog,
          onLine: log,
        })
      }

      const syncedAt = nowIso()
      const manifest = {
        ...environment.build,
        schemaVersion: Math.max(2, environment.build.schemaVersion ?? 1),
        plugins: selection.plugins.map(item => ({
          id: item.id,
          sourceSpec: item.spec,
          installSpec: pluginDetails.get(item.id).installSpec,
          packageName: pluginDetails.get(item.id).packageName,
          isolatedSnapshot: pluginDetails.get(item.id).isolatedSnapshot,
          catalogSignature: pluginSignature(item),
        })),
        pluginsSyncedAt: syncedAt,
      }
      await writeJsonAtomic(paths.buildManifest, manifest)
      environment.build = manifest
      environment.updatedAt = syncedAt
      await this.store.record('environment.plugins-synced', `${environment.name} 插件已同步`, environment.id)
      await desktopDeployment?.commit()
      await rm(previousPlugins, { recursive: true, force: true }).catch(error => log(`旧插件快照稍后可清理：${error.message}`))
      log('插件同步完成；未重新下载或构建 DSH 源码')
    } catch (error) {
      await desktopDeployment?.rollback()
      if (desktop && environment.build !== previousBuild) await this.restoreBuild(environment, paths, previousBuild)
      if (pluginsSwapped) await rm(paths.plugins, { recursive: true, force: true })
      if (pluginsBackedUp && await exists(previousPlugins)) await rename(previousPlugins, paths.plugins)
      throw error
    } finally {
      await rm(staging, { recursive: true, force: true })
    }
  }

  async restoreBuild(environment, paths, previousBuild) {
    environment.build = previousBuild
    if (previousBuild) await writeJsonAtomic(paths.buildManifest, previousBuild)
    else await rm(paths.buildManifest, { force: true })
    await this.store.save()
  }

  async resolveProfileStore(paths, environment, log = () => {}) {
    const modulesFile = join(paths.home, 'profiles', environment.profile, 'node_modules', '.modules.yaml')
    if (await exists(modulesFile)) {
      try {
        const metadata = JSON.parse(await readFile(modulesFile, 'utf8'))
        if (metadata.storeDir) {
          const storeDir = /^v\d+$/i.test(basename(metadata.storeDir)) ? dirname(metadata.storeDir) : metadata.storeDir
          if (await exists(storeDir)) {
            if (resolve(storeDir) !== resolve(paths.store)) log(`复用该实例 Profile 已绑定的 pnpm Store：${storeDir}`)
            return storeDir
          }
        }
      } catch {
        // Older pnpm versions may write YAML instead of JSON; use manifest fallback below.
      }
    }
    const legacyStore = environment.build?.isolation?.store
    if (legacyStore && await exists(legacyStore)) {
      log(`复用该实例原有的 pnpm Store：${legacyStore}`)
      return legacyStore
    }
    return paths.store
  }

  async preparePluginSnapshots(plugins, stagingPlugins, finalPlugins, log = () => {}) {
    await mkdir(stagingPlugins, { recursive: true })
    const details = new Map()
    for (const plugin of plugins) {
      const source = await this.resolvePluginSource(plugin)
      if (!source) {
        details.set(plugin.id, {
          installSpec: plugin.spec,
          packageName: plugin.packageName || inferPackageName(plugin.spec),
          isolatedSnapshot: false,
        })
        continue
      }
      if (!(await exists(join(source, 'package.json')))) {
        throw new Error(`本地插件 ${plugin.name} 缺少 package.json：${source}`)
      }
      const manifest = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'))
      const packageName = plugin.packageName || manifest.name
      if (!packageName) throw new Error(`本地插件 ${plugin.name} 的 package.json 缺少 name`)
      plugin.packageName ||= packageName
      const destination = assertInside(stagingPlugins, join(stagingPlugins, plugin.id), '插件快照目录')
      log(`快照本地插件 ${plugin.name}`)
      await cp(source, destination, {
        recursive: true,
        force: true,
        filter: candidate => {
          const segments = relative(source, candidate).split(/[\\/]/).filter(Boolean)
          return !segments.some(segment => ['.git', '.runtime', 'node_modules', 'coverage'].includes(segment))
        },
      })
      details.set(plugin.id, {
        installSpec: `link:${join(finalPlugins, plugin.id).replaceAll('\\', '/')}`,
        packageName,
        isolatedSnapshot: true,
      })
    }
    return details
  }

  async linkPluginRuntimeDependencies(pluginDetails, paths, log = () => {}) {
    const runtimeModules = join(paths.source, 'node_modules')
    if (!(await exists(runtimeModules))) return
    let workspacePackages
    for (const [pluginId, details] of pluginDetails) {
      if (!details.isolatedSnapshot) continue
      const pluginModules = assertInside(paths.plugins, join(paths.plugins, pluginId, 'node_modules'), '插件依赖解析桥')
      await rm(pluginModules, { recursive: true, force: true })
      await mkdir(pluginModules, { recursive: true })
      const manifest = JSON.parse(await readFile(join(paths.plugins, pluginId, 'package.json'), 'utf8'))
      const peers = Object.keys(manifest.peerDependencies ?? {})
      let linked = 0
      for (const name of peers) {
        const rootDependency = join(runtimeModules, ...name.split('/'))
        const hoistedDependency = join(runtimeModules, '.pnpm', 'node_modules', ...name.split('/'))
        const rootTarget = await exists(rootDependency)
          ? rootDependency
          : await exists(hoistedDependency) ? hoistedDependency : undefined
        if (workspacePackages === undefined && rootTarget === undefined) {
          workspacePackages = await collectWorkspacePackages(paths.source)
        }
        const target = rootTarget ?? workspacePackages?.get(name)
        if (target === undefined) {
          log(`插件 ${pluginId} 的 Peer 依赖 ${name} 不属于宿主依赖树，跳过运行时关联`)
          continue
        }
        const dependencyLink = join(pluginModules, ...name.split('/'))
        await mkdir(dirname(dependencyLink), { recursive: true })
        await symlink(target, dependencyLink, process.platform === 'win32' ? 'junction' : 'dir')
        linked += 1
      }
      log(`为插件 ${pluginId} 关联 ${linked} 个实例 DSH Peer 依赖`)
    }
  }

  async resolvePluginSource(plugin) {
    if (plugin.source?.kind === 'git') return resolve(plugin.source.managedLocation || this.store.pluginSourceRoot(plugin.id))
    if (plugin.source?.kind === 'local') return resolve(plugin.source.location)
    if (plugin.spec.startsWith('link:')) return resolve(this.store.workspaceRoot, plugin.spec.slice('link:'.length))
    return undefined
  }

  async remove(environmentId, mode = 'archive') {
    const environment = this.store.findEnvironment(environmentId)
    if (this.status(environment) === 'running') throw new Error('请先停止实例再删除')
    const paths = this.paths(environment)
    if (mode === 'archive') {
      let archived
      if (await exists(paths.root)) {
        await mkdir(this.store.archiveRoot(), { recursive: true })
        archived = join(this.store.archiveRoot(), `${environment.id}-${Date.now()}`)
        await rename(paths.root, archived)
      }
      await this.store.removeEnvironment(environment.id)
      await this.store.record('environment.archived', archived ? `${environment.name} 已归档到 ${archived}` : `${environment.name} 已移除（尚无实例文件）`, environment.id)
      return { mode, archived }
    }
    if (mode !== 'purge') throw new Error(`不支持的删除方式：${mode}`)
    await rm(paths.root, { recursive: true, force: true })
    await this.store.removeEnvironment(environment.id)
    await this.store.record('environment.purged', `${environment.name} 的实例文件已彻底删除`, environment.id)
    return { mode }
  }

  async cloneVersion(version, destination, logFile, log) {
    const { source } = version
    if (source.kind === 'local-git' && !(await exists(join(source.location, '.git')))) {
      throw new Error(`本地 Git 源不存在：${source.location}`)
    }
    const gitOptions = process.platform === 'win32' ? ['-c', 'core.longpaths=true'] : []
    const cloneArgs = [...gitOptions, 'clone', '--no-checkout']
    if (source.kind === 'local-git') cloneArgs.push('--no-local', '--quiet')
    cloneArgs.push(source.location, destination)
    await runCommand({ file: 'git', args: cloneArgs }, { logFile, onLine: log })
    await runCommand({ file: 'git', args: [...gitOptions, 'checkout', '--detach', source.ref] }, {
      cwd: destination,
      logFile,
      onLine: log,
    })
  }

  async start(environmentId) {
    const environment = this.store.findEnvironment(environmentId)
    if (this.status(environment) === 'running') return environment.process
    const drift = this.configurationDrift(environment)
    if (drift === 'unbuilt') throw new Error('环境尚未构建')
    if (drift === 'core') throw new Error('DSH 版本或补丁已变化，请先重新构建')
    if (drift === 'plugins') throw new Error('插件配置已变化，请先同步插件')
    const paths = this.paths(environment)
    if (!(await exists(paths.buildManifest)) || !(await exists(paths.source))) {
      throw new Error('环境尚未构建')
    }
    const version = this.store.findVersion(environment.versionId)
    if (version.adapterStatus === 'inherited') {
      throw new Error(`${version.name} 的命令适配器尚未复核，请先在“版本与扩展”中完成复核`)
    }
    const target = environment.target ?? 'web'
    validateTarget(target, environment.port, version)
    const desktop = target === 'desktop'
    if (desktop && await desktopPluginDeploymentPending(paths.profile)) {
      throw new Error('Desktop 插件部署上次未完成，请重新同步插件')
    }
    await Promise.all(environmentPorts(environment).map(port => assertPortAvailable(port)))
    await this.ensureRuntimeDirectories(paths)
    if (desktop) await this.linkDesktopUserData(paths)
    const logOffset = await fileSize(paths.runLog)
    const command = materializeRecipe(desktop ? version.recipes.desktopStart : version.recipes.start, this.variables(environment, paths))
    const pid = await spawnDetached(command, {
      cwd: paths.source,
      env: desktop ? this.desktopEnvironment(environment, paths) : this.runtimeEnvironment(paths),
      logFile: paths.runLog,
    })
    environment.process = { pid, startedAt: nowIso(), command, logOffset }
    try {
      await this.store.record('environment.started', `${environment.name} 已启动`, environment.id)
    } catch (error) {
      await stopProcessTree(pid)
      environment.process = undefined
      throw error
    }
    return environment.process
  }

  async stop(environmentId) {
    const environment = this.store.findEnvironment(environmentId)
    if (environment.process?.pid) await stopProcessTree(environment.process.pid)
    environment.process = undefined
    await this.store.record('environment.stopped', `${environment.name} 已停止`, environment.id)
  }

  async authenticatedUrl(environmentId, { attempts = 100, intervalMs = 100 } = {}) {
    const environment = this.store.findEnvironment(environmentId)
    if (environment.target === 'desktop') throw new Error('Desktop 实例通过本地窗口打开')
    if (this.status(environment) !== 'running') throw new Error('实例尚未运行')
    const paths = this.paths(environment)
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const content = await readLogFrom(paths.runLog, environment.process?.logOffset ?? 0)
      const url = findAuthenticatedWebUrl(content, environment.port)
      if (url) return url
      if (!isProcessRunning(environment.process?.pid)) break
      if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, intervalMs))
    }
    throw new Error('暂未读取到 DSH Web 认证地址，请稍后重试或查看运行日志')
  }

  async readLog(environmentId, kind = 'runtime') {
    const environment = this.store.findEnvironment(environmentId)
    const paths = this.paths(environment)
    const file = kind === 'build' ? paths.buildLog : paths.runLog
    if (!(await exists(file))) return ''
    const content = await readFile(file, 'utf8')
    return content.slice(-100_000)
  }
}

async function fileSize(file) {
  try {
    return (await stat(file)).size
  } catch (error) {
    if (error?.code === 'ENOENT') return 0
    throw error
  }
}

async function readLogFrom(file, offset) {
  try {
    const content = await readFile(file)
    return content.subarray(Math.min(offset, content.length)).toString('utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return ''
    throw error
  }
}

export function findAuthenticatedWebUrl(content, port) {
  const matches = [...String(content).matchAll(/^dsh web:\s+(https?:\/\/\S+)\s*$/gmu)]
  for (const match of matches.reverse()) {
    try {
      const candidate = new URL(match[1])
      if (candidate.protocol !== 'http:' || candidate.hostname !== '127.0.0.1' || candidate.port !== String(port) || candidate.pathname !== '/') continue
      if (!candidate.searchParams.get('token')) continue
      return candidate.href
    } catch {}
  }
  return undefined
}

export function inferPackageName(spec = '') {
  if (!spec || /^(?:link|file|git|github|https?):/i.test(spec) || /^[./\\]/.test(spec)) return undefined
  if (spec.startsWith('@')) {
    const separator = spec.indexOf('@', 1)
    return separator === -1 ? spec : spec.slice(0, separator)
  }
  const separator = spec.indexOf('@')
  return separator === -1 ? spec : spec.slice(0, separator)
}

export function pluginSignature(plugin) {
  return JSON.stringify({
    spec: plugin.spec,
    packageName: plugin.packageName,
    source: plugin.source,
  })
}

async function collectWorkspacePackages(root) {
  const packages = new Map()
  const queue = [root]
  const skipped = new Set(['.git', '.runtime', 'coverage', 'dist', 'lib', 'node_modules'])
  while (queue.length > 0) {
    const directory = queue.pop()
    let entries
    try {
      entries = await readdir(directory, { withFileTypes: true })
    } catch {
      continue
    }
    const manifestEntry = entries.find(entry => entry.isFile() && entry.name === 'package.json')
    if (manifestEntry !== undefined) {
      try {
        const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'))
        if (typeof manifest.name === 'string' && !packages.has(manifest.name)) packages.set(manifest.name, directory)
      } catch {}
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !skipped.has(entry.name)) queue.push(join(directory, entry.name))
    }
  }
  return packages
}

export async function assertPortAvailable(port, host = '127.0.0.1') {
  await new Promise((resolvePromise, reject) => {
    const probe = createServer()
    probe.unref()
    probe.once('error', error => {
      if (error.code === 'EADDRINUSE') {
        reject(new Error(`端口 ${port} 已被其他进程占用，请为该环境选择独立端口`))
      } else {
        reject(error)
      }
    })
    probe.listen({ host, port, exclusive: true }, () => {
      probe.close(error => error ? reject(error) : resolvePromise())
    })
  })
}
