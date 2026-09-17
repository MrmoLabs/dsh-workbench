import { describe, expect, it } from 'vitest'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { shouldCreateFreshChild } from '../src/fork-policy.ts'

const sid = (value: string): SessionId => value as SessionId

describe('ThreadMap fork policy', () => {
  it('creates a fresh child for the first question from a blank root baseline', () => {
    expect(shouldCreateFreshChild(sid('root'), sid('root'), false)).toBe(true)
  })

  it('uses a native fork after the root has a completed turn', () => {
    expect(shouldCreateFreshChild(sid('root'), sid('root'), true)).toBe(false)
  })

  it('retries a blank non-root member in place', () => {
    expect(shouldCreateFreshChild(sid('child'), sid('root'), false)).toBe(false)
  })
})
