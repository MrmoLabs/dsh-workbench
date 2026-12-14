import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const [executablePath, userData, driver] = process.argv.slice(2)
const home = process.env.DSH_HOME
assert(home && executablePath && userData && driver)
await mkdir(home, { recursive: true })
const { _electron } = await import(pathToFileURL(driver))
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const app = await _electron.launch({ executablePath, args: [`--user-data-dir=${userData}`], cwd: home, env, timeout: 45000 })
try {
  assert.equal(resolve(await app.evaluate(({ app }) => app.getPath('userData'))), resolve(userData))
  await app.firstWindow({ timeout: 30000 })
  const profile = join(home, 'profiles/desktop/package.json')
  const deadline = Date.now() + 30000
  let manifest
  while (manifest === undefined && Date.now() < deadline) {
    manifest = await readFile(profile, 'utf8').then(JSON.parse).catch(error => {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
    })
    if (manifest === undefined) await setTimeout(250)
  }
  assert(manifest && !manifest.dependencies?.['dsh-threadmap'], 'Desktop did not initialize an unmodified profile')
} finally {
  await app.close()
}
