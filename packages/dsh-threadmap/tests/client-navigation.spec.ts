import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { REQUIRED_COMPAT_SERVICES } from '../src/client/compat.ts'

const clientSource = fileURLToPath(new URL('../src/client/index.ts', import.meta.url))

describe('ThreadMap client navigation compatibility', () => {
  it('routes Session selection through the public Workspace UI service', async () => {
    const source = await readFile(clientSource, 'utf8')

    expect(REQUIRED_COMPAT_SERVICES).toContain('uiWorkspace')
    expect(source).not.toContain('sessions.open(')
    expect(source.match(/ctx\.uiWorkspace\.openSession\(/g)).toHaveLength(2)
  })
})
