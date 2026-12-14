import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createPortableCopy, sanitizePortableState, shouldIncludePortableRelative } from '../src/core/portable-copy.mjs'

test('portable copy excludes re-creatable and linked dependency trees', () => {
  assert.equal(shouldIncludePortableRelative('packages/plugin/src/index.js'), true)
  assert.equal(shouldIncludePortableRelative('node_modules/pkg/index.js'), false)
  assert.equal(shouldIncludePortableRelative('.reference/dsh/node_modules/pkg/index.js'), false)
  assert.equal(shouldIncludePortableRelative('.runtime/environment-manager/environments/demo/source/package.json'), false)
  assert.equal(shouldIncludePortableRelative('.runtime/environment-manager/environments/demo/dsh-home/settings.yaml'), true)
  assert.equal(shouldIncludePortableRelative('.runtime/environment-manager/environments/demo/dsh-home/profiles/node_modules/pkg'), false)
})

test('portable state keeps configuration but invalidates machine-specific builds', () => {
  const source = {
    environments: [{ id: 'demo', process: { pid: 12 }, build: { versionId: 'version' } }],
    activity: [],
  }
  const result = sanitizePortableState(source, '2026-09-17T00:00:00.000Z')
  assert.equal(result.environments[0].process, undefined)
  assert.equal(result.environments[0].build, undefined)
  assert.equal(result.environments[0].relocation.requiresRebuild, true)
  assert.equal(source.environments[0].process.pid, 12)
})

test('portable copy preserves user data and skips rebuildable instance files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-portable-copy-'))
  const source = join(root, 'source')
  const destination = join(root, 'destination')
  try {
    await mkdir(join(source, 'packages', 'plugin'), { recursive: true })
    await mkdir(join(source, 'node_modules', 'dependency'), { recursive: true })
    await mkdir(join(source, '.runtime', 'environment-manager', 'environments', 'demo', 'source'), { recursive: true })
    await mkdir(join(source, '.runtime', 'environment-manager', 'environments', 'demo', 'dsh-home'), { recursive: true })
    await mkdir(join(source, '.runtime', 'environment-manager', 'environments', 'demo', 'electron-user-data'), { recursive: true })
    await writeFile(join(source, 'packages', 'plugin', 'index.js'), 'export {}\n', 'utf8')
    await writeFile(join(source, 'node_modules', 'dependency', 'index.js'), 'ignored\n', 'utf8')
    await writeFile(join(source, '.runtime', 'environment-manager', 'environments', 'demo', 'source', 'package.json'), '{}\n', 'utf8')
    await writeFile(join(source, '.runtime', 'environment-manager', 'environments', 'demo', 'dsh-home', 'settings.yaml'), 'theme: light\n', 'utf8')
    await writeFile(join(source, '.runtime', 'environment-manager', 'environments', 'demo', 'electron-user-data', 'Preferences'), '{}\n', 'utf8')
    await writeFile(join(source, '.runtime', 'environment-manager', 'manager.json'), JSON.stringify({
      schemaVersion: 2,
      environments: [{ id: 'demo', target: 'desktop', process: { pid: 12 }, build: { versionId: 'version' } }],
      activity: [],
    }), 'utf8')

    await createPortableCopy({ workspaceRoot: source, destination })
    assert.equal(await readFile(join(destination, 'packages', 'plugin', 'index.js'), 'utf8'), 'export {}\n')
    assert.equal(await readFile(join(destination, '.runtime', 'environment-manager', 'environments', 'demo', 'dsh-home', 'settings.yaml'), 'utf8'), 'theme: light\n')
    assert.equal(await readFile(join(destination, '.runtime', 'environment-manager', 'environments', 'demo', 'electron-user-data', 'Preferences'), 'utf8'), '{}\n')
    await assert.rejects(readFile(join(destination, 'node_modules', 'dependency', 'index.js')), /ENOENT/)
    await assert.rejects(readFile(join(destination, '.runtime', 'environment-manager', 'environments', 'demo', 'source', 'package.json')), /ENOENT/)
    const manager = JSON.parse(await readFile(join(destination, '.runtime', 'environment-manager', 'manager.json'), 'utf8'))
    assert.equal(manager.environments[0].build, undefined)
    assert.equal(manager.environments[0].target, 'desktop')
    assert.equal(manager.environments[0].relocation.requiresRebuild, true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
