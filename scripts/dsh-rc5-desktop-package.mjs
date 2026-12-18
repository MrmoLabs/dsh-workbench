import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFile, cp, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const supportedReleases = new Set(['0.2.2-rc.5', '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.3', '0.3.0-rc.4'])
const plugin = 'dsh-threadmap'
const modules = ['ui-conversation', 'ui-workspace']
const hostModules = ['@deepseek-ai/cordis', '@deepseek-ai/schemastery', '@deepseek-ai/dsh-typert-protocol',
  '@deepseek-ai/dsh-storage-domain', '@deepseek-ai/dsh-util-crypto', 'zod']
const coreName = name => '@deepseek-ai/dsh-client-' + name
const readJson = async file => JSON.parse(await readFile(file, 'utf8'))

async function runtimePackage(runtime, name) {
  const dir = join(runtime, 'node_modules', name)
  const manifest = await readJson(join(dir, 'package.json'))
  let entry = manifest.exports?.['.'] ?? manifest.main ?? './index.js'
  while (entry && typeof entry === 'object') entry = entry.import ?? entry.node ?? entry.default
  assert.equal(typeof entry, 'string', `No Host export for ${name}`)
  return { manifest, entry: pathToFileURL(join(dir, entry)).href, dir }
}

async function stagePortableOverrides(overlay, target, runtime, release, metadata, pluginManifest) {
  assert.equal(metadata.format, 1, 'Unsupported ThreadMap Desktop package format')
  assert.equal(metadata.name, plugin)
  assert.equal(metadata.version, pluginManifest.version)
  assert.equal(metadata.desktopVersion, release, `This package requires DSH Desktop ${metadata.desktopVersion}`)

  for (const name of modules) {
    const { dir, manifest, entry } = await runtimePackage(runtime, coreName(name))
    assert.equal(manifest.version, release)
    const original = await readFile(join(dir, 'lib/client.js'))
    const digest = createHash('sha256').update(original).digest('hex')
    assert.equal(digest, metadata.stockClients?.[name], `Unexpected stock Desktop client for ${name}`)

    const output = join(target, 'desktop-overrides', name)
    await mkdir(join(output, 'lib'), { recursive: true })
    const replacement = {
      name: manifest.name,
      version: manifest.version,
      type: 'module',
      exports: { '.': './lib/index.js', './client': './lib/client.js', './package.json': './package.json' },
      dsh: manifest.dsh,
    }
    await writeFile(join(output, 'package.json'), JSON.stringify(replacement, null, 2) + '\n', 'utf8')
    await writeFile(join(output, 'lib/index.js'), `export * from ${JSON.stringify(entry)}\n`, 'utf8')
    const client = join(overlay, 'overrides', name, 'client.js')
    assert((await readFile(client)).length > 0, `Missing replacement client for ${name}`)
    await copyFile(client, join(output, 'lib/client.js'))
  }

  const imports = new Map(await Promise.all(hostModules.map(async name => [name, (await runtimePackage(runtime, name)).entry])))
  for (const name of ['index.js', 'typert.host.js']) {
    const path = join(target, 'lib', name)
    const original = await readFile(path, 'utf8')
    const bound = original.replace(/\bfrom (['"])([^'"]+)\1/g, (match, _quote, specifier) =>
      imports.has(specifier) ? `from ${JSON.stringify(imports.get(specifier))}` : match)
    await writeFile(path, bound, 'utf8')
  }
}

async function stageLegacyOverrides(overlay, target, runtime, release) {
  const expectedBase = pathToFileURL(runtime + '/').href
  for (const name of modules) {
    const relative = join('overrides', name)
    const manifest = await readJson(join(overlay, relative, 'package.json'))
    assert.equal(manifest.name, coreName(name))
    assert.equal(manifest.version, release)
    const host = await readFile(join(overlay, relative, 'lib/index.js'), 'utf8')
    assert(host.includes(expectedBase), `Overlay was built for a different Desktop installation (${name})`)
  }
  await cp(join(overlay, 'overrides'), join(target, 'desktop-overrides'), { recursive: true })
}

async function stage(overlay, target, runtime, release) {
  const manifest = await readJson(join(overlay, 'threadmap/package.json'))
  assert.equal(manifest.name, plugin)
  assert.equal(manifest.dsh?.compatibility?.dshReleases?.[release], 'compatible')
  const metadata = await readJson(join(overlay, 'release.json')).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  await mkdir(dirname(target), { recursive: true })
  const staging = await mkdtemp(target + '.staging-')
  const disabled = modules.map(name => `- id: ${name}\n  name: '${coreName(name)}'\n  disabled: true`)
  const replacements = modules.map(name =>
    `    - id: threadmap-${name}\n      name: './desktop-overrides/${name}/lib/index.js'`)
  try {
    await cp(join(overlay, 'threadmap'), staging, { recursive: true })
    if (metadata !== undefined) await stagePortableOverrides(overlay, staging, runtime, release, metadata, manifest)
    else await stageLegacyOverrides(overlay, staging, runtime, release)
    await writeFile(join(staging, 'cordis.patch.yml'), [...disabled, '- insert:', ...replacements,
      '    - id: thread-map', `      name: ${plugin}`, ''].join('\n'), 'utf8')
    await rename(staging, target)
  } catch (error) {
    await rm(staging, { recursive: true, force: true })
    throw error
  }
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
