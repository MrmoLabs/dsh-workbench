import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { runCommand } from '../core/command.mjs'
import { assertInside, exists, nowIso } from '../core/util.mjs'

const execFileAsync = promisify(execFile)

function parseVersion(value) {
  const [core, prerelease] = value.split('-', 2)
  const parts = core.split('.').map(Number)
  if (parts.length !== 3 || parts.some(part => !Number.isInteger(part))) return null
  return { parts, prerelease: prerelease?.split('.') ?? [] }
}

export function compareDshVersions(left, right) {
  const a = parseVersion(left)
  const b = parseVersion(right)
  if (!a || !b) return left.localeCompare(right)
  for (let index = 0; index < 3; index += 1) {
    if (a.parts[index] !== b.parts[index]) return a.parts[index] - b.parts[index]
  }
  if (!a.prerelease.length && b.prerelease.length) return 1
  if (a.prerelease.length && !b.prerelease.length) return -1
  const length = Math.max(a.prerelease.length, b.prerelease.length)
  for (let index = 0; index < length; index += 1) {
    if (a.prerelease[index] === undefined) return -1
    if (b.prerelease[index] === undefined) return 1
    if (a.prerelease[index] === b.prerelease[index]) continue
    const aNumber = /^\d+$/.test(a.prerelease[index]) ? Number(a.prerelease[index]) : null
    const bNumber = /^\d+$/.test(b.prerelease[index]) ? Number(b.prerelease[index]) : null
    if (aNumber !== null && bNumber !== null) return aNumber - bNumber
    if (aNumber !== null) return -1
    if (bNumber !== null) return 1
    return a.prerelease[index].localeCompare(b.prerelease[index])
  }
  return 0
}

export function parseOfficialTags(output, prefix = 'dsh-v') {
  const seen = new Map()
  for (const line of String(output).split(/\r?\n/)) {
    const [commit, ref] = line.trim().split(/\s+/)
    const marker = 'refs/tags/'
    if (!commit || !ref?.startsWith(marker)) continue
    const rawTag = ref.slice(marker.length)
    const peeled = rawTag.endsWith('^{}')
    const tag = peeled ? rawTag.slice(0, -3) : rawTag
    if (!tag.startsWith(prefix)) continue
    const version = tag.slice(prefix.length)
    if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) continue
    const previous = seen.get(tag)
    if (!previous || peeled) seen.set(tag, { tag, version, id: `dsh-${version}`, commit })
  }
  return [...seen.values()].sort((a, b) => compareDshVersions(b.version, a.version))
}

export class OfficialSourceManager {
  constructor(store) {
    this.store = store
  }

  async check(log = () => {}) {
    const official = this.store.get().official
    log(`检查 ${official.repository}`)
    const { stdout } = await execFileAsync('git', ['ls-remote', '--tags', official.repository], {
      encoding: 'utf8',
      timeout: 60_000,
      maxBuffer: 5_000_000,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    })
    const tags = parseOfficialTags(stdout, official.tagPrefix)
    official.tags = tags
    official.lastCheckedAt = nowIso()
    await this.store.record('official.checked', `已检查官方 Tag，共 ${tags.length} 个`, 'official-tags')
    log(`发现 ${tags.length} 个官方 Tag`)
    return tags
  }

