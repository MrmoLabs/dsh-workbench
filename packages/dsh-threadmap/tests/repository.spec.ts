import { describe, expect, it } from 'vitest'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { KvTable } from '@deepseek-ai/dsh-storage-domain'
import { visibleThreadMapAncestor } from '../src/branches.ts'
import { flattenThreadMap } from '../src/client/model.ts'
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

  it('hides a persisted subtree and restores it without restoring earlier deletions', async () => {
    const table = new MemoryTable()
    const root = sid('root')
    const a = sid('a')
    const a1 = sid('a1')
    const a2 = sid('a2')
    const b = sid('b')
    const repo = new ThreadMapRepository(table)
    await repo.enable(root)
    await repo.attach(root, a, 'Parent')
    await repo.attach(a, a1, 'Child')
    await repo.attach(a, a2, 'Previously deleted child')
    const bothBranches = await repo.attach(root, b, 'Sibling')
    const childDeleted = await repo.deleteBranch(a2, bothBranches.revision)
    const deleted = await repo.deleteBranch(a, childDeleted.revision)

    const reopened = new ThreadMapRepository(table)
    expect(reopened.getForSession(a1)).toEqual(deleted)
    expect(reopened.membershipIndex().entries.find(entry => entry.sessionId === a1)?.rootSessionId).toBe(root)
    expect(flattenThreadMap(deleted).map(node => node.sessionId)).toEqual([root, b])
    expect(visibleThreadMapAncestor(deleted, a1)).toBe(root)
    expect(visibleThreadMapAncestor(deleted, a2)).toBe(root)
    await expect(reopened.restoreBranch(a2)).rejects.toThrow('visible parent')

    const restored = await reopened.restoreBranch(a)
    expect(flattenThreadMap(restored).map(node => node.sessionId)).toEqual([root, a, a1, b])
    expect(visibleThreadMapAncestor(restored, a2)).toBe(a)
    const allRestored = await reopened.restoreBranch(a2)
    expect(flattenThreadMap(allRestored).map(node => node.sessionId)).toEqual([root, a, a1, a2, b])
    expect(await reopened.restoreBranch(a2)).toEqual(allRestored)
  })

  it('rejects root deletion and requires confirmation again if a fork changes the graph', async () => {
    const repo = repository()
    const root = sid('root')
    const parent = sid('parent')
    const child = sid('child')
    await repo.enable(root)
    const before = await repo.attach(root, parent, 'Parent')
    await expect(repo.deleteBranch(root, before.revision)).rejects.toThrow('non-root node')
    const fork = repo.fork(parent, 'Child', undefined, async () => ({ parentSessionId: parent, childSessionId: child }))
    await expect(repo.deleteBranch(parent, before.revision)).rejects.toThrow('changed')
    const { snapshot } = await fork
    expect(snapshot.members.find(member => member.sessionId === child)?.question).toBe('Child')

    const deleting = repo.deleteBranch(parent, snapshot.revision)
    let created = false
    const later = repo.fork(child, 'New child', undefined, async () => {
      created = true
      return { parentSessionId: child, childSessionId: sid('late') }
    })
    await expect(later).rejects.toThrow('deleted node')
    expect(created).toBe(false)
    const deleted = await deleting
    expect(await repo.deleteBranch(parent, snapshot.revision)).toEqual(deleted)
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
