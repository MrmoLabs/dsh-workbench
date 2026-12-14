import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { configureDesktopHostPort, deployDesktopProfile, desktopPluginDeploymentPending } from '../src/services/desktop-profile.mjs'

test('Desktop deployment preserves manual plugins and restores the previous profile on failure', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-desktop-deploy-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const profileDir = join(root, 'home', 'profiles', 'desktop')
  const packagePath = join(profileDir, 'package.json')
  const userModules = join(profileDir, 'node_modules', 'manual-addon')
  await mkdir(userModules, { recursive: true })
  await writeFile(join(userModules, 'sentinel'), 'original module')
  const original = { dependencies: { 'manual-addon': '1.0.0' }, dsh: { profile: { bundles: ['builtin'] } } }
  await writeFile(packagePath, JSON.stringify(original), 'utf8')
  await writeFile(join(profileDir, 'cordis.patch.yml'), '# user patch\n', 'utf8')
  const readManifest = async () => JSON.parse(await readFile(packagePath, 'utf8'))
  const name = '@dev/test-addon'
  const local = join(root, 'plugins', 'snapshot')
  const selected = new Map([['test-addon', { packageName: name, installSpec: `link:${local}` }]])
  const install = async () => {
    for (const dependency of Object.keys((await readManifest()).dependencies)) {
      const dir = join(profileDir, 'node_modules', dependency)
      await mkdir(dir, { recursive: true })
      await writeFile(join(dir, 'package.json'), JSON.stringify({ name: dependency, dsh: { bundle: { patch: 'bundle.yml' } } }), 'utf8')
      await writeFile(join(dir, 'bundle.yml'), '[]\n', 'utf8')
    }
  }
  const deploy = (plugins, installPackages = install) => deployDesktopProfile({
    profileDir, plugins, initialize: async () => {}, install: installPackages, log: () => {},
  })

  await assert.rejects(deploy(selected, async () => { throw new Error('pnpm failed') }), /pnpm failed/)
  assert.deepEqual(await readManifest(), original)
  assert.equal(await readFile(join(userModules, 'sentinel'), 'utf8'), 'original module')
  assert.equal(await desktopPluginDeploymentPending(profileDir), false)

  const transaction = await deploy(selected)
  assert.equal(await desktopPluginDeploymentPending(profileDir), true)
  await transaction.commit()
  const applied = await readManifest()
  assert.equal(applied.dependencies[name], 'link:../../../plugins/snapshot')
  assert.deepEqual(applied.dsh.profile.bundles, ['builtin', name])
  assert.equal(await readFile(join(profileDir, 'cordis.patch.yml'), 'utf8'), '# user patch\n')

  await assert.rejects(deploy(new Map([['manual', { packageName: 'manual-addon', installSpec: 'manual-addon@2.0.0' }]])), /已包含 manual-addon/)
  assert.deepEqual(await readManifest(), applied)
  await deploy(new Map()) // Emulate a process exit before saving the new build.
  assert.equal(await desktopPluginDeploymentPending(profileDir), true)
  const retry = await deploy(new Map())
  await retry.commit()
  assert.deepEqual(await readManifest(), original)
  assert.equal(await desktopPluginDeploymentPending(profileDir), false)
  assert.equal((await readFile(packagePath))[0], 0x7b)
})

test('Desktop HTTP Host adaptation changes only the known fixed port and is repeatable', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-desktop-port-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const source = join(root, 'apps', 'desktop-host', 'src', 'index.ts')
  await mkdir(dirname(source), { recursive: true })
  await writeFile(source, "args: ['--no-open', '--port', '19387'], other: 19387\n", 'utf8')
  await configureDesktopHostPort(root)
  await configureDesktopHostPort(root)
  assert.equal(await readFile(source, 'utf8'), "args: ['--no-open', '--port', '0'], other: 19387\n")
  await writeFile(source, "args: ['--no-open', '--port', '19388']\n", 'utf8')
  await assert.rejects(configureDesktopHostPort(root), /复核版本适配器/)
})
