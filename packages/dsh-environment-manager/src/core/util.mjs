import { createHash, randomUUID } from 'node:crypto'
import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

// Side-effect-free validation and filesystem primitives used across layers.

export function nowIso() {
  return new Date().toISOString()
}

export function makeId(prefix = '') {
  return `${prefix}${randomUUID().replaceAll('-', '').slice(0, 12)}`
}

export function assertId(value, label = 'id') {
  if (!/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(value ?? '')) {
    throw new Error(`${label} 只能包含字母、数字、点、下划线和连字符`)
  }
  return value
}

export function assertPort(value) {
  const port = Number(value)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('端口必须是 1024 到 65535 之间的整数')
  }
  return port
}

export function assertInside(root, target, label = 'path') {
  const rootPath = resolve(root)
  const targetPath = resolve(target)
  const prefix = rootPath.endsWith(sep) ? rootPath : `${rootPath}${sep}`
  if (targetPath !== rootPath && !targetPath.startsWith(prefix)) {
    throw new Error(`${label} 超出允许目录`)
  }
  return targetPath
}

export async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

export async function sha256File(path) {
  const content = await readFile(path)
  return createHash('sha256').update(content).digest('hex').toUpperCase()
}

export async function writeJsonAtomic(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: 'utf8' })
  try {
    await rename(temporary, path)
  } catch (error) {
    if (process.platform !== 'win32') throw error
    await rm(path, { force: true })
    await rename(temporary, path)
  }
}

export function interpolate(value, variables) {
  return String(value).replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (_, key) => {
    if (!(key in variables)) throw new Error(`命令模板缺少变量：${key}`)
    return String(variables[key])
  })
}

export function publicEnvironment(environment, status) {
  const { process: _process, ...rest } = environment
  return { ...rest, status }
}
