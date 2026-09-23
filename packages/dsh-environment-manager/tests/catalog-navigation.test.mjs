import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const publicRoot = new URL('../public/', import.meta.url)

test('catalog navigation exposes direct section shortcuts', async () => {
  const html = await readFile(new URL('index.html', publicRoot), 'utf8')
  for (const section of ['plugin-catalog-panel', 'version-catalog-panel', 'patch-catalog-panel', 'cache-catalog-panel']) {
    assert.match(html, new RegExp(`data-catalog-target="${section}"`))
    assert.match(html, new RegExp(`id="${section}"`))
  }
})

test('plugin registration stays in the catalog workflow', async () => {
  const script = await readFile(new URL('app.js', publicRoot), 'utf8')
  const start = script.indexOf('async function registerPlugin')
  const end = script.indexOf('\nfunction showRemoveDialog', start)
  const registerPlugin = script.slice(start, end)

  assert.doesNotMatch(registerPlugin, /switchTab\('activity'\)/)
  assert.match(registerPlugin, /focusCatalogSection\('plugin-catalog-panel'/)
})
