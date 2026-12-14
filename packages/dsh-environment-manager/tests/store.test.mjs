import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ManagerStore, pluginCompatibility } from '../src/persistence/store.mjs'

test('store creates an isolated environment and detects port collisions', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-store-'))
  const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    const environment = await store.upsertEnvironment({
      id: 'threadmap-rc1',
      name: 'ThreadMap RC1',
      versionId: 'dsh-0.1.5-rc.1',
      patchIds: ['threadmap-hooks-0.1.5-rc.1'],
      pluginIds: ['dsh-threadmap-local'],
      port: 3081,
      profile: 'web',
    })
    assert.equal(environment.port, 3081)
    await assert.rejects(store.upsertEnvironment({
      ...environment,
      name: 'Duplicate identifier',
      port: 3082,
    }, { mode: 'create' }), /环境标识.*已被实例/)
    await assert.rejects(store.upsertEnvironment({
      ...environment,
      id: 'duplicate-name',
      port: 3082,
    }, { mode: 'create' }), /显示名称.*已被环境/)
    const secondInstance = await store.upsertEnvironment({
      id: 'threadmap-rc1-second',
      name: 'ThreadMap RC1 Second',
      versionId: 'dsh-0.1.5-rc.1',
      patchIds: ['threadmap-hooks-0.1.5-rc.1'],
      pluginIds: [],
      port: 3082,
      profile: 'web',
    })
    assert.equal(secondInstance.versionId, environment.versionId)
    assert.notEqual(store.environmentRoot(secondInstance.id), store.environmentRoot(environment.id))
    assert.throws(() => store.validateSelection('dsh-0.1.5-rc.1', ['missing'], []), /找不到补丁/)
    await assert.rejects(store.upsertEnvironment({
      id: 'collision', name: 'Collision', versionId: 'dsh-0.1.5-rc.1', patchIds: [], pluginIds: [], port: 3081, profile: 'web',
    }), /端口/)
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})

test('a built environment cannot switch DSH versions in place', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-version-'))
  const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    await store.registerVersion({
      id: 'dsh-next', name: 'DSH Next',
      source: { kind: 'git', location: 'https://example.invalid/repo.git', ref: 'v-next' },
      recipes: { start: { file: 'node', args: [] } },
    })
    const environment = await store.upsertEnvironment({
      id: 'stable-env', name: 'Stable', versionId: 'dsh-0.1.5-rc.1', patchIds: [], pluginIds: [], port: 3081, profile: 'web',
    })
    environment.build = { versionId: environment.versionId, patches: [], plugins: [], builtAt: new Date().toISOString() }
    await store.save()
    await assert.rejects(store.upsertEnvironment({ ...environment, versionId: 'dsh-next' }), /不能原地切换/)
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})

test('removing an extension only changes the selected instance', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-remove-'))
  const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    for (const [id, port] of [['instance-a', 4081], ['instance-b', 4082]]) {
      await store.upsertEnvironment({
        id,
        name: id,
        versionId: 'dsh-0.1.5-rc.1',
        patchIds: ['threadmap-hooks-0.1.5-rc.1'],
        pluginIds: ['dsh-threadmap-local'],
        port,
        profile: 'web',
      })
    }
    await store.removeEnvironmentExtension('instance-a', 'plugins', 'dsh-threadmap-local')
    await store.removeEnvironmentExtension('instance-a', 'patches', 'threadmap-hooks-0.1.5-rc.1')
    assert.deepEqual(store.findEnvironment('instance-a').pluginIds, [])
    assert.deepEqual(store.findEnvironment('instance-a').patchIds, [])
    assert.deepEqual(store.findEnvironment('instance-b').pluginIds, ['dsh-threadmap-local'])
    assert.deepEqual(store.findEnvironment('instance-b').patchIds, ['threadmap-hooks-0.1.5-rc.1'])
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})

test('catalog deletion is blocked for protected or referenced items', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-catalog-delete-'))
  const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    await assert.rejects(store.removeCatalogItem('plugins', 'dsh-threadmap-local'), /内置项目/)
    await store.registerPlugin({ id: 'custom-plugin', name: 'Custom', spec: 'custom-plugin@1.0.0', versions: ['dsh-0.1.5-rc.1'] })
    await store.upsertEnvironment({
      id: 'using-custom', name: 'Using Custom', versionId: 'dsh-0.1.5-rc.1', patchIds: [], pluginIds: ['custom-plugin'], port: 4300, profile: 'web',
    })
    await assert.rejects(store.removeCatalogItem('plugins', 'custom-plugin'), /仍被实例使用/)
    await store.removeEnvironment('using-custom')
    const removed = await store.removeCatalogItem('plugins', 'custom-plugin')
    assert.equal(removed.id, 'custom-plugin')
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})

