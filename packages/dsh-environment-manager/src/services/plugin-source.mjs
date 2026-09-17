import { mkdir, readFile, rename, rm } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join, resolve } from 'node:path'
import { assertInside, exists, makeId } from '../core/util.mjs'
import { runCommand } from '../core/command.mjs'

const execFileAsync = promisify(execFile)

export class PluginSourceManager {
  constructor(store) {
    this.store = store
  }

  async register(input, log = () => {}) {
    const kind = input.sourceKind || inferSourceKind(input.spec)
    if (kind === 'npm') {
      return this.store.registerPlugin({ ...input, source: { kind: 'npm' }, spec: input.spec })
    }
    if (kind === 'local') {
      const location = resolve(input.sourceLocation || String(input.spec || '').replace(/^link:/, ''))
      const packageName = await readPackageName(location)
      return this.store.registerPlugin({
        ...input,
        packageName: input.packageName || packageName,
        spec: `link:${location.replaceAll('\\', '/')}`,
        source: { kind: 'local', location },
      })
    }
    if (kind !== 'git') throw new Error(`不支持的插件来源：${kind}`)
    const location = String(input.sourceLocation || '').trim()
    const ref = String(input.sourceRef || 'HEAD').trim()
    if (!location) throw new Error('Git 插件缺少仓库地址')
    const destination = this.store.pluginSourceRoot(input.id)
    const parent = resolve(this.store.dataRoot, 'plugin-sources')
    const staging = assertInside(parent, join(parent, `.staging-${makeId()}`), '插件源码临时目录')
    const backup = assertInside(parent, join(parent, `.previous-${makeId()}`), '插件源码备份目录')
    await mkdir(parent, { recursive: true })
    let backedUp = false
    let swapped = false
    try {
      log(`拉取插件源码 ${location} @ ${ref}`)
      await runCommand({ file: 'git', args: ['clone', '--no-checkout', location, staging] }, { onLine: log })
      await runCommand({ file: 'git', args: ['checkout', '--detach', ref] }, { cwd: staging, onLine: log })
      const { stdout } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: staging, encoding: 'utf8', windowsHide: true })
      const commit = stdout.trim()
      const packageName = await readPackageName(staging)
      if (await exists(destination)) {
        await rename(destination, backup)
        backedUp = true
      }
      await rename(staging, destination)
      swapped = true
      const plugin = await this.store.registerPlugin({
        ...input,
        packageName: input.packageName || packageName,
        spec: `link:${destination.replaceAll('\\', '/')}`,
        source: { kind: 'git', location, requestedRef: ref, ref: commit, managedLocation: destination },
      })
      await rm(backup, { recursive: true, force: true })
      return plugin
    } catch (error) {
      await rm(staging, { recursive: true, force: true })
      if (swapped) await rm(destination, { recursive: true, force: true })
      if (backedUp && await exists(backup)) await rename(backup, destination)
      throw error
    }
  }

  async remove(plugin) {
    if (plugin.source?.kind === 'git') {
      await rm(this.store.pluginSourceRoot(plugin.id), { recursive: true, force: true })
    }
  }
}

function inferSourceKind(spec = '') {
  if (String(spec).startsWith('link:')) return 'local'
  return 'npm'
}

async function readPackageName(directory) {
  const file = join(directory, 'package.json')
  if (!(await exists(file))) throw new Error(`插件源码缺少 package.json：${directory}`)
  const manifest = JSON.parse(await readFile(file, 'utf8'))
  if (!manifest.name) throw new Error(`插件 package.json 缺少 name：${file}`)
  return manifest.name
}
