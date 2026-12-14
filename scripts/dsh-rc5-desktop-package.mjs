import assert from 'node:assert/strict'
import { cp, mkdir, readFile, realpath, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const supportedReleases = new Set(['0.2.2-rc.5', '0.3.0-rc.1', '0.3.0-rc.2'])
const plugin = 'dsh-threadmap'
const modules = ['ui-conversation', 'ui-workspace']
const coreName = name => '@deepseek-ai/dsh-client-' + name
const readJson = async file => JSON.parse(await readFile(file, 'utf8'))

async function stage(overlay, target, runtime, release) {
  const expectedBase = pathToFileURL(runtime + '/').href
  // This is a prebuilt overlay. Validate the Host entrypoints before copying it.
  for (const name of modules) {
    const relative = join('overrides', name)
    const manifest = await readJson(join(overlay, relative, 'package.json'))
    assert.equal(manifest.name, coreName(name))
    assert.equal(manifest.version, release)
    const host = await readFile(join(overlay, relative, 'lib/index.js'), 'utf8')
    assert(host.includes(expectedBase), `Overlay was built for a different Desktop installation (${name})`)
  }
  const manifest = await readJson(join(overlay, 'threadmap/package.json'))
  assert.equal(manifest.name, plugin)
  assert.equal(manifest.dsh?.compatibility?.dshReleases?.[release], 'compatible')
  const staging = target + '.staging-' + process.pid
  await mkdir(dirname(target), { recursive: true })
  await mkdir(staging)
  await cp(join(overlay, 'threadmap'), staging, { recursive: true })
  await cp(join(overlay, 'overrides'), join(staging, 'desktop-overrides'), { recursive: true })
  const disabled = modules.map(name => `- id: ${name}\n  name: '${coreName(name)}'\n  disabled: true`)
  const replacements = modules.map(name =>
    `    - id: threadmap-${name}\n      name: './desktop-overrides/${name}/lib/index.js'`)
  await writeFile(join(staging, 'cordis.patch.yml'), [...disabled, '- insert:', ...replacements,
    '    - id: thread-map', `      name: ${plugin}`, ''].join('\n'), 'utf8')
  await rename(staging, target)
}

async function check(profileDir, target, installAnchor, runtime) {
  const bootEntry = join(runtime, 'node_modules/@deepseek-ai/dsh-app-boot/lib/index.js')
  const { composeEntries, loadProfileDirectory, loadOptionalPatches, evaluatePluginCompatibility } =
    await import(pathToFileURL(bootEntry).href)
  const profile = loadProfileDirectory('dsh', profileDir, installAnchor)
  const layer = profile.layers.find(entry => entry.packageName === plugin)
  assert(layer, 'The Desktop profile did not load the ThreadMap bundle')
  assert.equal(await realpath(layer.packageDir), await realpath(target))
  if (evaluatePluginCompatibility !== undefined) {
    const issue = evaluatePluginCompatibility(await readJson(join(layer.packageDir, 'package.json')))
    assert.equal(issue, undefined, 'The installed runtime rejected the ThreadMap compatibility declaration')
  }
  assert.equal(typeof (await import(pathToFileURL(join(target, 'lib/index.js')).href)).apply, 'function')
  const homeOverlay = loadOptionalPatches('dsh', join(profileDir, '../../cordis.patch.yml')) ?? []
  const rows = composeEntries([...profile.layers.map(entry => entry.patches), profile.patches ?? [], homeOverlay])
  for (const name of modules) {
    assert.equal(rows.find(row => row.id === name)?.disabled, true)
    const replacement = rows.find(row => row.id === 'threadmap-' + name)
    assert(replacement && !replacement.disabled, `The ${name} replacement is disabled`)
    const entry = await realpath(fileURLToPath(replacement.name))
    assert.equal(entry, await realpath(join(target, 'desktop-overrides', name, 'lib/index.js')))
    assert.equal(typeof (await import(pathToFileURL(entry).href)).apply, 'function')
    assert((await readFile(join(dirname(entry), 'client.js'))).length > 0)
  }
  assert(rows.some(row => row.id === 'thread-map' && row.name === plugin && !row.disabled))
}

const [action, installedAsar, source, destination] = process.argv.slice(2)
if (!['stage', 'check'].includes(action) || !installedAsar || !source || !destination) {
  throw new Error('Usage: dsh-rc5-desktop-package.mjs <stage|check> <app.asar> <overlay|profile> <package-dir>')
}
const runtime = join(resolve(installedAsar), 'dsh')
const installAnchor = join(runtime, 'node_modules/@deepseek-ai/dsh/package.json')
const { version: release } = await readJson(installAnchor)
assert(supportedReleases.has(release), `No ThreadMap overlay is available for DSH Desktop ${release}`)
if (action === 'stage') await stage(resolve(source), resolve(destination), runtime, release)
else await check(resolve(source), resolve(destination), installAnchor, runtime)
console.log(`${plugin}: ${action} completed for DSH Desktop ${release}`)