  async download(tagName, log = () => {}, { signal } = {}) {
    const official = this.store.get().official
    const tag = official.tags.find(item => item.tag === tagName)
    if (!tag) throw new Error('该 Tag 不在最近一次官方检查结果中，请先重新检查')
    const destination = this.store.sourceRoot(tag.id)
    const staging = assertInside(join(this.store.dataRoot, 'sources'), `${destination}.partial`, '源码临时目录')
    if (await exists(join(destination, '.git'))) {
      const commit = await this.readHead(destination)
      if (commit !== tag.commit) throw new Error(`本地 ${tag.tag} 提交与官方检查结果不一致`)
      await this.registerDownloadedVersion(tag, destination)
      log(`${tag.tag} 已在本地，无需重复下载`)
      return destination
    }
    await mkdir(dirname(destination), { recursive: true })
    try {
      log(`准备下载 ${tag.tag}`)
      if (!(await exists(join(staging, '.git')))) {
        await rm(staging, { recursive: true, force: true })
        await mkdir(staging, { recursive: true })
        await runCommand({ file: 'git', args: ['init'] }, { cwd: staging, onLine: log, signal })
        await runCommand({ file: 'git', args: ['remote', 'add', 'origin', official.repository] }, { cwd: staging, onLine: log, signal })
      } else {
        log('发现已下载的部分数据，将从断点继续')
        for (const lock of ['shallow.lock', 'index.lock', 'config.lock', 'packed-refs.lock', 'FETCH_HEAD.lock']) {
          await rm(join(staging, '.git', lock), { force: true })
        }
        await runCommand({ file: 'git', args: ['remote', 'set-url', 'origin', official.repository] }, { cwd: staging, onLine: log, signal })
      }
      log(`拉取 ${tag.tag}，Git 将持续报告接收进度`)
      await runCommand({
        file: 'git',
        args: ['fetch', '--progress', '--force', '--depth=1', 'origin', `refs/tags/${tag.tag}:refs/tags/${tag.tag}`],
      }, { cwd: staging, onLine: log, signal })
      await runCommand({ file: 'git', args: ['checkout', '--detach', tag.commit] }, { cwd: staging, onLine: log, signal })
      const commit = await this.readHead(staging)
      if (commit !== tag.commit) throw new Error(`下载后的提交校验失败：期望 ${tag.commit}，实际 ${commit}`)
      await rename(staging, destination)
      await this.registerDownloadedVersion(tag, destination)
      await this.store.record('official.downloaded', `${tag.tag} 已拉取到本地`, tag.id)
      log(`${tag.tag} 已下载并登记`)
      return destination
    } catch (error) {
      if (signal?.aborted && signal.reason === 'cancelled') {
        await rm(staging, { recursive: true, force: true })
      }
      throw error
    }
  }

  async cancelDownload(tagName) {
    const tag = this.store.get().official.tags.find(item => item.tag === tagName)
    if (!tag) return
    await rm(`${this.store.sourceRoot(tag.id)}.partial`, { recursive: true, force: true })
  }

  async readHead(repository) {
    const { stdout } = await execFileAsync('git', ['-c', `safe.directory=${repository}`, 'rev-parse', 'HEAD'], {
      cwd: repository,
      encoding: 'utf8',
      timeout: 15_000,
      windowsHide: true,
    })
    return stdout.trim()
  }

  async registerDownloadedVersion(tag, destination) {
    const existing = this.store.get().catalog.versions.find(item => item.id === tag.id)
    const inherited = existing ?? this.findAdapterTemplate(tag.version)
    if (!inherited?.recipes?.start) throw new Error('没有可继承的 DSH 命令适配器，请先登记版本适配器')
    await this.store.registerVersion({
      id: tag.id,
      name: `DSH ${tag.version}`,
      source: { kind: 'local-git', location: destination, ref: tag.commit },
      recipes: structuredClone(inherited.recipes),
      adapterStatus: existing?.adapterStatus ?? 'inherited',
      adapterSourceVersionId: existing?.adapterSourceVersionId ?? inherited.id,
      officialTag: tag.tag,
      officialCommit: tag.commit,
    })
  }

  findAdapterTemplate(targetVersion) {
    const versions = this.store.get().catalog.versions.filter(item => item.recipes?.start)
    versions.sort((a, b) => {
      const aVersion = a.id.replace(/^dsh-/, '')
      const bVersion = b.id.replace(/^dsh-/, '')
      const aDistance = compareDshVersions(aVersion, targetVersion) <= 0 ? 0 : 1
      const bDistance = compareDshVersions(bVersion, targetVersion) <= 0 ? 0 : 1
      if (aDistance !== bDistance) return aDistance - bDistance
      return compareDshVersions(bVersion, aVersion)
    })
    return versions[0]
  }
}
