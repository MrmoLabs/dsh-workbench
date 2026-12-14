import assert from 'node:assert/strict'
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { hostname, tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { PortablePathCodec } from '../src/core/portable-paths.mjs'
import { ManagerStore } from '../src/persistence/store.mjs'

test('portable path codec rebases workspace and manager data paths', () => {
  const workspaceRoot = join(tmpdir(), 'dsh-portable-path-fixture')
  const dataRoot = join(workspaceRoot, '.runtime', 'environment-manager')
  const pluginPath = join(workspaceRoot, 'packages', 'plugin')
  const codec = new PortablePathCodec({ workspaceRoot, dataRoot })
  assert.equal(codec.encode(pluginPath), '@workspace/packages/plugin')
  assert.equal(codec.encode(join(dataRoot, 'sources', 'dsh')), '@data/sources/dsh')
  assert.equal(codec.decode('@workspace/patches/fix.patch'), join(workspaceRoot, 'patches', 'fix.patch'))
  assert.equal(codec.decodeLinkSpec('link:@workspace/packages/plugin'), `link:${pluginPath}`)
})

test('manager state survives moving the complete workspace', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manager-portable-'))
  try {
    const firstWorkspace = join(root, 'first', 'workspace')
    const firstData = join(firstWorkspace, '.runtime', 'environment-manager')
    await mkdir(firstWorkspace, { recursive: true })
    const first = new ManagerStore({ dataRoot: firstData, workspaceRoot: firstWorkspace })
    await first.load()
    await first.registerVersion({
      id: 'portable-version',
      name: 'Portable Version',
      source: { kind: 'local-git', location: join(firstData, 'sources', 'portable-version'), ref: 'abc123' },
      recipes: { start: { file: 'node', args: [] } },
    })
    await first.upsertEnvironment({ id: 'portable-env', name: 'Portable Env', versionId: 'portable-version', patchIds: [], pluginIds: [], port: 4500, profile: 'web' })
    first.findEnvironment('portable-env').process = { pid: 12345, startedAt: new Date().toISOString() }
    first.findEnvironment('portable-env').build = {
      versionId: 'portable-version',
      sourceRef: 'abc123',
      patches: [],
      plugins: [],
      builtAt: new Date().toISOString(),
    }
    await first.save()
    const stored = await readFile(first.stateFile, 'utf8')
    assert.match(stored, /@data\/sources\/portable-version/)
    assert.doesNotMatch(stored, new RegExp(firstData.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))

    const secondWorkspace = join(root, 'second', 'workspace')
    const secondData = join(secondWorkspace, '.runtime', 'environment-manager')
    await mkdir(secondData, { recursive: true })
    await cp(first.stateFile, join(secondData, 'manager.json'))
    const second = new ManagerStore({ dataRoot: secondData, workspaceRoot: secondWorkspace })
    await second.load()
    assert.equal(second.findVersion('portable-version').source.location, join(secondData, 'sources', 'portable-version'))
    assert.equal(second.findEnvironment('portable-env').process, undefined)
    assert.equal(second.findEnvironment('portable-env').build, undefined)
    assert.equal(second.findEnvironment('portable-env').relocation.requiresRebuild, true)
    assert.equal(second.get().activity[0].type, 'manager.relocated')
    const movedState = JSON.parse(await readFile(second.stateFile, 'utf8'))
    assert.equal(movedState.runtimeOrigin.hostname, hostname())
    assert.equal(movedState.runtimeOrigin.workspaceRoot, secondWorkspace)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
