import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const scriptRoot = dirname(fileURLToPath(import.meta.url))
const workspaceRoot = resolve(scriptRoot, '..')
const packageLib = join(workspaceRoot, 'packages', 'dsh-threadmap', 'lib')
const generatedFiles = [
  'typert.host.js',
  'typert.host.d.ts',
  'typert.remote-client.js',
  'typert.remote-client.d.ts',
  'typert.remote-client.d.ts.map',
]

function run(file, args, options = {}) {
  const result = spawnSync(file, args, {
    cwd: workspaceRoot,
    encoding: 'utf8',
    stdio: 'pipe',
    ...options,
  })
  if (result.status !== 0) {
    throw new Error([result.stdout, result.stderr].filter(Boolean).join('\n').trim() || `${file} 执行失败`)
  }
  return result.stdout.trim()
}

async function findBuiltSource(versionId) {
  const environmentsRoot = join(workspaceRoot, '.runtime', 'environment-manager', 'environments')
  for (const entry of await readdir(environmentsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    try {
      const manifest = JSON.parse(await readFile(join(environmentsRoot, entry.name, 'build.json'), 'utf8'))
      if (manifest.versionId === versionId) return join(environmentsRoot, entry.name, 'source')
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  throw new Error(`没有找到 ${versionId} 的已构建实例，无法复用其离线依赖进行兼容检查`)
}

async function snapshotGeneratedFiles() {
  const snapshot = new Map()
  for (const file of generatedFiles) {
    try {
      snapshot.set(file, await readFile(join(packageLib, file)))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      snapshot.set(file, undefined)
    }
  }
  return snapshot
}

async function restoreGeneratedFiles(snapshot) {
  for (const [file, content] of snapshot) {
    const target = join(packageLib, file)
    if (content === undefined) await rm(target, { force: true })
    else await writeFile(target, content)
  }
}

async function checkVersion({ name, repository, commit, patch, dependencySource }) {
  const tempRoot = await mkdtemp(join(tmpdir(), 'dsh-threadmap-compat-'))
  const source = join(tempRoot, 'source')
  try {
    const safeRepository = repository.replaceAll('\\', '/')
    run('git', [
      '-c', `safe.directory=${safeRepository}`,
      '-c', `safe.directory=${safeRepository}/.git`,
      'clone', '--no-hardlinks', '--quiet', repository, source,
    ])
    run('git', ['checkout', '--detach', '--quiet', commit], { cwd: source })
    run('git', ['apply', '--check', patch], { cwd: source })
    run('git', ['apply', patch], { cwd: source })
    const temporaryModules = join(source, 'node_modules')
    const dependencyAggregator = join(dependencySource, 'node_modules', '.pnpm', 'node_modules')
    await mkdir(temporaryModules)
    await symlink(join(dependencySource, 'node_modules', 'typescript'), join(temporaryModules, 'typescript'), 'junction')
    await symlink(join(dependencyAggregator, 'zod'), join(temporaryModules, 'zod'), 'junction')
    await symlink(
      join(dependencySource, 'packages', 'typert', 'generator', 'lib'),
      join(source, 'packages', 'typert', 'generator', 'lib'),
      'junction',
    )
    run(process.execPath, [join(workspaceRoot, 'scripts', 'generate-typert.mjs')], {
      cwd: workspaceRoot,
      env: { ...process.env, DSH_TARGET_ROOT: source },
    })
    console.log(`${name}: 补丁与 ThreadMap 类型兼容检查通过`)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
}

const generatedSnapshot = await snapshotGeneratedFiles()
try {
  const rcRepository = join(workspaceRoot, '.reference', 'deepseek-harness')
  const alphaRepository = join(workspaceRoot, '.runtime', 'environment-manager', 'sources', 'dsh-0.1.6-alpha.1')
  const alpha2Repository = join(workspaceRoot, '.runtime', 'environment-manager', 'sources', 'dsh-0.1.6-alpha.2')
  const alpha7Repository = join(workspaceRoot, '.runtime', 'environment-manager', 'sources', 'dsh-0.1.7-alpha.2')
  const alphaBuiltSource = await findBuiltSource('dsh-0.1.6-alpha.1')
  const alpha2BuiltSource = await findBuiltSource('dsh-0.1.6-alpha.2')
  const alpha7BuiltSource = await findBuiltSource('dsh-0.1.7-alpha.2')
  await checkVersion({
    name: 'DSH 0.1.5-rc.1',
    repository: rcRepository,
    commit: '183f08e9c6dde7e36cd2318eaee70b0da08fb35e',
    patch: join(workspaceRoot, 'patches', 'dsh-0.1.5-rc.1-threadmap-hooks.patch'),
    dependencySource: rcRepository,
  })
  await checkVersion({
    name: 'DSH 0.1.6-alpha.1',
    repository: alphaRepository,
    commit: '0a15e36e7f82b6ed45af6fa9759f29b40dcd965d',
    patch: join(workspaceRoot, 'patches', 'dsh-0.1.6-alpha.1-threadmap-hooks.patch'),
    dependencySource: alphaBuiltSource,
  })
  await checkVersion({
    name: 'DSH 0.1.6-alpha.2',
    repository: alpha2Repository,
    commit: 'ddefc45fbc7f8e46dd73185e68295696d1297887',
    patch: join(workspaceRoot, 'patches', 'dsh-0.1.6-alpha.2-threadmap-hooks.patch'),
    dependencySource: alpha2BuiltSource,
  })
  await checkVersion({
    name: 'DSH 0.1.7-alpha.2',
    repository: alpha7Repository,
    commit: '00102833dfaee1da9f48a3a8eae9d34005a75218',
    patch: join(workspaceRoot, 'patches', 'dsh-0.1.7-alpha.2-threadmap-hooks.patch'),
    dependencySource: alpha7BuiltSource,
  })
} finally {
  await restoreGeneratedFiles(generatedSnapshot)
}
