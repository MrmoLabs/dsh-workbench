import { describe, expect, it } from 'vitest'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { KvTable } from '@deepseek-ai/dsh-storage-domain'
import {
  ThreadMapMembershipConflictError,
  ThreadMapRepository,
} from '../src/repository.ts'
import {
  ThreadMapId,
  type ThreadMapAggregate,
  type ThreadMapId as ThreadMapIdType,
} from '../src/types.ts'

const sid = (value: string): SessionId => value as SessionId

class MemoryTable implements KvTable<ThreadMapIdType, ThreadMapAggregate> {
  private readonly records = new Map<ThreadMapIdType, ThreadMapAggregate>()

  get(key: ThreadMapIdType): ThreadMapAggregate | undefined { return this.records.get(key) }
  entries(): IterableIterator<[ThreadMapIdType, ThreadMapAggregate]> { return new Map(this.records).entries() }
  keys(): IterableIterator<ThreadMapIdType> { return new Map(this.records).keys() }
  get size(): number { return this.records.size }
  async put(key: ThreadMapIdType, value: ThreadMapAggregate): Promise<void> { this.records.set(key, value) }
  async delete(key: ThreadMapIdType): Promise<boolean> { return this.records.delete(key) }
  async update(
    key: ThreadMapIdType,
    transform: (current: ThreadMapAggregate) => ThreadMapAggregate,
  ): Promise<ThreadMapAggregate> {
    const current = this.records.get(key)
    if (current === undefined) throw new Error('missing-key')
    const next = transform(current)
    this.records.set(key, next)
    return next
  }
}

function repository(): ThreadMapRepository {
  return new ThreadMapRepository(new MemoryTable(), {
    now: () => '2026-09-11T00:00:00.000Z',
    createId: () => ThreadMapId('map-1'),
  })
}

describe('ThreadMapRepository', () => {
  it('enables one root idempotently', async () => {
    const repo = repository()
    const first = await repo.enable(sid('root'))
    const second = await repo.enable(sid('root'))

    expect(first.created).toBe(true)
    expect(second.created).toBe(false)
    expect(second.snapshot).toEqual(first.snapshot)
    expect(repo.list()).toHaveLength(1)
  })

  it('attaches an immutable child relationship and advances revision', async () => {
    const repo = repository()
    await repo.enable(sid('root'))
    const snapshot = await repo.attach(sid('root'), sid('child'), 'How does this work?', 12)

    expect(snapshot.revision).toBe(1)
    expect(snapshot.members).toEqual([{
      mapId: ThreadMapId('map-1'),
      sessionId: sid('child'),
      parentSessionId: sid('root'),
      question: 'How does this work?',
      turnEndSeq: 12,
    }])
    expect(repo.getForSession(sid('child'))).toBe(snapshot)
  })

  it('rebuilds the lightweight sidebar index from stored graphs', async () => {
    const table = new MemoryTable()
    const repo = new ThreadMapRepository(table)
    await repo.enable(sid('root'))
    await repo.attach(sid('root'), sid('child'), 'A question shown only in the graph', 12)

    expect(new ThreadMapRepository(table).membershipIndex()).toEqual({ entries: [
      { sessionId: sid('root'), rootSessionId: sid('root') },
      { sessionId: sid('child'), rootSessionId: sid('root') },
    ] })
  })

  it('refuses a child already claimed by any map', async () => {
    const repo = repository()
    await repo.enable(sid('root'))
    await repo.attach(sid('root'), sid('child'), 'Question')

    await expect(repo.attach(sid('root'), sid('child'), 'Question again'))
      .rejects.toBeInstanceOf(ThreadMapMembershipConflictError)
  })

  it('refuses to attach below a Session outside a map', async () => {
    const repo = repository()
    await expect(repo.attach(sid('missing'), sid('child'), 'Question'))
      .rejects.toThrow('is not enabled')
  })
})
