import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'
import { assertInside } from '../core/util.mjs'

const exec = promisify(execFile)
const releases = new Map([
  ['0.3.0-rc.2', {
    version: '0.1.0-alpha.1',
    url: 'https://github.com/MrmoLabs/dsh-workbench/releases/download/threadmap-v0.1.0-alpha.1/dsh-threadmap-0.1.0-alpha.1-desktop-0.3.0-rc.2-windows.zip',
    size: 515030,
    sha256: '9f27b8968c7cbb701b83778429fc6c062f79cb444416d0016ae3c27be6b624de',
  }],
])

async function execute(file, args, options = {}) {
  try {
    const { stdout } = await exec(file, args, { ...options, windowsHide: true })
    return stdout.trim()
  } catch (error) {
    throw new Error(error.stderr?.trim() || error.message, { cause: error })
  }
}

async function checkedDownload(release, request) {
  const response = await request(release.url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok || !response.body) throw new Error(`下载 ThreadMap 失败（HTTP ${response.status}）`)
  const hash = createHash('sha256')
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.byteLength
    if (size > release.size) throw new Error('ThreadMap 安装包大小与发布记录不符')
    hash.update(chunk)
    chunks.push(chunk)
  }
  if (size !== release.size || hash.digest('hex') !== release.sha256) throw new Error('ThreadMap 安装包 SHA-256 校验失败')
  return Buffer.concat(chunks, size)
}

export async function installDesktopThreadMap({ desktopExe, dshHome }, dataRoot, {
  platform = process.platform,
  command = execute,
  request = fetch,
} = {}) {
  if (platform !== 'win32') throw new Error('ThreadMap 独立安装功能适用于 Windows Desktop')
  if (typeof desktopExe !== 'string' || !isAbsolute(desktopExe) || basename(desktopExe).toLowerCase() !== 'deepseek harness.exe') {
    throw new Error('请填写本机 DeepSeek Harness.exe 的完整路径')
  }
  if (dshHome && (typeof dshHome !== 'string' || !isAbsolute(dshHome))) throw new Error('DSH Home 必须是本机绝对路径')
  const path = await realpath(desktopExe)
  if (!(await stat(path)).isFile()) throw new Error('DeepSeek Harness.exe 必须是文件')
  const desktopVersion = await command('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference = 'Stop'; (Get-Item -LiteralPath $env:THREADMAP_DESKTOP_EXE).VersionInfo.FileVersion",
  ], { env: { ...process.env, THREADMAP_DESKTOP_EXE: path } })
  const release = releases.get(desktopVersion)
  if (!release) throw new Error(`DSH Desktop ${desktopVersion || '版本未知'} 暂无独立 ThreadMap 安装包`)

  const bytes = await checkedDownload(release, request)
  const root = await realpath(dataRoot)
  const scratch = await mkdtemp(join(root, 'threadmap-desktop-'))
  try {
    const archive = join(scratch, 'threadmap.zip')
    await writeFile(archive, bytes, { flag: 'wx' })
    await command('tar.exe', ['-xf', archive, '-C', scratch])
    const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File',
      join(scratch, 'install-dsh-desktop-threadmap.ps1'), '-DesktopExe', path]
    if (dshHome) args.push('-DshHome', dshHome)
    await command('powershell.exe', args)
    return { desktopVersion, pluginVersion: release.version }
  } finally {
    await rm(assertInside(root, scratch, 'ThreadMap temporary directory'), { recursive: true, force: true })
  }
}
