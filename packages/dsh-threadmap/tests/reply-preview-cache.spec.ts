import type { ISessions } from '@deepseek-ai/dsh-api-session-controller/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReplyPreviewCache } from '../src/client/reply-preview-cache.ts'

const alpha = 'alpha' as SessionId

function createSessions() {
  const rows = {} as ReturnType<ISessions['list']['getSnapshot']>['byId']
  const listeners = new Set<() => void>()
  const list = {
    getSnapshot: () => ({ byId: rows }),
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  } as ISessions['list']
  return {
    list,
    update(id: SessionId, running: boolean, updatedAt = 1) {
      rows[id] = { id, running, updatedAt, blank: false, displayTitle: id }
      for (const listener of listeners) listener()
    },
  }
}

afterEach(() => vi.useRealTimers())

describe('reply preview cache', () => {
  it('reuses settled replies and invalidates them when a session starts running', async () => {
    const sessions = createSessions()
    const read = vi.fn<() => Promise<string | undefined>>()
      .mockResolvedValueOnce('First answer.').mockResolvedValueOnce('Next answer.')
    const cache = new ReplyPreviewCache(sessions.list, read)
    const signal = new AbortController().signal
    const stop = cache.subscribe(() => cache.prune())
    try {
      sessions.update(alpha, false)
      await expect(cache.load(alpha, signal)).resolves.toBe('First answer.')
      await expect(cache.load(alpha, signal)).resolves.toBe('First answer.')
      expect(read).toHaveBeenCalledTimes(1)
      // Background turns can finish without changing the last human prompt time.
      sessions.update(alpha, true)
      sessions.update(alpha, false)
      await expect(cache.load(alpha, signal)).resolves.toBe('Next answer.')
      expect(read).toHaveBeenCalledTimes(2)
    } finally {
      stop()
    }
  })

  it('does not retain aborted reads or responses that crossed a session state change', async () => {
    const sessions = createSessions()
    sessions.update(alpha, false)
    const controller = new AbortController()
    const cache = new ReplyPreviewCache(sessions.list, vi.fn<() => Promise<string>>()
      .mockImplementationOnce(async () => { controller.abort(); return 'Aborted.' })
      .mockImplementationOnce(async () => {
        sessions.update(alpha, true)
        sessions.update(alpha, false)
        return 'Old answer.'
      }))
    await expect(cache.load(alpha, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(cache.get(alpha)).toBeUndefined()
    await cache.load(alpha, new AbortController().signal)
    expect(cache.get(alpha)).toBeUndefined()
  })

  it('expires entries and evicts the least recently used one at capacity', async () => {
    vi.useFakeTimers()
    const sessions = createSessions()
    const cache = new ReplyPreviewCache(sessions.list, async id => `${id}.`)
    const signal = new AbortController().signal
    sessions.update(alpha, false)
    await cache.load(alpha, signal)
    for (let i = 0; i < 128; i++) {
      const id = `session-${i}` as SessionId
      sessions.update(id, false)
      if (i === 127) await cache.load(alpha, signal)
      await cache.load(id, signal)
    }
    expect(cache.get(alpha)?.text).toBe('alpha.')
    expect(cache.get('session-0' as SessionId)).toBeUndefined()
    vi.advanceTimersByTime(60_001)
    expect(cache.get(alpha)).toBeUndefined()
  })
})
