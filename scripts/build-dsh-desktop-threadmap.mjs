import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  closeSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, openSync,
  readFileSync, readSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const workspace = resolve(import.meta.dirname, '..')
const desktopSourceCommits = new Map([
  ['0.3.0-rc.2', '3c8592f5417a5cb74e52832ac656260f3a3b58ee'],
  ['0.3.0-rc.3', '181d6850adc0aee018af2e4d66def7f42f23e3be'],
  ['0.3.0-rc.4', '22a53e17f6b4c38096bfa655da76c46f2f9887b3'],
])
const patch = join(workspace, 'patches/dsh-0.3.0-rc.1-threadmap-hooks.patch')
const modules = ['ui-conversation', 'ui-workspace']
const toolSources = [
  'packages/client/tsdown.client.ts',
  'packages/client/modules/src',
  'packages/client/web/src',
  'scripts',
]
const sha256 = contents => createHash('sha256').update(contents).digest('hex')
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', 'utf8')

function run(file, args, cwd, options = {}) {
  const result = spawnSync(file, args, { cwd, stdio: 'inherit', windowsHide: true, ...options })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${basename(file)} ${args[0]} failed (${result.status ?? result.signal})`)
  return result.stdout
}

// The Electron archive stores file offsets relative to the end of its header.
function extractDesktopModules(archive, target) {
  const fd = openSync(archive, 'r')
  try {
    function read(size, offset) {
      const bytes = Buffer.alloc(size)
      assert.equal(readSync(fd, bytes, 0, size, offset), size, 'Truncated Desktop archive')
      return bytes
    }
    const header = read(16, 0)
    const contents = JSON.parse(read(header.readUInt32LE(12), 16))
    const fileBase = 8 + header.readUInt32LE(4)
    const entryAt = path => path.split('/').reduce((entry, name) => entry?.files?.[name], contents)

    function copy(entry, archivePath, path, links = []) {
      assert(entry, `Missing Desktop archive entry ${archivePath}`)
      if (entry.link !== undefined) {
        assert(!links.includes(entry.link), `Circular Desktop archive link ${entry.link}`)
        assert(entry.link.split('/').every(name => name && name !== '..' && !name.includes('\\')))
        copy(entryAt(entry.link), entry.link, path, [...links, entry.link])
      } else if (entry.files !== undefined) {
        mkdirSync(path, { recursive: true })
        for (const [name, child] of Object.entries(entry.files)) {
          assert(name && name !== '.' && name !== '..' && !/[\\/:]/.test(name))
          copy(child, `${archivePath}/${name}`, join(path, name), links)
        }
      } else if (entry.unpacked) {
        copyFileSync(join(archive + '.unpacked', archivePath), path)
      } else {
        writeFileSync(path, read(entry.size, fileBase + Number(entry.offset)))
      }
    }

    const anchor = 'dsh/node_modules/@deepseek-ai/dsh/package.json'
    const manifest = entryAt(anchor)
    assert(manifest && !manifest.unpacked, 'Desktop archive is missing the DSH runtime manifest')
    const { version } = JSON.parse(read(manifest.size, fileBase + Number(manifest.offset)))
    assert(desktopSourceCommits.has(version), `No ThreadMap build is configured for DSH Desktop ${version}`)
    copy(entryAt('dsh/node_modules'), 'dsh/node_modules', target)
    return version
  } finally {
    closeSync(fd)
  }
}

function buildPlugin(scratch) {
  const buildRoot = join(scratch, 'plugin-build')
  const source = join(workspace, 'packages/dsh-threadmap')
  const plugin = join(buildRoot, 'packages/dsh-threadmap')
  mkdirSync(plugin, { recursive: true })
  mkdirSync(join(buildRoot, 'scripts'))
  for (const file of ['package.json', 'tsconfig.host.json', 'tsconfig.client.json', 'tsconfig.base.json']) {
    copyFileSync(join(workspace, file), join(buildRoot, file))
  }
  copyFileSync(join(workspace, 'scripts/generate-typert.mjs'), join(buildRoot, 'scripts/generate-typert.mjs'))
  for (const file of ['src', 'package.json', 'tsconfig.host.json', 'tsconfig.client.json', 'tsdown.config.ts']) {
    cpSync(join(source, file), join(plugin, file), { recursive: true })
  }
  symlinkSync(join(workspace, '.reference'), join(buildRoot, '.reference'), 'junction')
  symlinkSync(join(source, 'node_modules'), join(plugin, 'node_modules'), 'junction')
  symlinkSync(join(workspace, 'node_modules'), join(buildRoot, 'node_modules'), 'junction')
  const env = { ...process.env, DSH_TARGET_ROOT: join(workspace, '.reference/deepseek-harness') }
  if (process.env.npm_execpath) run(process.execPath, [process.env.npm_execpath, 'run', 'build'], buildRoot, { env })
  else run('cmd.exe', ['/d', '/c', 'npm.cmd run build'], buildRoot, { env })
  return { source, lib: join(plugin, 'lib') }
}

async function buildDesktopClients(project, source, buildDeps, desktopVersion, overlay) {
  const dependencies = join(project, 'node_modules')
  const editorDeps = join(source, 'packages/client/ui-conversation/node_modules')
  for (const name of ['tsdown', 'lightningcss', 'clsx', 'lexical',
    '@lexical/history', '@lexical/plain-text', '@lexical/text', '@lexical/utils']) {
    const dependency = [join(buildDeps, name), join(editorDeps, name)]
      .find(path => existsSync(join(path, 'package.json')))
    assert(dependency, `Missing build dependency ${name} in ${buildDeps} or ${editorDeps}`)
    const target = join(dependencies, name)
    if (!existsSync(target)) {
      mkdirSync(dirname(target), { recursive: true })
      symlinkSync(dependency, target, 'junction')
    }
  }
  for (const entry of toolSources) {
    const target = join(project, entry)
    mkdirSync(dirname(target), { recursive: true })
    cpSync(join(source, entry), target, { recursive: true })
  }
  for (const name of modules) {
    const stock = join(dependencies, `@deepseek-ai/dsh-client-${name}`)
    const work = join(project, 'packages/client', name)
    assert.equal(readJson(join(stock, 'package.json')).version, desktopVersion)
    mkdirSync(work)
    cpSync(join(stock, 'src'), join(work, 'src'), { recursive: true })
    copyFileSync(join(stock, 'package.json'), join(work, 'package.json'))
  }

  // Keep git apply rooted at the staged Desktop files in a regular Git clone, too.
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: dirname(project) }
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete env[key]
  run('git', ['apply', '--check', patch], project, { env })
  run('git', ['apply', patch], project, { env })
  run('git', ['apply', '--reverse', '--check', patch], project, { env })
  const { build } = await import(pathToFileURL(join(dependencies, 'tsdown/dist/index.mjs')))
  const { clientBundle } = await import(pathToFileURL(join(project, 'packages/client/tsdown.client.ts')))
  const stockClients = {}
  for (const name of modules) {
    const work = join(project, 'packages/client', name)
    const config = clientBundle(work, [])({}).find(options => options.platform === 'browser')
    assert(config, `Missing browser build for ${name}`)
    await build({
      ...config,
      cwd: work,
      config: false,
      sourcemap: false,
      plugins: [...config.plugins, {
        name: 'threadmap-desktop-resolved-imports',
        onLog(_level, log) {
          if (log.code === 'UNRESOLVED_IMPORT') this.error(log.message)
        },
      }],
    })
    const output = join(overlay, 'overrides', name)
    mkdirSync(output, { recursive: true })
    copyFileSync(join(work, 'lib/client.js'), join(output, 'client.js'))
    const stock = join(dependencies, `@deepseek-ai/dsh-client-${name}`)
    copyFileSync(join(stock, 'LICENSE'), join(output, 'LICENSE'))
    stockClients[name] = sha256(readFileSync(join(stock, 'lib/client.js')))
  }
  return stockClients
}

const { values } = parseArgs({ options: {
  'desktop-exe': { type: 'string' },
  'dsh-source': { type: 'string' },
  'build-deps': { type: 'string' },
  'output-dir': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} })
if (values.help || !values['desktop-exe'] || !values['dsh-source']) {
  console.log('npm run threadmap:desktop:build -- --desktop-exe <exe> --dsh-source <source> [--build-deps <node_modules>] [--output-dir <directory>]')
  process.exit(values.help ? 0 : 1)
}
assert.equal(process.platform, 'win32', 'This release targets Windows Desktop')
const desktop = resolve(values['desktop-exe'])
assert(existsSync(desktop), `Desktop executable not found: ${desktop}`)
const archive = join(dirname(desktop), 'resources/app.asar')
const source = resolve(values['dsh-source'])
for (const entry of toolSources) assert(existsSync(join(source, entry)), `Missing DSH build input ${entry}`)
const buildDeps = resolve(values['build-deps'] ?? join(source, 'node_modules'))
const output = resolve(values['output-dir'] ?? join(workspace, '.runtime/threadmap-desktop-release'))
mkdirSync(output, { recursive: true })
const scratch = mkdtempSync(join(output, '.threadmap-build-'))
try {
  const desktopBuild = join(scratch, 'desktop-build')
  const desktopVersion = extractDesktopModules(archive, join(desktopBuild, 'node_modules'))
  if (existsSync(join(source, '.git'))) {
    const expectedCommit = desktopSourceCommits.get(desktopVersion)
    const commit = run('git', ['-C', source, 'rev-parse', 'HEAD'], workspace, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
    assert.equal(commit.trim(), expectedCommit, `Use DSH ${desktopVersion} source at ${expectedCommit}`)
  }
  const bundle = join(scratch, 'bundle')
  const overlay = join(bundle, 'overlay')
  const plugin = join(overlay, 'threadmap')
  mkdirSync(plugin, { recursive: true })

  const pluginBuild = buildPlugin(scratch)
  for (const file of ['package.json', 'README.md', 'README.zh.md', 'DESKTOP.md', 'LICENSE']) {
    copyFileSync(join(pluginBuild.source, file), join(plugin, file))
  }
  cpSync(pluginBuild.lib, join(plugin, 'lib'), {
    recursive: true,
    filter: path => !path.endsWith('.tsbuildinfo'),
  })
  const stockClients = await buildDesktopClients(desktopBuild, source, buildDeps, desktopVersion, overlay)
  const { version, name } = readJson(join(plugin, 'package.json'))
  const release = { format: 1, name, version, desktopVersion, stockClients }
  writeJson(join(overlay, 'release.json'), release)
  for (const file of ['install-dsh-desktop-threadmap.ps1', 'dsh-rc5-desktop-package.mjs']) {
    copyFileSync(join(workspace, 'scripts', file), join(bundle, file))
  }
  copyFileSync(join(workspace, 'packages/dsh-threadmap/DESKTOP.md'), join(bundle, 'README.md'))

  const fileName = `${name}-${version}-desktop-${desktopVersion}-windows.zip`
  const zip = join(scratch, fileName)
  run('tar.exe', ['-a', '-c', '-f', zip, '-C', bundle, '.'], workspace)
  const digest = sha256(readFileSync(zip))
  renameSync(zip, join(output, fileName))
  writeFileSync(join(output, fileName + '.sha256'), `${digest}  ${fileName}\n`, 'utf8')
  console.log(`Package: ${join(output, fileName)}`)
  console.log(`SHA-256: ${digest}`)
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
