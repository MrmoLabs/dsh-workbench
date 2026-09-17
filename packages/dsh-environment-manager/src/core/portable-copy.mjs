import { cp, lstat, mkdir, readFile, rename, rm } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import crypto from 'node:crypto'
import { exists, nowIso, writeJsonAtomic } from './util.mjs'

const REBUILDABLE_ENVIRONMENT_ENTRIES = new Set([
  'source',
  'plugins',
  'cache',
  'temp',
  'pnpm-home',
  'pnpm-store',
  'logs',
  'build.json',
])

export function shouldIncludePortableRelative(relativePath) {
  const normalized = relativePath.replaceAll('\\', '/').replace(/^\.\//, '')
  if (!normalized) return true
  const segments = normalized.split('/')
  if (segments.includes('node_modules') || segments.includes('coverage')) return false
  if (segments[0] === '.work' || segments[0] === 'lib') return false

  if (segments[0] === '.runtime'
    && segments[1] === 'environment-manager'
    && segments[2] === 'environments'
    && segments.length >= 5
    && REBUILDABLE_ENVIRONMENT_ENTRIES.has(segments[4])) {
    return false
  }
  return true
}

export function sanitizePortableState(state, createdAt = nowIso()) {
  const copy = structuredClone(state)
  for (const environment of copy.environments ?? []) {
    const hadBuild = Boolean(environment.build)
    delete environment.process
    delete environment.build
    if (hadBuild) {
      environment.relocation = {
        requiresRebuild: true,
        reason: 'portable-copy',
        detectedAt: createdAt,
      }
    }
  }
  copy.activity ??= []
  copy.activity.unshift({
    id: crypto.randomUUID(),
    type: 'manager.portable-copy-created',
    message: '已创建便携副本；已构建实例需在目标电脑重建',
    subject: 'manager',
    at: createdAt,
  })
  return copy
}

export async function createPortableCopy({ workspaceRoot, destination }) {
  const sourceRoot = resolve(workspaceRoot)
  const destinationRoot = resolve(destination)
  if (!isAbsolute(destinationRoot)) throw new Error('便携副本目标必须是绝对路径')
  const destinationFromSource = relative(sourceRoot, destinationRoot)
  if (!destinationFromSource || (!destinationFromSource.startsWith('..') && !isAbsolute(destinationFromSource))) {
    throw new Error('便携副本不能创建在当前项目目录内部')
  }
  if (await exists(destinationRoot)) throw new Error(`目标目录已存在：${destinationRoot}`)

  const staging = `${destinationRoot}.partial-${crypto.randomUUID()}`
  await mkdir(dirname(destinationRoot), { recursive: true })
  try {
    await cp(sourceRoot, staging, {
      recursive: true,
      force: false,
      errorOnExist: true,
      preserveTimestamps: true,
      verbatimSymlinks: true,
      filter: async candidate => {
        const candidateRelative = relative(sourceRoot, candidate)
        if (!shouldIncludePortableRelative(candidateRelative)) return false
        if (!candidateRelative) return true
        const item = await lstat(candidate)
        return !item.isSymbolicLink()
      },
    })

    const managerState = resolve(staging, '.runtime', 'environment-manager', 'manager.json')
    if (await exists(managerState)) {
      const state = JSON.parse(await readFile(managerState, 'utf8'))
      await writeJsonAtomic(managerState, sanitizePortableState(state))
    }
    await writeJsonAtomic(resolve(staging, 'PORTABLE_COPY.json'), {
      schemaVersion: 1,
      createdAt: nowIso(),
      sourceWorkspace: sourceRoot,
      rebuildRequired: true,
      excluded: ['node_modules', 'environment source/build caches', 'logs', 'temporary files', 'reparse points'],
    })
    await rename(staging, destinationRoot)
    return destinationRoot
  } catch (error) {
    await rm(staging, { recursive: true, force: true })
    throw error
  }
}
