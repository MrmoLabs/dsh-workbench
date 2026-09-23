import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ManagerStore } from '../src/persistence/store.mjs'
import { OfficialSourceManager, parseOfficialTags } from '../src/services/official-source.mjs'

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' })
}

test('official tags use peeled commits and semantic version ordering', () => {
  const output = [
    'aaa refs/tags/dsh-v0.1.5-rc.2',
    'bbb refs/tags/dsh-v0.1.6-alpha.1',
    'ccc refs/tags/dsh-v0.1.5',
    'ddd refs/tags/dsh-v0.1.5^{}',
    'eee refs/tags/not-a-dsh-version',
  ].join('\n')
  const tags = parseOfficialTags(output)
  assert.deepEqual(tags.map(item => item.version), ['0.1.6-alpha.1', '0.1.5', '0.1.5-rc.2'])
  assert.equal(tags.find(item => item.version === '0.1.5').commit, 'ddd')
})

test('one-click download clones an official tag and registers an inherited adapter', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-official-source-'))
  const repository = join(root, 'official')
  const dataRoot = join(root, 'manager')
  try {
    await import('node:fs/promises').then(fs => fs.mkdir(repository, { recursive: true }))
    git(repository, ['init'])
    git(repository, ['config', 'user.email', 'manager-test@example.invalid'])
    git(repository, ['config', 'user.name', 'Manager Test'])
    await writeFile(join(repository, 'README.md'), '# DSH test\n', 'utf8')
    git(repository, ['add', 'README.md'])
    git(repository, ['commit', '-m', 'baseline'])
    git(repository, ['tag', '-a', 'dsh-v0.1.6-alpha.1', '-m', 'test tag'])
    const expectedCommit = git(repository, ['rev-parse', 'HEAD']).trim()

    const store = new ManagerStore({ dataRoot, workspaceRoot: join(import.meta.dirname, '..', '..', '..') })
    await store.load()
    store.get().official.repository = repository
    const manager = new OfficialSourceManager(store)
    const tags = await manager.check()
    assert.equal(tags[0].commit, expectedCommit)
    const destination = await manager.download('dsh-v0.1.6-alpha.1')
    const version = store.findVersion('dsh-0.1.6-alpha.1')
    assert.equal(version.source.location, destination)
    assert.equal(version.source.ref, expectedCommit)
    assert.equal(version.adapterStatus, 'verified')
    assert.equal(version.adapterSourceVersionId, 'dsh-0.1.6-alpha.1')
    assert.equal(git(destination, ['rev-parse', 'HEAD']).trim(), expectedCommit)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
