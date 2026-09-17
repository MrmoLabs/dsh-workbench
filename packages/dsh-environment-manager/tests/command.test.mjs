import assert from 'node:assert/strict'
import test from 'node:test'
import { detachedSpawnOptions, resolveSpawnCommand } from '../src/core/command.mjs'

test('Windows command wrappers use cmd.exe with quoted arguments', () => {
  const resolved = resolveSpawnCommand({
    file: 'corepack.cmd',
    args: ['pnpm', 'install', '--store-dir', 'D:\\DSH Environments\\store', 'name%value'],
  }, 'win32', 'C:\\Windows\\System32\\cmd.exe')

  assert.equal(resolved.file, 'C:\\Windows\\System32\\cmd.exe')
  assert.deepEqual(resolved.args, [
    '/d', '/s', '/v:off', '/c',
    '""corepack.cmd" "pnpm" "install" "--store-dir" "D:\\DSH Environments\\store" "name%%value""',
  ])
  assert.equal(resolved.windowsVerbatimArguments, true)
})

test('native executables bypass the Windows command wrapper', () => {
  const command = { file: 'node.exe', args: ['script.mjs'] }
  assert.equal(resolveSpawnCommand(command, 'win32'), command)
  assert.equal(resolveSpawnCommand({ file: 'tool.cmd', args: [] }, 'linux').file, 'tool.cmd')
})

test('Windows command wrappers reject line-breaking arguments', () => {
  assert.throws(
    () => resolveSpawnCommand({ file: 'tool.cmd', args: ['safe\r\nunsafe'] }, 'win32'),
    /换行或 NUL/,
  )
})

test('background launch does not create a detached Windows console', () => {
  assert.deepEqual(detachedSpawnOptions('win32'), { detached: false, windowsHide: true })
  assert.deepEqual(detachedSpawnOptions('linux'), { detached: true, windowsHide: true })
})
