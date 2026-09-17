import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { parsePackageManager, SharedCacheManager } from '../src/core/shared-cache.mjs'

test('package manager requirements ignore integrity suffixes', () => {
  assert.deepEqual(parsePackageManager('pnpm@11.7.0+sha512.example'), { name: 'pnpm', version: '11.7.0' })
  assert.equal(parsePackageManager(''), undefined)
})

test('shared cache reuses the workspace pnpm store and imports Corepack only once', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-shared-cache-'))
  try {
    const workspaceRoot = join(root, 'workspace')
    const dataRoot = join(root, 'data')
    const localAppData = join(root, 'local-app-data')
    const source = join(root, 'source')
    const workspaceStore = join(workspaceRoot, '.pnpm-store')
    const cachedPnpm = join(localAppData, 'node', 'corepack', 'v1', 'pnpm', '11.7.0')
    await Promise.all([mkdir(workspaceStore, { recursive: true }), mkdir(cachedPnpm, { recursive: true }), mkdir(source, { recursive: true })])
    await writeFile(join(cachedPnpm, 'marker.txt'), 'cached', 'utf8')
    await writeFile(join(source, 'package.json'), '{"packageManager":"pnpm@11.7.0"}\n', 'utf8')
    const store = { dataRoot, workspaceRoot }
    const cache = new SharedCacheManager(store, { environment: { LOCALAPPDATA: localAppData }, platform: 'win32' })
    const lines = []
    await cache.prepareForSource(source, line => lines.push(line))
    assert.equal(cache.paths.pnpmStore, workspaceStore)
    assert.equal(await readFile(join(cache.paths.corepack, 'v1', 'pnpm', '11.7.0', 'marker.txt'), 'utf8'), 'cached')
    assert.match(lines[0], /从本机缓存导入/)
    lines.length = 0
    await cache.prepareForSource(source, line => lines.push(line))
    assert.match(lines[0], /复用共享工具缓存/)
    assert.equal(cache.environmentVariables().npm_config_store_dir, workspaceStore)
    assert.equal(cache.environmentVariables().COREPACK_DEFAULT_TO_LATEST, '0')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
