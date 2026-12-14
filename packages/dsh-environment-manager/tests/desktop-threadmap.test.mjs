import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { installDesktopThreadMap } from '../src/services/desktop-threadmap.mjs'

test('the Desktop release installer rejects an unsupported version or corrupted ZIP before invoking the installer', async () => {
  const root = await mkdtemp(join(tmpdir(), 'workbench-threadmap-test-'))
  const name = 'DeepSeek Harness.exe'
  const desktopExe = join(root, name)
  try {
    await writeFile(desktopExe, 'fixture')
    let version = '0.3.0-rc.1'
    let versionChecks = 0
    let downloads = 0
    const options = {
      platform: 'win32',
      command: async (file, args) => {
        assert.equal(file, 'powershell.exe')
        assert(args.includes('-Command'), 'only the Desktop version command may run')
        versionChecks++
        return version
      },
      request: async url => {
        assert.match(url, /threadmap-v0\.1\.0-alpha\.1\/.*desktop-0\.3\.0-rc\.2-windows\.zip$/)
        downloads++
        return new Response(Buffer.alloc(515030))
      },
    }
    await assert.rejects(installDesktopThreadMap({ desktopExe }, root, options), /0\.3\.0-rc\.1 暂无/)
    assert.equal(downloads, 0)
    version = '0.3.0-rc.2'
    await assert.rejects(installDesktopThreadMap({ desktopExe }, root, options), /SHA-256 校验失败/)
    assert.equal(versionChecks, 2)
    assert.equal(downloads, 1)
    assert.deepEqual(await readdir(root), [name])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
