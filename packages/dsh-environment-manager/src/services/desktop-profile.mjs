import { cp, lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative } from 'node:path'
import { exists, makeId, writeJsonAtomic } from '../core/util.mjs'

const OWNERSHIP_FILE = '.workbench-plugins.json'
const PACKAGE_NAME = /^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*$/i
const fixedHostPort = /(--port['"]\s*,\s*['"])19387(['"])/g

export async function configureDesktopHostPort(sourceDir) {
  const path = join(sourceDir, 'apps', 'desktop-host', 'src', 'index.ts')
  const source = await readFile(path, 'utf8')
  const matches = [...source.matchAll(fixedHostPort)]
  if (matches.length !== 1) {
    if (matches.length === 0 && /--port['"]\s*,\s*['"]0['"]/.test(source)) return
    throw new Error('Desktop Host 端口声明已变化，请复核版本适配器')
  }
  await writeFile(path, source.replace(fixedHostPort, (_, prefix, suffix) => `${prefix}0${suffix}`), 'utf8')
}

function transactionRoot(profileDir) {
  return join(dirname(profileDir), '.workbench-desktop-plugins')
}

export async function desktopPluginDeploymentPending(profileDir) {
  return exists(transactionRoot(profileDir))
}

async function recoverProfile(profileDir, transaction) {
  const backup = join(transaction, 'previous')
  if (await exists(backup)) {
    await rm(profileDir, { recursive: true, force: true })
    await rename(backup, profileDir)
  } else if (await exists(join(transaction, 'fresh'))) {
    await rm(profileDir, { recursive: true, force: true })
  }
  await rm(transaction, { recursive: true, force: true })
}

function dependencySpec({ packageName, installSpec }, profileDir) {
  if (installSpec.startsWith('link:')) {
    return `link:${relative(profileDir, installSpec.slice(5)).replaceAll('\\', '/')}`
  }
  if (installSpec === packageName) return 'latest'
  if (installSpec.startsWith(`${packageName}@`) && installSpec.length > packageName.length + 1) {
    return installSpec.slice(packageName.length + 1)
  }
  throw new Error(`Desktop 插件 ${packageName} 的安装规格需要使用包名、包名@版本或插件快照`)
}

/** Keep the previous profile, including its dependency tree, until the caller saves the build. */
export async function deployDesktopProfile({ profileDir, plugins, initialize, install, log }) {
  const transaction = transactionRoot(profileDir)
  if (await exists(transaction)) await recoverProfile(profileDir, transaction)
  const ownershipPath = join(profileDir, OWNERSHIP_FILE)
  const previous = await exists(ownershipPath) ? JSON.parse(await readFile(ownershipPath, 'utf8')) : []
  if (!Array.isArray(previous) || previous.some(name => typeof name !== 'string' || !PACKAGE_NAME.test(name))) {
    throw new Error('Desktop 的受管插件记录无效')
  }
  if (!plugins.size && !previous.length) return undefined

  const specs = new Map()
  for (const { packageName, installSpec } of plugins.values()) {
    if (typeof packageName !== 'string' || !PACKAGE_NAME.test(packageName)) throw new Error(`Desktop 插件包名无效：${packageName}`)
    if (specs.has(packageName)) throw new Error(`重复选择 Desktop 插件包 ${packageName}`)
    specs.set(packageName, dependencySpec({ packageName, installSpec }, profileDir))
  }

  await mkdir(transaction, { recursive: true })
  const rollback = () => recoverProfile(profileDir, transaction)
  try {
    const backup = join(transaction, 'previous')
    if (await exists(profileDir)) {
      if (!(await lstat(profileDir)).isDirectory()) throw new Error('Desktop Profile 必须是实例内的目录')
      await rename(profileDir, backup)
      await cp(backup, profileDir, {
        recursive: true,
        verbatimSymlinks: true,
        filter: path => dirname(path) !== backup || !['node_modules', 'lock'].includes(basename(path)),
      })
    } else {
      await writeFile(join(transaction, 'fresh'), '', 'utf8')
    }
    await initialize()
    const path = join(profileDir, 'package.json')
    const manifest = JSON.parse(await readFile(path, 'utf8'))
    const dependencies = new Map(Object.entries(manifest.dependencies ?? {}))
    const bundles = manifest.dsh.profile.bundles
    for (const name of specs.keys()) {
      if (previous.includes(name)) continue
      if (dependencies.has(name) || bundles.includes(name) || Object.hasOwn(manifest.optionalDependencies ?? {}, name)
        || Object.hasOwn(manifest.devDependencies ?? {}, name)) {
        throw new Error(`Desktop Profile 已包含 ${name}，请先在 Desktop 中卸载同名插件`)
      }
    }
    for (const name of previous) dependencies.delete(name)
    for (const [name, spec] of specs) dependencies.set(name, spec)
    manifest.dependencies = Object.fromEntries(dependencies)
    manifest.dsh.profile.bundles = [...bundles.filter(name => !previous.includes(name)), ...specs.keys()]
    await writeJsonAtomic(path, manifest)
    log(`部署 Desktop 插件（${specs.size} 个受管包）`)
    await install()
    for (const name of specs.keys()) {
      const packageDir = join(profileDir, 'node_modules', name)
      const manifest = JSON.parse(await readFile(join(packageDir, 'package.json'), 'utf8'))
      const patch = manifest.dsh?.bundle?.patch
      if (manifest.name !== name || typeof patch !== 'string' || !patch || !(await exists(join(packageDir, patch)))) {
        throw new Error(`${name} 没有可启用的 DSH bundle`)
      }
    }
    await writeJsonAtomic(ownershipPath, [...specs.keys()])
    return {
      rollback,
      async commit() {
        const retired = `${transaction}-${makeId()}`
        await rename(transaction, retired)
        await rm(retired, { recursive: true, force: true }).catch(error => log(`旧 Desktop Profile 备份稍后可清理：${error.message}`))
      },
    }
  } catch (error) {
    await rollback()
    throw error
  }
}
