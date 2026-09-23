import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createDefaultCatalog } from '../src/core/defaults.mjs'
import { sha256File } from '../src/core/util.mjs'

test('fresh clones include exact ThreadMap patches and portable built-in paths', async () => {
  const workspaceRoot = join(import.meta.dirname, '..', '..', '..')
  const catalog = createDefaultCatalog(workspaceRoot)
  assert.equal(catalog.versions.length, 4)
  assert.equal(catalog.patches.length, 4)
  assert.deepEqual(catalog.plugins[0].versions, catalog.versions.map(item => item.id))
  assert.equal(catalog.plugins[0].source.location, join(workspaceRoot, 'packages', 'dsh-threadmap'))

  for (const version of catalog.versions) {
    assert.equal(version.source.kind, 'git')
    assert.match(version.source.location, /^https:\/\//)
    assert.equal(version.adapterStatus, 'verified')
  }
  for (const patch of catalog.patches) {
    await access(patch.file)
    assert.equal(await sha256File(patch.file), patch.sha256)
  }
  await access(join(workspaceRoot, 'packages', 'dsh-threadmap', 'lib', 'index.js'))
  await access(join(workspaceRoot, 'packages', 'dsh-threadmap', 'lib', 'client.js'))
})
