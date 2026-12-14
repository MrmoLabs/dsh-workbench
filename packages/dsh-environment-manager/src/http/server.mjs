import { createServer } from 'node:http'
import { mkdir, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sha256File } from '../core/util.mjs'
import { installDesktopThreadMap } from '../services/desktop-threadmap.mjs'

const publicRoot = resolve(fileURLToPath(new URL('../../public/', import.meta.url)))
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
}

function send(response, status, body, type = 'application/json; charset=utf-8') {
  response.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(type.startsWith('application/json') ? JSON.stringify(body) : body)
}

async function readBody(request) {
  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > 1_000_000) throw new Error('请求内容过大')
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function readBuffer(request, limit = 5 * 1024 * 1024) {
  const chunks = []
  let length = 0
  for await (const chunk of request) {
    length += chunk.length
    if (length > limit) throw new Error('图片不能超过 5 MB')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export function createManagerServer({ store, manager, officialSources, pluginSources, jobs, host, port }) {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || `${host}:${port}`}`)
      if (url.pathname.startsWith('/api/')) {
        await handleApi(request, response, url, { store, manager, officialSources, pluginSources, jobs })
        return
      }
      await serveStatic(response, url.pathname)
    } catch (error) {
      send(response, 400, { error: error instanceof Error ? error.message : String(error) })
    }
  })
  return {
    server,
    listen: () => new Promise((resolve, reject) => {
      server.once('error', reject)
      server.listen(port, host, () => resolve(server.address()))
    }),
    close: () => new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve())
      server.closeAllConnections?.()
    }),
  }
}

async function handleApi(request, response, url, context) {
  const { store, manager, officialSources, pluginSources, jobs } = context
  const parts = url.pathname.split('/').filter(Boolean)
  const method = request.method ?? 'GET'
  if (method === 'GET' && url.pathname === '/api/state') {
    const state = store.get()
    send(response, 200, {
      schemaVersion: state.schemaVersion,
      settings: state.settings,
      resolvedSettings: {
        workspaceRoot: store.workspaceRoot,
        dataRoot: store.dataRoot,
        paths: Object.fromEntries(Object.entries(state.settings.paths).map(([key, value]) => [key, store.resolveConfiguredPath(value)])),
      },
      catalog: state.catalog,
      official: {
        ...state.official,
        tags: state.official.tags.map(tag => {
          const version = state.catalog.versions.find(item => item.id === tag.id)
          return {
            ...tag,
            registered: Boolean(version),
            downloaded: version?.officialTag === tag.tag && version?.source?.kind === 'local-git',
            adapterStatus: version?.adapterStatus,
          }
        }),
      },
      environments: state.environments.map(item => ({
        ...item,
        status: manager.status(item),
        configurationDrift: manager.configurationDrift(item),
      })),
      activity: state.activity,
      jobs: jobs.list(),
      dataRoot: store.dataRoot,
      sharedCache: manager.cache.describe(),
      desktopThreadMapAvailable: process.platform === 'win32',
    })
    return
  }
  if (method === 'GET' && parts[1] === 'jobs' && parts[2]) {
    send(response, 200, jobs.get(parts[2]))
    return
  }
  if (parts[1] === 'catalog' && parts[2] === 'plugins' && parts[3] && parts[4] === 'media') {
    const pluginId = decodeURIComponent(parts[3])
    const plugin = store.get().catalog.plugins.find(item => item.id === pluginId)
    if (!plugin) throw new Error(`找不到插件：${pluginId}`)
    if (method === 'PUT' && parts.length === 5) {
      const mimeType = String(request.headers['content-type'] || '').split(';')[0]
      const extension = ({ 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' })[mimeType]
      if (!extension) throw new Error('仅支持 PNG、JPEG 和 WebP 图片')
      const buffer = await readBuffer(request)
      if (!buffer.length) throw new Error('截图文件为空')
      const media = { id: crypto.randomUUID(), file: `${crypto.randomUUID()}${extension}`, mimeType, name: decodeURIComponent(String(request.headers['x-file-name'] || 'plugin-screenshot')), createdAt: new Date().toISOString() }
      await mkdir(store.pluginMediaRoot(pluginId), { recursive: true })
      await writeFile(join(store.pluginMediaRoot(pluginId), media.file), buffer)
      try {
        await store.addPluginMedia(pluginId, media)
      } catch (error) {
        await rm(join(store.pluginMediaRoot(pluginId), media.file), { force: true })
        throw error
      }
      send(response, 201, media)
      return
    }
    const mediaId = decodeURIComponent(parts[5] || '')
    const media = plugin.media?.find(item => item.id === mediaId)
    if (!media) throw new Error('找不到插件截图')
    const file = join(store.pluginMediaRoot(pluginId), media.file)
    if (method === 'GET') {
      const content = await readFile(file)
      send(response, 200, content, media.mimeType)
      return
    }
    if (method === 'DELETE') {
      await store.removePluginMedia(pluginId, mediaId)
      await rm(file, { force: true })
      send(response, 200, { ok: true })
      return
    }
    if (method === 'POST' && parts[6] === 'cover') {
      send(response, 200, await store.setPluginCover(pluginId, mediaId))
      return
    }
  }
  if (method === 'POST' && parts[1] === 'jobs' && parts[2] && ['pause', 'resume', 'cancel'].includes(parts[3])) {
    const action = parts[3]
    const job = action === 'pause' ? jobs.pause(parts[2]) : action === 'resume' ? jobs.resume(parts[2]) : await jobs.cancel(parts[2])
    send(response, 200, job)
    return
  }
  if (method === 'POST' && url.pathname === '/api/official/check') {
    const job = jobs.create('official-check', 'official-tags', log => officialSources.check(log))
    send(response, 202, job)
    return
  }
  if (method === 'POST' && url.pathname === '/api/desktop/threadmap/install') {
    const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
    if (!loopback.includes(request.socket.remoteAddress)
      || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      || (request.headers.origin && request.headers.origin !== url.origin)
      || request.headers['content-type']?.split(';')[0] !== 'application/json') {
      send(response, 403, { error: '只能从本机 Workbench 页面安装 Desktop 插件' })
      return
    }
    send(response, 200, await installDesktopThreadMap(await readBody(request), store.dataRoot))
    return
  }
  if (method === 'POST' && url.pathname === '/api/settings') {
    send(response, 200, await store.updateSettings(await readBody(request)))
    return
  }
  if (method === 'POST' && parts[1] === 'official' && parts[2] === 'tags' && parts[3] && parts[4] === 'download') {
    const tag = decodeURIComponent(parts[3])
    const job = jobs.create(
      'official-download',
      tag,
      (log, options) => officialSources.download(tag, log, options),
      { onCancel: () => officialSources.cancelDownload(tag) },
    )
    send(response, 202, job)
    return
  }
  if (method === 'POST' && url.pathname === '/api/environments') {
    const input = await readBody(request)
    const editingId = input.editingId ? String(input.editingId) : ''
    if (editingId && editingId !== input.id) throw new Error('编辑实例时不能更改环境标识')
    const environment = await manager.withEnvironmentOperation(String(input.id ?? ''), () => {
      if (editingId) {
        const current = store.findEnvironment(editingId)
        if (manager.status(current) === 'running' && (current.port !== Number(input.port)
          || (current.target !== 'desktop' && current.profile !== (input.profile || 'web')))) {
          throw new Error('请先停止实例再修改端口或 Profile')
        }
      }
      return store.upsertEnvironment(input, { mode: editingId ? 'update' : 'create' })
    })
    send(response, 200, environment)
    return
  }
  if (method === 'DELETE' && parts[1] === 'environments' && parts[2] && parts.length === 3) {
    send(response, 200, await manager.withEnvironmentOperation(parts[2], () => manager.remove(parts[2], url.searchParams.get('mode') ?? 'archive')))
    return
  }
  if (method === 'DELETE' && parts[1] === 'environments' && parts[2] && ['patches', 'plugins'].includes(parts[3]) && parts[4]) {
    const kind = parts[3]
    const extensionId = decodeURIComponent(parts[4])
    const environment = await manager.withEnvironmentOperation(parts[2], () => {
      const current = store.findEnvironment(parts[2])
      if (manager.status(current) === 'running') throw new Error('请先停止实例再卸载补丁或插件')
      return store.removeEnvironmentExtension(current.id, kind, extensionId)
    })
    if (!environment.build) {
      send(response, 200, { environment, job: null })
      return
    }
    const label = kind === 'patches' ? '补丁' : '插件'
    const job = jobs.create(kind === 'plugins' ? 'plugin-sync' : 'build', environment.id, log => manager.withEnvironmentOperation(environment.id, async () => {
      if (kind === 'plugins') {
        log(`卸载${label} ${extensionId}：只更新实例 Profile`)
        await manager.syncPlugins(environment.id, log)
      } else {
        log(`卸载${label} ${extensionId}：补丁改变了 DSH 源码，需要从干净基线重建`)
        await manager.build(environment.id, { prepare: true }, log)
      }
    }))
    send(response, 202, { environment, job })
    return
  }
  if (method === 'POST' && parts[1] === 'environments' && parts[2] && parts[3] === 'build') {
    const environment = store.findEnvironment(parts[2])
    const options = await readBody(request)
    const job = jobs.create('build', environment.id, log => manager.withEnvironmentOperation(environment.id, () => manager.build(environment.id, options, log)))
    send(response, 202, job)
    return
  }
  if (method === 'POST' && parts[1] === 'environments' && parts[2] && parts[3] === 'plugins' && parts[4] === 'sync') {
    const environment = store.findEnvironment(parts[2])
    const job = jobs.create('plugin-sync', environment.id, log => manager.withEnvironmentOperation(environment.id, () => manager.syncPlugins(environment.id, log)))
    send(response, 202, job)
    return
  }
  if (method === 'POST' && parts[1] === 'environments' && parts[2] && parts[3] === 'start') {
    send(response, 200, await manager.withEnvironmentOperation(parts[2], () => manager.start(parts[2])))
    return
  }
  if (method === 'POST' && parts[1] === 'environments' && parts[2] && parts[3] === 'stop') {
    await manager.withEnvironmentOperation(parts[2], () => manager.stop(parts[2]))
    send(response, 200, { ok: true })
    return
  }
  if (method === 'POST' && parts[1] === 'environments' && parts[2] && parts[3] === 'restart') {
    const process = await manager.withEnvironmentOperation(parts[2], async () => {
      const environment = store.findEnvironment(parts[2])
      if (manager.configurationDrift(environment) !== 'current') throw new Error('请先完成构建或同步插件')
      await manager.stop(parts[2])
      return manager.start(parts[2])
    })
    send(response, 200, process)
    return
  }
  if (method === 'GET' && parts[1] === 'environments' && parts[2] && parts[3] === 'open') {
    const location = await manager.authenticatedUrl(parts[2])
    response.writeHead(302, { Location: location, 'Cache-Control': 'no-store' })
    response.end()
    return
  }
  if (method === 'GET' && parts[1] === 'environments' && parts[2] && parts[3] === 'logs') {
    send(response, 200, { content: await manager.readLog(parts[2], url.searchParams.get('kind') ?? 'runtime') })
    return
  }
  if (method === 'GET' && parts[1] === 'catalog' && parts[2] === 'versions' && parts[3] && parts[4] === 'source') {
    send(response, 200, await readVersionSource(store.findVersion(parts[3]), url.searchParams.get('path') ?? ''))
    return
  }
  if (method === 'POST' && parts[1] === 'catalog' && parts[2] === 'versions' && parts[3] && parts[4] === 'adapter-review') {
    send(response, 200, await store.reviewVersionAdapter(decodeURIComponent(parts[3]), await readBody(request)))
    return
  }
  if (method === 'POST' && parts[1] === 'catalog' && parts[2] === 'versions' && parts[3] && parts[4] === 'plugin-compatibility') {
    const input = await readBody(request)
    send(response, 200, {
      pluginIds: await store.inheritPluginCompatibility(
        decodeURIComponent(parts[3]),
        input.sourceVersionId,
        input.pluginIds,
        { status: input.status ?? 'pending' },
      ),
    })
    return
  }
  if (method === 'POST' && url.pathname === '/api/catalog/patches') {
    const input = await readBody(request)
    const digest = await sha256File(input.file)
    send(response, 200, await store.registerPatch(input, digest))
    return
  }
  if (method === 'POST' && url.pathname === '/api/catalog/plugins') {
    const input = await readBody(request)
    const job = jobs.create('plugin-source', input.id, log => pluginSources.register(input, log))
    send(response, 202, job)
    return
  }
  if (method === 'POST' && url.pathname === '/api/catalog/versions') {
    send(response, 200, await store.registerVersion(await readBody(request)))
    return
  }
  if (method === 'DELETE' && parts[1] === 'catalog' && ['versions', 'patches', 'plugins'].includes(parts[2]) && parts[3]) {
    const kind = parts[2]
    const item = await store.removeCatalogItem(kind, parts[3])
    if (kind === 'plugins') await pluginSources.remove(item)
    if (kind === 'plugins') await rm(store.pluginMediaRoot(item.id), { recursive: true, force: true })
    if (kind === 'versions' && item.source?.location && resolve(item.source.location) === resolve(store.sourceRoot(item.id))) {
      await rm(resolve(item.source.location), { recursive: true, force: true })
    }
    send(response, 200, { ok: true })
    return
  }
  send(response, 404, { error: '接口不存在' })
}

async function readVersionSource(version, requestedPath) {
  if (version.source?.kind !== 'local-git') throw new Error('该版本不是本地源码，无法浏览')
  const root = resolve(version.source.location)
  const target = resolve(root, requestedPath || '.')
  if (!isInside(root, target)) throw new Error('源码路径超出版本目录')
  const [realRoot, realTarget] = await Promise.all([realpath(root), realpath(target)])
  if (!isInside(realRoot, realTarget)) throw new Error('源码路径通过链接跳出了版本目录')
  const info = await stat(realTarget)
  const path = relative(root, target).replaceAll('\\', '/')
  if (info.isDirectory()) {
    const entries = await readdir(realTarget, { withFileTypes: true })
    return {
      type: 'directory',
      path,
      entries: entries
        .filter(entry => !['.git', 'node_modules'].includes(entry.name))
        .map(entry => ({ name: entry.name, type: entry.isDirectory() ? 'directory' : 'file' }))
        .sort((a, b) => a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'directory' ? -1 : 1),
    }
  }
  if (info.size > 300_000) return { type: 'file', path, size: info.size, binary: true }
  const buffer = await readFile(realTarget)
  if (buffer.includes(0)) return { type: 'file', path, size: info.size, binary: true }
  return { type: 'file', path, size: info.size, content: buffer.toString('utf8') }
}

function isInside(root, target) {
  if (!target) return false
  const rootPath = resolve(root)
  const targetPath = resolve(target)
  const prefix = rootPath.endsWith(sep) ? rootPath : `${rootPath}${sep}`
  return targetPath === rootPath || targetPath.startsWith(prefix)
}

async function serveStatic(response, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
  const target = resolve(publicRoot, relative)
  if (target !== publicRoot && !target.startsWith(`${publicRoot}\\`) && !target.startsWith(`${publicRoot}/`)) {
    send(response, 404, 'Not found', 'text/plain; charset=utf-8')
    return
  }
  try {
    const content = await readFile(target)
    send(response, 200, content, contentTypes[extname(target)] ?? 'application/octet-stream')
  } catch {
    const fallback = await readFile(join(publicRoot, 'index.html'))
    send(response, 200, fallback, contentTypes['.html'])
  }
}
