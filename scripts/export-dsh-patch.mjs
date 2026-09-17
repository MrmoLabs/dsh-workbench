import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const workspaceRoot = resolve(scriptDir, '..')
const version = process.argv[2] ?? '0.1.5-rc.1'
const defaultSource = version === '0.1.5-rc.1'
  ? join(workspaceRoot, '.reference', 'deepseek-harness')
  : join(workspaceRoot, '.work', `dsh-${version}-threadmap`)
const dshRoot = resolve(process.argv[3] ?? defaultSource)
const output = join(workspaceRoot, 'patches', `dsh-${version}-threadmap-hooks.patch`)
const gitPrefix = ['-c', `safe.directory=${dshRoot.replaceAll('\\', '/')}`, '-C', dshRoot]

function git(args, accepted = [0]) {
  const result = spawnSync('git', [...gitPrefix, ...args], { encoding: 'utf8' })
  if (!accepted.includes(result.status ?? -1)) {
    throw new Error(result.stderr || `git ${args.join(' ')} failed`)
  }
  return result.stdout
}

let content = git(['diff', '--binary', '--no-ext-diff', 'HEAD'])
const untracked = git(['ls-files', '--others', '--exclude-standard', '-z'])
  .split('\0').filter(Boolean).sort()
for (const file of untracked) {
  content += git(['diff', '--binary', '--no-ext-diff', '--no-index', '--', '/dev/null', file], [0, 1])
}
writeFileSync(output, content, 'utf8')
const digest = createHash('sha256').update(readFileSync(output)).digest('hex').toUpperCase()
console.log(`${output}\nSHA-256 ${digest}`)
