import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ManagerStore } from '../src/persistence/store.mjs'
import { PluginSourceManager } from '../src/services/plugin-source.mjs'

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' })
}

test('git plugin source is cloned once into the managed catalog', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-plugin-source-'))
  const repository = join(root, 'plugin-repository')
  const dataRoot = join(root, 'manager')
  try {
    await import('node:fs/promises').then(fs => fs.mkdir(repository, { recursive: true }))
    await writeFile(join(repository, 'package.json'), '{"name":"managed-plugin","version":"1.0.0"}\n', 'utf8')
    await writeFile(join(repository, 'bundle.js'), 'export const managed = true\n', 'utf8')
    git(repository, ['init'])
    git(repository, ['config', 'user.email', 'manager-test@example.invalid'])
    git(repository, ['config', 'user.name', 'Manager Test'])
    git(repository, ['add', '.'])
    git(repository, ['commit', '-m', 'plugin baseline'])
    const commit = git(repository, ['rev-parse', 'HEAD']).trim()
    const store = new ManagerStore({ dataRoot, workspaceRoot: root })
    await store.load()
    const manager = new PluginSourceManager(store)
    const plugin = await manager.register({
      id: 'managed-plugin', name: 'Managed Plugin', sourceKind: 'git', sourceLocation: repository, sourceRef: commit, versions: ['dsh-0.1.5-rc.1'],
    })
    assert.equal(plugin.packageName, 'managed-plugin')
    assert.equal(plugin.source.kind, 'git')
    assert.equal(plugin.source.ref, commit)
    assert.equal(plugin.source.requestedRef, commit)
    assert.match(await readFile(join(store.pluginSourceRoot('managed-plugin'), 'bundle.js'), 'utf8'), /managed = true/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
