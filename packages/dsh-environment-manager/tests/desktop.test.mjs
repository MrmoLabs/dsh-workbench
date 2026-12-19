import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { isProcessRunning, spawnDetached } from '../src/core/command.mjs'
import { ManagerStore } from '../src/persistence/store.mjs'
import { assertPortAvailable, EnvironmentManager } from '../src/services/environment-manager.mjs'

const runtime = `
import { rename, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { join } from 'node:path'

const [target, ...ports] = process.argv.slice(2)
const { DSH_HOME: home, TEMP: temp, DSH_DESKTOP_MAIN_INSPECT_PORT: main,
  DSH_DESKTOP_RENDERER_DEBUG_PORT: renderer, DSH_DESKTOP_HOST_INSPECT_PORT: host } = process.env
const activePorts = target === 'desktop' ? [main, renderer, host] : ports
await Promise.all(activePorts.map(port => new Promise(resolve => createServer().listen(Number(port), '127.0.0.1', resolve))))
const readyFile = join(home, 'ready.json')
const temporary = readyFile + '.' + process.pid + '.tmp'
await writeFile(temporary, JSON.stringify({ home, temp, ports: activePorts.map(Number) }), 'utf8')
await rename(temporary, readyFile)
if (target === 'web') console.log('dsh web: http://127.0.0.1:' + ports[0] + '/?token=fixture')
`

const profileTool = `
import { existsSync } from 'node:fs'
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
const [mode, profile] = process.argv.slice(2)
const manifest = join(profile, 'package.json')
if (mode === 'init' && !existsSync(manifest)) {
  await mkdir(profile, { recursive: true })
  await writeFile(manifest, JSON.stringify({ dsh: { profile: { bundles: ['builtin'] } } }), 'utf8')
}
if (mode === 'install') {
  const { dependencies } = JSON.parse(await readFile(manifest, 'utf8'))
  const modules = join(profile, 'node_modules')
  await mkdir(modules, { recursive: true })
  for (const [name, spec] of Object.entries(dependencies)) {
    await symlink(resolve(profile, spec.slice(5)), join(modules, name), process.platform === 'win32' ? 'junction' : 'dir')
  }
}
`

async function consecutivePorts() {
  for (let base = 17400; base < 17500; base += 10) {
    try {
      await Promise.all(Array.from({ length: 10 }, (_, index) => assertPortAvailable(base + index)))
      return base
    } catch (error) {
      if (!error.message.includes('已被其他进程占用')) throw error
    }
  }
  throw new Error('No free test port range')
}

async function waitForReady(file) {
  let lastError
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      return JSON.parse(await readFile(file, 'utf8'))
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
      lastError = error
      await setTimeout(50)
    }
  }
  throw new Error(`Fixture did not start: ${file}`, { cause: lastError })
}

test('waitForReady retries an incomplete readiness file', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-ready-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const file = join(root, 'ready.json')
  const ready = { home: root, ports: [17400] }
  await writeFile(file, '{', 'utf8')
  const [result] = await Promise.allSettled([
    waitForReady(file),
    setTimeout(100).then(() => writeFile(file, JSON.stringify(ready), 'utf8')),
  ])
  assert.deepEqual(result, { status: 'fulfilled', value: ready })
})

