import { spawn } from 'node:child_process'
import { mkdir, open } from 'node:fs/promises'
import { dirname } from 'node:path'
import { once } from 'node:events'
import { setTimeout } from 'node:timers/promises'
import { interpolate } from './util.mjs'

export function materializeRecipe(recipe, variables) {
  if (!recipe?.file) throw new Error('当前 DSH 版本没有配置此操作的命令')
  return {
    file: interpolate(recipe.file, variables),
    args: (recipe.args ?? []).map(value => interpolate(value, variables)),
  }
}

/** Quote one trusted recipe argument for cmd.exe without enabling expansion. */
function quoteCmdArgument(value) {
  const text = String(value)
  if (text.includes('\0') || /[\r\n]/.test(text)) throw new Error('Windows 命令参数不能包含换行或 NUL')
  return `"${text.replaceAll('%', '%%').replaceAll('"', '""')}"`
}

/**
 * Route Windows command wrappers through cmd.exe while keeping every recipe
 * field separately quoted. Native executables continue to bypass the shell.
 */
export function resolveSpawnCommand(command, platform = process.platform, comspec = process.env.ComSpec || 'cmd.exe') {
  if (platform !== 'win32' || !/\.(?:cmd|bat)$/i.test(command.file)) return command
  const line = [command.file, ...(command.args ?? [])].map(quoteCmdArgument).join(' ')
  return {
    file: comspec,
    args: ['/d', '/s', '/v:off', '/c', `"${line}"`],
    windowsVerbatimArguments: true,
  }
}

export function detachedSpawnOptions(platform = process.platform) {
  return {
    // DETACHED_PROCESS creates a new console on Windows. Keeping the child in
    // the manager's process group and hiding its window matches native DSH.
    detached: platform !== 'win32',
    windowsHide: true,
  }
}

export async function runCommand(command, options = {}) {
  const { cwd, env, logFile, onLine, signal } = options
  if (signal?.aborted) throw new Error(`操作已${signal.reason === 'paused' ? '暂停' : '取消'}`)
  if (logFile) await mkdir(dirname(logFile), { recursive: true })
  const handle = logFile ? await open(logFile, 'a') : undefined
  const executable = resolveSpawnCommand(command)
  return await new Promise((resolve, reject) => {
    const child = spawn(executable.file, executable.args ?? [], {
      cwd,
      env: { ...process.env, ...env },
      shell: false,
      windowsHide: true,
      windowsVerbatimArguments: executable.windowsVerbatimArguments,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const abort = () => {
      stopProcessTree(child.pid).catch(() => child.kill())
    }
    signal?.addEventListener('abort', abort, { once: true })
    const consume = chunk => {
      const text = chunk.toString()
      handle?.appendFile(text).catch(() => {})
      onLine?.(text)
    }
    child.stdout.on('data', consume)
    child.stderr.on('data', consume)
    child.once('error', reject)
    child.once('exit', code => {
      signal?.removeEventListener('abort', abort)
      handle?.close().catch(() => {})
      if (signal?.aborted) reject(new Error(`操作已${signal.reason === 'paused' ? '暂停' : '取消'}`))
      else if (code === 0) resolve({ code })
      else reject(new Error(`${command.file} 退出，代码 ${code}`))
    })
  })
}

export async function spawnDetached(command, options = {}) {
  const { cwd, env, logFile } = options
  await mkdir(dirname(logFile), { recursive: true })
  const handle = await open(logFile, 'a')
  const executable = resolveSpawnCommand(command)
  const child = spawn(executable.file, executable.args ?? [], {
    cwd,
    env: { ...process.env, ...env },
    ...detachedSpawnOptions(),
    shell: false,
    windowsVerbatimArguments: executable.windowsVerbatimArguments,
    stdio: ['ignore', handle.fd, handle.fd],
  })
  try {
    await once(child, 'spawn')
    child.unref()
  } finally {
    await handle.close()
  }
  return child.pid
}

export function isProcessRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

export async function stopProcessTree(pid) {
  if (!isProcessRunning(pid)) return
  try {
    if (process.platform === 'win32') {
      await runCommand({ file: 'taskkill.exe', args: ['/PID', String(pid), '/T', '/F'] })
    } else {
      process.kill(-pid, 'SIGTERM')
    }
  } catch (error) {
    if (isProcessRunning(pid)) throw error
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    if (!isProcessRunning(pid)) return
    await setTimeout(50)
  }
  throw new Error(`进程 ${pid} 未能停止`)
}