test('adapter review preserves official provenance and legacy commands are migrated', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-adapter-review-'))
  const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    const builtInId = 'dsh-0.1.6-alpha.1'
    const webRecipes = { prepare: { file: 'custom-prepare' }, start: { file: 'custom-start' } }
    store.findVersion(builtInId).recipes = webRecipes
    await store.save()
    await store.load()
    const builtInRecipes = store.findVersion(builtInId).recipes
    assert.deepEqual(builtInRecipes.start, webRecipes.start)
    assert.deepEqual(builtInRecipes.prepare, webRecipes.prepare)
    assert.ok(builtInRecipes.desktopStart.file)
    assert.ok(builtInRecipes.desktopPrepare.length)
    await store.registerVersion({
      id: 'dsh-review',
      name: 'DSH Review',
      source: { kind: 'local-git', location: 'C:/source', ref: 'abc123' },
      recipes: {
        start: { file: 'node', args: ['--import', 'tsx/esm', 'apps/cli/src/bin.ts', 'web', '--profile', '{profile}', '--port', '{port}'] },
      },
      adapterStatus: 'inherited',
      adapterSourceVersionId: 'dsh-previous',
      officialTag: 'dsh-v1.0.0',
      officialCommit: 'abc123',
    })
    store.migrateLegacyAdapters()
    const migrated = store.findVersion('dsh-review')
    assert.deepEqual(migrated.recipes.start.args.slice(3), ['--profile', '{profile}', '--port', '{port}', '--no-open'])
    await store.reviewVersionAdapter('dsh-review', { recipes: migrated.recipes })
    const reviewed = store.findVersion('dsh-review')
    assert.equal(reviewed.adapterStatus, 'verified')
    assert.equal(reviewed.adapterSourceVersionId, 'dsh-previous')
    assert.equal(reviewed.officialTag, 'dsh-v1.0.0')
    assert.equal(reviewed.officialCommit, 'abc123')
    assert.ok(reviewed.adapterReviewedAt)
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})

test('new DSH versions inherit plugin compatibility as pending in one operation', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-plugin-inherit-'))
  const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    await store.registerVersion({
      id: 'dsh-next', name: 'DSH Next',
      source: { kind: 'git', location: 'https://example.invalid/dsh.git', ref: 'next' },
      recipes: { start: { file: 'node', args: [] } },
      adapterSourceVersionId: 'dsh-0.1.5-rc.1',
    })
    const plugin = store.get().catalog.plugins.find(item => item.id === 'dsh-threadmap-local')
    assert.equal(pluginCompatibility(plugin, 'dsh-next'), 'pending')
    assert.doesNotThrow(() => store.validateSelection('dsh-next', [], [plugin.id]))

    await store.inheritPluginCompatibility('dsh-next', 'dsh-0.1.5-rc.1', [plugin.id], { status: 'verified' })
    assert.equal(pluginCompatibility(plugin, 'dsh-next'), 'verified')
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})

test('settings persist portable and absolute project paths', async () => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'dsh-manager-settings-'))
  const workspaceRoot = join(import.meta.dirname, '..', '..', '..')
  const store = new ManagerStore({ dataRoot, workspaceRoot })
  try {
    await store.load()
    await store.updateSettings({
      defaultProfile: 'desktop', startPort: 4100, pluginCompatibilityPolicy: 'prompt',
      officialRepository: 'https://github.com/deepseek-ai/deepseek-harness.git', officialTagPrefix: 'dsh-v',
      paths: { patchDirectory: '@workspace/custom-patches', pluginDirectory: '@data/plugins', portableDirectory: 'D:/Portable', pnpmStore: '@workspace/.pnpm-store' },
    })
    assert.equal(store.get().settings.defaultProfile, 'desktop')
    assert.equal(store.get().settings.startPort, 4100)
    assert.equal(store.resolveConfiguredPath('@workspace/custom-patches'), join(workspaceRoot, 'custom-patches'))
    assert.equal(store.resolveConfiguredPath('@data/plugins'), join(dataRoot, 'plugins'))
  } finally {
    await rm(dataRoot, { recursive: true, force: true })
  }
})