test('managed Desktop instances isolate same-version, cross-version and Web launches', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-desktop-'))
  const source = join(root, 'upstream')
  const dataRoot = join(root, 'data')
  const store = new ManagerStore({ dataRoot, workspaceRoot: root })
  const ids = []
  let manager
  t.after(async () => {
    if (manager) await Promise.allSettled(ids.map(id => manager.stop(id)))
    await rm(root, { recursive: true, force: true })
  })
  await mkdir(source)
  await writeFile(join(source, 'runtime.mjs'), runtime, 'utf8')
  await writeFile(join(source, 'profile-tool.mjs'), profileTool, 'utf8')
  const hostSource = join('apps', 'desktop-host', 'src', 'index.ts')
  await mkdir(join(source, 'apps', 'desktop-host', 'src'), { recursive: true })
  await writeFile(join(source, hostSource), "args: ['--no-open', '--port', '19387']\n", 'utf8')
  const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim()
  git('init')
  git('add', '.')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-m', 'Version 1')
  const first = git('rev-parse', 'HEAD')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'Version 2')

  await store.load()
  manager = new EnvironmentManager(store)
  const recipes = {
    start: { file: process.execPath, args: ['runtime.mjs', 'web', '{port}'] },
    desktopPrepare: { file: process.execPath, args: ['-e', 'process.exit(0)'] },
    desktopStart: { file: process.execPath, args: ['runtime.mjs', 'desktop'] },
    desktopPluginInit: { file: process.execPath, args: ['profile-tool.mjs', 'init', '{profileDir}'] },
    desktopPluginInstall: { file: process.execPath, args: ['profile-tool.mjs', 'install', '{profileDir}'] },
  }
  const baseline = ref => ({ kind: 'local-git', location: source, ref })
  await store.registerVersion({ id: 'test-v1', name: 'V1', source: baseline(first), recipes })
  await store.registerVersion({ id: 'test-v2', name: 'V2', source: baseline(git('rev-parse', 'HEAD')), recipes: { ...recipes, desktopHostDynamicPort: true } })
  const pluginSource = join(root, 'plugin')
  await mkdir(pluginSource)
  await writeFile(join(pluginSource, 'package.json'), JSON.stringify({ name: 'test-addon', dsh: { bundle: { patch: 'bundle.yml' } } }), 'utf8')
  await writeFile(join(pluginSource, 'bundle.yml'), '# initial\n', 'utf8')
  await store.registerPlugin({ id: 'test-addon', name: 'Test Addon', versions: ['test-v1'], spec: `link:${pluginSource.replaceAll('\\', '/')}` })
  const base = await consecutivePorts()
  const desktop = { versionId: 'test-v1', target: 'desktop' }
  await store.upsertEnvironment({ ...desktop, id: 'desktop-a', port: base, pluginIds: ['test-addon'] })
  await assert.rejects(store.upsertEnvironment({ ...desktop, id: 'desktop-b', port: base + 2 }), /端口.*已被环境/)
  await assert.rejects(store.upsertEnvironment({ id: 'web-conflict', versionId: 'test-v1', port: base + 1 }), /端口.*已被环境/)
  await assert.rejects(store.upsertEnvironment({ ...desktop, id: 'Desktop-A', port: base + 3 }), /目录冲突/)
  await assert.rejects(store.upsertEnvironment({ ...desktop, id: 'desktop-invalid', port: 65534 }), /端口/)
  await Promise.all([
    store.upsertEnvironment({ ...desktop, id: 'desktop-b', port: base + 3 }),
    store.upsertEnvironment({ ...desktop, id: 'desktop-c', versionId: 'test-v2', port: base + 6 }),
    store.upsertEnvironment({ id: 'web-a', versionId: 'test-v1', port: base + 9 }),
  ])
  ids.push('desktop-a', 'desktop-b', 'desktop-c', 'web-a')
  await Promise.all(ids.map(id => manager.build(id)))
  const pluginProfile = manager.paths(store.findEnvironment('desktop-a')).profile
  const readProfile = async () => JSON.parse(await readFile(join(pluginProfile, 'package.json'), 'utf8'))
  assert.deepEqual((await readProfile()).dsh.profile.bundles, ['builtin', 'test-addon'])
  const patchedSource = manager.paths(store.findEnvironment('desktop-c')).source
  assert.match(await readFile(join(patchedSource, hostSource), 'utf8'), /'--port', '0'/)
  assert.equal(store.findEnvironment('desktop-c').build.desktopHostDynamicPort, true)
  await assert.rejects(store.upsertEnvironment({ ...desktop, id: 'desktop-a', target: 'web', port: base }), /不能原地更换运行类型/)

  const blocker = createServer()
  await new Promise(resolve => blocker.listen(base + 2, '127.0.0.1', resolve))
  try {
    await assert.rejects(manager.start('desktop-a'), /端口.*已被其他进程占用/)
  } finally {
    await new Promise(resolve => blocker.close(resolve))
  }
  const processes = await Promise.all(ids.map(id => manager.start(id)))
  assert.equal(new Set(processes.map(process => process.pid)).size, ids.length)
  const instances = ids.map(id => store.findEnvironment(id))
  const paths = instances.map(instance => manager.paths(instance))
  for (const [index, instance] of instances.entries()) {
    const { home, source, temp, electronUserData } = paths[index]
    const ready = await waitForReady(join(home, 'ready.json'))
    assert.equal(ready.home, home)
    assert.equal(ready.temp, temp)
    if (instance.target === 'desktop') {
      assert.deepEqual(ready.ports, [instance.port, instance.port + 1, instance.port + 2])
      const link = join(source, 'apps', 'desktop', '.desktop-build', 'development', 'electron-user-data')
      assert.equal(await realpath(link), await realpath(electronUserData))
    }
  }
  assert.match(await manager.authenticatedUrl('web-a'), /token=fixture/)
  await assert.rejects(manager.authenticatedUrl('desktop-a'), /本地窗口/)

  await manager.stop('desktop-a')
  assert.equal(isProcessRunning(processes[0].pid), false)
  assert.ok(processes.slice(1).every(process => isProcessRunning(process.pid)))
  await writeFile(join(pluginSource, 'bundle.yml'), '# refreshed\n', 'utf8')
  const initialBuild = store.findEnvironment('desktop-a').build.builtAt
  await manager.syncPlugins('desktop-a')
  assert.equal(await readFile(join(pluginProfile, 'node_modules', 'test-addon', 'bundle.yml'), 'utf8'), '# refreshed\n')
  assert.equal(store.findEnvironment('desktop-a').build.builtAt, initialBuild)
  await store.removeEnvironmentExtension('desktop-a', 'plugins', 'test-addon')
  await manager.syncPlugins('desktop-a')
  assert.deepEqual((await readProfile()).dsh.profile.bundles, ['builtin'])
  const cookie = join(paths[0].electronUserData, 'cookie-fixture.txt')
  await writeFile(cookie, 'keep')
  await manager.build('desktop-a')
  assert.equal(await readFile(cookie, 'utf8'), 'keep')
  const reloaded = new ManagerStore({ dataRoot, workspaceRoot: root })
  await reloaded.load()
  assert.equal(reloaded.findEnvironment('desktop-c').process.pid, processes[2].pid)
  assert.equal(reloaded.findEnvironment('desktop-c').build.sourceRef, store.findVersion('test-v2').source.ref)
  await assert.rejects(spawnDetached({ file: join(root, 'missing-executable') }, { logFile: join(root, 'error.log') }), { code: 'ENOENT' })
})
