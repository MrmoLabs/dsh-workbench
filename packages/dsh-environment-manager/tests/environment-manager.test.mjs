import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { sha256File } from '../src/core/util.mjs'
import { ManagerStore } from '../src/persistence/store.mjs'
import { assertPortAvailable, EnvironmentManager, findAuthenticatedWebUrl, inferPackageName } from '../src/services/environment-manager.mjs'

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' })
}

test('build creates a clean clone and applies the selected immutable patch', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manager-build-'))
  const source = join(root, 'upstream')
  const dataRoot = join(root, 'data')
  const patchFile = join(root, 'feature.patch')
  const pluginSource = join(root, 'local-plugin')
  try {
    await import('node:fs/promises').then(async fs => {
      await fs.mkdir(source, { recursive: true })
      await fs.mkdir(pluginSource, { recursive: true })
    })
    await writeFile(join(pluginSource, 'package.json'), '{"name":"local-plugin","version":"1.0.0","peerDependencies":{"runtime-peer":"1.0.0"}}\n', 'utf8')
    await writeFile(join(pluginSource, 'plugin.js'), 'export const value = "instance-a"\n', 'utf8')
    git(source, ['init'])
    git(source, ['config', 'user.email', 'manager-test@example.invalid'])
    git(source, ['config', 'user.name', 'Manager Test'])
    await writeFile(join(source, 'feature.txt'), 'upstream\n', 'utf8')
    git(source, ['add', 'feature.txt'])
    git(source, ['commit', '-m', 'baseline'])
    const commit = git(source, ['rev-parse', 'HEAD']).trim()
    await writeFile(join(source, 'feature.txt'), 'patched\n', 'utf8')
    await writeFile(patchFile, git(source, ['diff', '--binary']), 'utf8')
    git(source, ['checkout', '--', 'feature.txt'])

    const store = new ManagerStore({ dataRoot, workspaceRoot: root })
    await store.load()
    await store.registerVersion({
      id: 'dsh-test', name: 'DSH Test',
      source: { kind: 'local-git', location: source, ref: commit },
      recipes: {
        prepare: [
          { file: process.execPath, args: ['-e', "require('node:fs').writeFileSync('prepare-one.txt', 'one')"] },
          { file: process.execPath, args: ['-e', "require('node:fs').writeFileSync('prepare-two.txt', 'two')"] },
          { file: process.execPath, args: ['-e', "require('node:fs').mkdirSync('node_modules/runtime-peer', { recursive: true })"] },
        ],
        start: { file: 'node', args: [] },
        pluginAdd: { file: process.execPath, args: ['-e', 'process.exit(0)'] },
        pluginRemove: { file: process.execPath, args: ['-e', "require('node:fs').writeFileSync('removed-plugin.txt', process.argv[1])", '{pluginName}'] },
      },
    })
    await store.registerPatch({
      id: 'test-patch', name: 'Test Patch', file: patchFile, versions: ['dsh-test'], order: 10,
    }, await sha256File(patchFile))
    await store.registerPlugin({
      id: 'local-plugin', name: 'Local Plugin', spec: `link:${pluginSource.replaceAll('\\', '/')}`, versions: ['dsh-test'],
    })
    await store.upsertEnvironment({
      id: 'test-env', name: 'Test Environment', versionId: 'dsh-test', patchIds: ['test-patch'], pluginIds: ['local-plugin'], port: 4100, profile: 'web',
    })

    const manager = new EnvironmentManager(store)
    store.findVersion('dsh-test').adapterStatus = 'inherited'
    await assert.rejects(manager.build('test-env', { prepare: false }), /命令适配器尚未复核/)
    await store.reviewVersionAdapter('dsh-test', { recipes: store.findVersion('dsh-test').recipes })
    const buildLines = []
    await manager.build('test-env', { prepare: true }, line => buildLines.push(line))
    assert.match(buildLines[0], /本地源码基线/)
    assert.match(buildLines[0], /不会访问 GitHub/)
    assert.equal((await readFile(join(manager.paths(store.findEnvironment('test-env')).source, 'feature.txt'), 'utf8')).replaceAll('\r\n', '\n'), 'patched\n')
    assert.equal(await readFile(join(manager.paths(store.findEnvironment('test-env')).source, 'prepare-one.txt'), 'utf8'), 'one')
    assert.equal(await readFile(join(manager.paths(store.findEnvironment('test-env')).source, 'prepare-two.txt'), 'utf8'), 'two')
    assert.equal(manager.status(store.findEnvironment('test-env')), 'stopped')
    assert.equal((await readFile(join(source, 'feature.txt'), 'utf8')).replaceAll('\r\n', '\n'), 'upstream\n')
    const paths = manager.paths(store.findEnvironment('test-env'))
    for (const isolatedPath of [paths.home, paths.cache, paths.temp, paths.pnpmHome, paths.plugins, paths.logs]) {
      assert.equal((await stat(isolatedPath)).isDirectory(), true)
    }
    assert.equal((await stat(paths.store)).isDirectory(), true)
    assert.equal(store.findEnvironment('test-env').build.sharedCache.pnpmStore, paths.store)
    const snapshotFile = join(paths.plugins, 'local-plugin', 'plugin.js')
    assert.equal(
      await realpath(join(paths.plugins, 'local-plugin', 'node_modules', 'runtime-peer')),
      await realpath(join(paths.source, 'node_modules', 'runtime-peer')),
    )
    assert.match(await readFile(snapshotFile, 'utf8'), /instance-a/)
    await writeFile(join(pluginSource, 'plugin.js'), 'export const value = "changed-outside"\n', 'utf8')
    assert.match(await readFile(snapshotFile, 'utf8'), /instance-a/)
    assert.doesNotMatch(await readFile(snapshotFile, 'utf8'), /changed-outside/)
    assert.equal(store.findEnvironment('test-env').build.plugins[0].isolatedSnapshot, true)
    assert.equal(store.findEnvironment('test-env').build.plugins[0].packageName, 'local-plugin')
    assert.equal(store.findEnvironment('test-env').build.sourceRef, commit)
    const catalogPlugin = store.get().catalog.plugins.find(item => item.id === 'local-plugin')
    catalogPlugin.packageName = 'local-plugin-renamed'
    assert.equal(manager.status(store.findEnvironment('test-env')), 'plugins-outdated')
    catalogPlugin.packageName = 'local-plugin'
    assert.equal(manager.status(store.findEnvironment('test-env')), 'stopped')

    const syncLines = []
    await manager.syncPlugins('test-env', line => syncLines.push(line))
    assert.match(await readFile(snapshotFile, 'utf8'), /changed-outside/)
    assert.ok(syncLines.some(line => /Local Plugin/.test(line)))
    assert.equal(await readFile(join(paths.source, 'prepare-one.txt'), 'utf8'), 'one')

    await store.removeEnvironmentExtension('test-env', 'plugins', 'local-plugin')
    assert.equal(manager.status(store.findEnvironment('test-env')), 'plugins-outdated')
    assert.equal(manager.configurationDrift(store.findEnvironment('test-env')), 'plugins')
    store.findEnvironment('test-env').process = { pid: process.pid }
    assert.equal(manager.status(store.findEnvironment('test-env')), 'running')
    assert.equal(manager.configurationDrift(store.findEnvironment('test-env')), 'plugins')
    store.findEnvironment('test-env').process = undefined
    await writeFile(join(paths.source, 'prepare-one.txt'), 'must-not-rebuild')
    await manager.syncPlugins('test-env')
    assert.equal(await readFile(join(paths.source, 'prepare-one.txt'), 'utf8'), 'must-not-rebuild')
    assert.equal(await readFile(join(paths.source, 'removed-plugin.txt'), 'utf8'), 'local-plugin')
    assert.deepEqual(store.findEnvironment('test-env').build.plugins, [])
    await assert.rejects(stat(join(paths.plugins, 'local-plugin')), /ENOENT/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('package name inference handles registry specs and rejects path specs', () => {
  assert.equal(inferPackageName('dsh-threadmap@1.2.3'), 'dsh-threadmap')
  assert.equal(inferPackageName('@scope/plugin@2.0.0'), '@scope/plugin')
  assert.equal(inferPackageName('@scope/plugin'), '@scope/plugin')
  assert.equal(inferPackageName('link:D:/plugin'), undefined)
})

test('an unbuilt environment can be archived without an environment directory', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manager-archive-'))
  const store = new ManagerStore({ dataRoot: join(root, 'data'), workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
  try {
    await store.load()
    await store.upsertEnvironment({
      id: 'unbuilt-env', name: 'Unbuilt', versionId: 'dsh-0.1.5-rc.1', patchIds: [], pluginIds: [], port: 4200, profile: 'web',
    })
    const manager = new EnvironmentManager(store)
    const result = await manager.remove('unbuilt-env', 'archive')
    assert.equal(result.mode, 'archive')
    assert.equal(result.archived, undefined)
    assert.throws(() => store.findEnvironment('unbuilt-env'), /找不到环境/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('port preflight prevents one environment from colliding with another process', async () => {
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  try {
    await assert.rejects(assertPortAvailable(address.port), /已被其他进程占用/)
  } finally {
    server.close()
    await once(server, 'close')
  }
})

test('authenticated DSH Web URLs must match the managed loopback port', () => {
  const content = [
    'dsh web: http://127.0.0.1:3083/?token=old-token',
    'dsh web: https://example.com:3083/?token=malicious',
    'dsh web: http://127.0.0.1:3084/?token=wrong-port',
    'dsh web: http://127.0.0.1:3083/?token=current-token',
  ].join('\n')
  assert.equal(findAuthenticatedWebUrl(content, 3083), 'http://127.0.0.1:3083/?token=current-token')
  assert.equal(findAuthenticatedWebUrl('dsh web: http://127.0.0.1:3083/', 3083), undefined)
})
