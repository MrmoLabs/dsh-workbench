import { isAbsolute, relative, resolve, sep } from 'node:path'

const WORKSPACE_PREFIX = '@workspace/'
const DATA_PREFIX = '@data/'

export class PortablePathCodec {
  constructor({ workspaceRoot, dataRoot }) {
    this.workspaceRoot = resolve(workspaceRoot)
    this.dataRoot = resolve(dataRoot)
  }

  encode(path) {
    if (!isAbsolutePath(path)) return path
    const absolute = resolve(path)
    if (isInside(this.dataRoot, absolute)) return `${DATA_PREFIX}${portableRelative(this.dataRoot, absolute)}`
    if (isInside(this.workspaceRoot, absolute)) return `${WORKSPACE_PREFIX}${portableRelative(this.workspaceRoot, absolute)}`
    return path
  }

  decode(path) {
    if (typeof path !== 'string') return path
    if (path.startsWith(WORKSPACE_PREFIX)) return resolvePortable(this.workspaceRoot, path.slice(WORKSPACE_PREFIX.length))
    if (path.startsWith(DATA_PREFIX)) return resolvePortable(this.dataRoot, path.slice(DATA_PREFIX.length))
    return this.rebaseLegacyManagedPath(path)
  }

  encodeLinkSpec(spec) {
    if (typeof spec !== 'string' || !spec.startsWith('link:')) return spec
    return `link:${this.encode(spec.slice('link:'.length))}`
  }

  decodeLinkSpec(spec) {
    if (typeof spec !== 'string' || !spec.startsWith('link:')) return spec
    return `link:${this.decode(spec.slice('link:'.length))}`
  }

  rebaseLegacyManagedPath(path) {
    if (!isAbsolutePath(path)) return path
    const normalized = String(path).replaceAll('\\', '/')
    const dataMarker = '/.runtime/environment-manager/'
    const dataIndex = normalized.toLowerCase().indexOf(dataMarker)
    if (dataIndex !== -1) return resolvePortable(this.dataRoot, normalized.slice(dataIndex + dataMarker.length))
    for (const marker of ['/patches/', '/packages/', '/.reference/', '/.pnpm-store/']) {
      const index = normalized.toLowerCase().indexOf(marker)
      if (index !== -1) return resolvePortable(this.workspaceRoot, normalized.slice(index + 1))
    }
    return path
  }
}

export function serializeManagerState(state, codec) {
  const output = structuredClone(state)
  visitCatalogPaths(output, codec, 'encode')
  visitEnvironmentPaths(output, codec, 'encode')
  return output
}

export function hydrateManagerState(state, codec) {
  visitCatalogPaths(state, codec, 'decode')
  visitEnvironmentPaths(state, codec, 'decode')
  return state
}

function visitCatalogPaths(state, codec, method) {
  for (const version of state.catalog?.versions ?? []) {
    if (version.source?.kind === 'local-git') version.source.location = codec[method](version.source.location)
  }
  for (const patch of state.catalog?.patches ?? []) patch.file = codec[method](patch.file)
  for (const plugin of state.catalog?.plugins ?? []) {
    plugin.spec = codec[`${method}LinkSpec`](plugin.spec)
    if (plugin.source?.kind === 'local') plugin.source.location = codec[method](plugin.source.location)
    if (plugin.source?.managedLocation) plugin.source.managedLocation = codec[method](plugin.source.managedLocation)
  }
}

function visitEnvironmentPaths(state, codec, method) {
  for (const environment of state.environments ?? []) {
    const build = environment.build
    if (!build) continue
    for (const key of ['source', 'dshHome', 'store', 'cache', 'temp', 'plugins', 'electronUserData']) {
      if (build.isolation?.[key]) build.isolation[key] = codec[method](build.isolation[key])
    }
    for (const key of ['corepack', 'npm', 'pnpmStore']) {
      if (build.sharedCache?.[key]) build.sharedCache[key] = codec[method](build.sharedCache[key])
    }
    for (const plugin of build.plugins ?? []) {
      plugin.sourceSpec = codec[`${method}LinkSpec`](plugin.sourceSpec)
      plugin.installSpec = codec[`${method}LinkSpec`](plugin.installSpec)
    }
  }
}

function isAbsolutePath(value) {
  return typeof value === 'string' && (isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value))
}

function isInside(root, target) {
  const suffix = relative(root, target)
  return suffix === '' || (!suffix.startsWith('..') && !isAbsolute(suffix))
}

function portableRelative(root, target) {
  return relative(root, target).split(sep).join('/')
}

function resolvePortable(root, suffix) {
  const target = resolve(root, suffix.replaceAll('/', sep))
  if (!isInside(root, target)) throw new Error('便携路径超出允许目录')
  return target
}
