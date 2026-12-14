/** Durable ThreadMap aggregate repository and its invariants. */

import { randomUUID } from '@deepseek-ai/dsh-util-crypto'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { KvTable } from '@deepseek-ai/dsh-storage-domain'
import { visibleThreadMapAncestor } from './branches.ts'
import {
  ThreadMapId,
  type ThreadMapAggregate,
  type ThreadMapEnableValue,
  type ThreadMapForkValue,
  type ThreadMapId as ThreadMapIdType,
  type ThreadMapIndexValue,
  type ThreadMapSnapshot,
} from './types.ts'

/** A stored Session appears in more than one map or more than once in one map. */
export class ThreadMapMembershipConflictError extends Error {
  constructor(readonly sessionId: SessionId) {
    super(`ThreadMap Session "${sessionId}" has more than one membership`)
    this.name = 'ThreadMapMembershipConflictError'
  }
}

/** Repository dependencies, injectable for deterministic tests. */
export interface ThreadMapRepositoryOptions {
  readonly now?: () => string
  readonly createId?: () => ThreadMapIdType
}

/** Atomic map-level persistence over the storage-domain table. */
export class ThreadMapRepository {
  private readonly mapBySession = new Map<SessionId, ThreadMapIdType>()
  private readonly rootByMap = new Map<ThreadMapIdType, SessionId>()
  private operationTail: Promise<void> = Promise.resolve()
  private readonly now: () => string
  private readonly createId: () => ThreadMapIdType

  constructor(
    private readonly maps: KvTable<ThreadMapIdType, ThreadMapAggregate>,
    options: ThreadMapRepositoryOptions = {},
  ) {
    this.now = options.now ?? (() => new Date().toISOString())
    this.createId = options.createId ?? (() => ThreadMapId(randomUUID()))
    this.rebuildMembershipIndex()
  }

  /** Enable a root Session idempotently. */
  enable(rootSessionId: SessionId): Promise<ThreadMapEnableValue> {
    return this.enqueue(async () => {
      const existing = this.getForSession(rootSessionId)
      if (existing !== undefined) return { snapshot: existing, created: false }

      const id = this.createId()
      const createdAt = this.now()
      const aggregate: ThreadMapAggregate = {
        map: { id, rootSessionId, createdAt },
        members: [],
        revision: 0,
      }
      await this.maps.put(id, aggregate)
      this.rootByMap.set(id, rootSessionId)
      this.mapBySession.set(rootSessionId, id)
      return { snapshot: aggregate, created: true }
    })
  }

  /** Read the map containing a root or member Session. */
  getForSession(sessionId: SessionId): ThreadMapSnapshot | undefined {
    const mapId = this.mapBySession.get(sessionId)
    if (mapId === undefined) return undefined
    return this.maps.get(mapId)
  }

  hasSession(sessionId: SessionId): boolean {
    return this.mapBySession.has(sessionId)
  }

  /** Read all maps in stable identity order. */
  list(): readonly ThreadMapSnapshot[] {
    return [...this.maps.entries()]
      .sort(([left], [right]) => String(left).localeCompare(String(right)))
      .map(([, aggregate]) => aggregate)
  }

  /** The roots and sessions are already indexed when the repository opens. */
  membershipIndex(): ThreadMapIndexValue {
    return { entries: Array.from(this.mapBySession, ([sessionId, mapId]) => ({
      sessionId, rootSessionId: this.rootByMap.get(mapId)!,
    })) }
  }

  /** Attach a newly forked Session below an existing node. */
  attach(
    parentSessionId: SessionId,
    childSessionId: SessionId,
    question: string,
    turnEndSeq?: number,
  ): Promise<ThreadMapSnapshot> {
    return this.fork(parentSessionId, question, turnEndSeq, async () => ({ parentSessionId, childSessionId }))
      .then(({ snapshot }) => snapshot)
  }

  /** Keep native Session creation and branch deletion in the same mutation queue. */
  fork(
    sourceSessionId: SessionId,
    question: string,
    turnEndSeq: number | undefined,
    createChild: (current: ThreadMapSnapshot) => Promise<{ parentSessionId: SessionId; childSessionId: SessionId }>,
  ): Promise<ThreadMapForkValue> {
    return this.enqueue(async () => {
      const current = this.getForSession(sourceSessionId)
      if (current === undefined) {
        throw new Error(`ThreadMap parent Session "${sourceSessionId}" is not enabled`)
      }
      if (visibleThreadMapAncestor(current, sourceSessionId) !== sourceSessionId) {
        throw new Error('ThreadMap cannot create a branch from a deleted node')
      }
      const { parentSessionId, childSessionId } = await createChild(current)
      if (this.mapBySession.has(childSessionId)) {
        throw new ThreadMapMembershipConflictError(childSessionId)
      }
      const mapId = current.map.id
      const member = {
        mapId,
        sessionId: childSessionId,
        parentSessionId,
        question,
        ...(turnEndSeq === undefined ? {} : { turnEndSeq }),
      }
      const next: ThreadMapAggregate = {
        ...current,
        members: [...current.members, member],
        revision: current.revision + 1,
      }
      await this.maps.put(mapId, next)
      this.mapBySession.set(childSessionId, mapId)
      return { childSessionId, snapshot: next }
    })
  }

  /** Mark the branch root so that independently deleted descendants stay in the trash. */
  deleteBranch(sessionId: SessionId, revision: number): Promise<ThreadMapSnapshot> {
    return this.setBranchDeleted(sessionId, revision)
  }

  restoreBranch(sessionId: SessionId): Promise<ThreadMapSnapshot> {
    return this.setBranchDeleted(sessionId)
  }

  private setBranchDeleted(sessionId: SessionId, deleteAtRevision?: number): Promise<ThreadMapSnapshot> {
    return this.enqueue(async () => {
      const current = this.getForSession(sessionId)
      const member = current?.members.find(entry => entry.sessionId === sessionId)
      if (current === undefined || member === undefined) {
        throw new Error('ThreadMap branch actions require a non-root node')
      }
      const deleting = deleteAtRevision !== undefined
      if (deleting === (member.deletedAt !== undefined)) return current
      if (deleting && current.revision !== deleteAtRevision) {
        throw new Error('The ThreadMap changed before the branch was deleted')
      }
      const parent = member.parentSessionId ?? current.map.rootSessionId
      if (visibleThreadMapAncestor(current, parent) !== parent) {
        throw new Error('ThreadMap branch actions require a visible parent')
      }
      const deletedAt = deleting ? this.now() : undefined
      const next: ThreadMapAggregate = {
        ...current,
        members: current.members.map(entry => entry === member ? { ...entry, deletedAt } : entry),
        revision: current.revision + 1,
      }
      await this.maps.put(current.map.id, next)
      return next
    })
  }

  private rebuildMembershipIndex(): void {
    for (const [, aggregate] of this.maps.entries()) {
      this.rootByMap.set(aggregate.map.id, aggregate.map.rootSessionId)
      this.claim(aggregate.map.rootSessionId, aggregate.map.id)
      for (const member of aggregate.members) {
        if (member.mapId !== aggregate.map.id) {
          throw new Error(`ThreadMap member "${member.sessionId}" names the wrong map`)
        }
        this.claim(member.sessionId, aggregate.map.id)
      }
    }
  }

  private claim(sessionId: SessionId, mapId: ThreadMapIdType): void {
    if (this.mapBySession.has(sessionId)) throw new ThreadMapMembershipConflictError(sessionId)
    this.mapBySession.set(sessionId, mapId)
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationTail.then(operation)
    this.operationTail = result.then(() => {}, () => {})
    return result
  }
}
