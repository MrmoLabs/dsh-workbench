import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createManagerServer } from '../src/http/server.mjs'
import { ManagerStore } from '../src/persistence/store.mjs'
import { EnvironmentManager } from '../src/services/environment-manager.mjs'
import { JobManager } from '../src/services/jobs.mjs'
import { OfficialSourceManager } from '../src/services/official-source.mjs'
import { PluginSourceManager } from '../src/services/plugin-source.mjs'

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' })
}

test('source browser is read-only and instance deletion supports archive mode', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manager-server-'))
  const repository = join(root, 'source')
  const dataRoot = join(root, 'data')
  let application
  try {
    await import('node:fs/promises').then(fs => fs.mkdir(repository, { recursive: true }))
    await writeFile(join(repository, 'README.md'), '# source browser\n', 'utf8')
    git(repository, ['init'])
    git(repository, ['config', 'user.email', 'manager-test@example.invalid'])
    git(repository, ['config', 'user.name', 'Manager Test'])
    git(repository, ['add', '.'])
    git(repository, ['commit', '-m', 'source'])
    const commit = git(repository, ['rev-parse', 'HEAD']).trim()
    const store = new ManagerStore({ dataRoot, workspaceRoot: root })
    await store.load()
    await store.registerVersion({
      id: 'source-test', name: 'Source Test', source: { kind: 'local-git', location: repository, ref: commit }, recipes: { start: { file: 'node', args: [] } },
    })
    await store.upsertEnvironment({ id: 'delete-test', name: 'Delete Test', versionId: 'source-test', patchIds: [], pluginIds: [], port: 4400, profile: 'web' })
    const manager = new EnvironmentManager(store)
    application = createManagerServer({
      store,
      manager,
      officialSources: new OfficialSourceManager(store),
      pluginSources: new PluginSourceManager(store),
      jobs: new JobManager(),
      host: '127.0.0.1',
      port: 0,
    })
    const address = await application.listen()
    const base = `http://127.0.0.1:${address.port}`
    const crossOriginInstall = await fetch(`${base}/api/desktop/threadmap/install`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://example.test' }, body: '{}',
    })
    assert.equal(crossOriginInstall.status, 403)
    const directory = await fetch(`${base}/api/catalog/versions/source-test/source`).then(response => response.json())
    assert.equal(directory.type, 'directory')
    assert.equal(directory.entries.some(item => item.name === 'README.md'), true)
    const file = await fetch(`${base}/api/catalog/versions/source-test/source?path=README.md`).then(response => response.json())
    assert.match(file.content, /source browser/)
    const reviewedResponse = await fetch(`${base}/api/catalog/versions/source-test/adapter-review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipes: { start: { file: 'node', args: ['server.mjs'] } } }),
    })
    assert.equal(reviewedResponse.status, 200)
    assert.equal(store.findVersion('source-test').adapterStatus, 'verified')
    const uploadResponse = await fetch(`${base}/api/catalog/plugins/dsh-threadmap-local/media`, {
      method: 'PUT', headers: { 'Content-Type': 'image/png', 'X-File-Name': encodeURIComponent('preview.png') }, body: Buffer.from('fake-png'),
    })
    assert.equal(uploadResponse.status, 201)
    const media = await uploadResponse.json()
    const imageResponse = await fetch(`${base}/api/catalog/plugins/dsh-threadmap-local/media/${media.id}`)
    assert.equal(imageResponse.status, 200)
    assert.equal(imageResponse.headers.get('content-type'), 'image/png')
    assert.deepEqual(Buffer.from(await imageResponse.arrayBuffer()), Buffer.from('fake-png'))
    const coverResponse = await fetch(`${base}/api/catalog/plugins/dsh-threadmap-local/media/${media.id}/cover`, { method: 'POST' })
    assert.equal(coverResponse.status, 200)
    const mediaDeletion = await fetch(`${base}/api/catalog/plugins/dsh-threadmap-local/media/${media.id}`, { method: 'DELETE' })
    assert.equal(mediaDeletion.status, 200)
    const duplicateResponse = await fetch(`${base}/api/environments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'delete-test', name: 'Duplicate', versionId: 'source-test', patchIds: [], pluginIds: [], port: 4401, profile: 'web' }),
    })
    assert.equal(duplicateResponse.status, 400)
    assert.match((await duplicateResponse.json()).error, /环境标识.*已被实例/)
    const editResponse = await fetch(`${base}/api/environments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ editingId: 'delete-test', id: 'delete-test', name: 'Delete Test Renamed', versionId: 'source-test', patchIds: [], pluginIds: [], port: 4400, profile: 'web' }),
    })
    assert.equal(editResponse.status, 200)
    assert.equal(store.findEnvironment('delete-test').name, 'Delete Test Renamed')
    const environment = store.findEnvironment('delete-test')
    const runtimeLog = join(store.environmentRoot(environment.id), 'logs', 'runtime.log')
    await mkdir(join(store.environmentRoot(environment.id), 'logs'), { recursive: true })
    await writeFile(runtimeLog, 'dsh web: http://127.0.0.1:4400/?token=test-launch-token\n', 'utf8')
    environment.process = { pid: process.pid, logOffset: 0 }
    const openResponse = await fetch(`${base}/api/environments/delete-test/open`, { redirect: 'manual' })
    assert.equal(openResponse.status, 302)
    assert.equal(openResponse.headers.get('location'), 'http://127.0.0.1:4400/?token=test-launch-token')
    environment.process = undefined
    const deletion = await fetch(`${base}/api/environments/delete-test?mode=archive`, { method: 'DELETE' })
    assert.equal(deletion.status, 200)
    assert.throws(() => store.findEnvironment('delete-test'), /找不到环境/)
  } finally {
    await application?.close()
    await rm(root, { recursive: true, force: true })
  }
})
