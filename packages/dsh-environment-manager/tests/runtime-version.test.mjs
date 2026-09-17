import assert from 'node:assert/strict'
import test from 'node:test'
import { assertSupportedNodeVersion, supportsNodeVersion } from '../src/core/runtime-version.mjs'

test('Node version gate matches the DSH runtime requirement', () => {
  assert.equal(supportsNodeVersion('20.19.0'), false)
  assert.equal(supportsNodeVersion('22.18.0'), false)
  assert.equal(supportsNodeVersion('22.19.0'), true)
  assert.equal(supportsNodeVersion('23.9.0'), false)
  assert.equal(supportsNodeVersion('24.0.0'), true)
  assert.throws(() => assertSupportedNodeVersion('22.18.0'), /不受支持/)
})
