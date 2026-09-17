import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { assertInside, interpolate, writeJsonAtomic } from '../src/core/util.mjs'

test('interpolate expands only declared recipe variables', () => {
  assert.equal(interpolate('{profile}:{port}', { profile: 'web', port: 3081 }), 'web:3081')
  assert.throws(() => interpolate('{missing}', {}), /缺少变量/)
})

test('assertInside rejects paths outside an environment root', () => {
  const root = join(tmpdir(), 'manager-root')
  assert.equal(assertInside(root, join(root, 'child')), join(root, 'child'))
  assert.throws(() => assertInside(root, join(root, '..', 'outside')), /超出允许目录/)
})

test('writeJsonAtomic writes UTF-8 JSON without BOM', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manager-'))
  try {
    const file = join(root, 'state.json')
    await writeJsonAtomic(file, { name: '版本环境' })
    const bytes = await readFile(file)
    assert.notDeepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf])
    assert.equal(JSON.parse(bytes.toString('utf8')).name, '版本环境')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
