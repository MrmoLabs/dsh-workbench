/** Host entry: durable ThreadMap repository and Remote namespace. */

import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-api-session-controller'
import type {} from '@deepseek-ai/dsh-session-query'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { Domain, KvTable } from '@deepseek-ai/dsh-storage-domain'
import { visibleThreadMapAncestor } from './branches.ts'
import { threadMapDomainSpec } from './domain.ts'
import { shouldCreateFreshChild } from './fork-policy.ts'
import { readLatestReplyPreview } from './reply-preview.ts'
import { ThreadMapRepository } from './repository.ts'
import type {
  ThreadMapAggregate,
  ThreadMapDeleteBranchRequest,
  ThreadMapEnableRequest,
  ThreadMapEnableValue,
  ThreadMapGetRequest,
  ThreadMapForkRequest,
  ThreadMapForkValue,
  ThreadMapId,
  ThreadMapIndexValue,
  ThreadMapListValue,
  ThreadMapSnapshot,
} from './types.ts'

export * from './domain.ts'
export * from './fork-policy.ts'
export * from './repository.ts'
export * from './types.ts'

/** DSH release whose Client compatibility hooks this plugin requires. */
export const DSH_COMPAT_VERSION = '0.1.5-rc.1'

/** Cordis plugin identity. */
export const name = 'thread-map'

/** Host services needed for durable state and generated Remote registration. */
export const inject = ['sessionController', 'sessionQuery', 'storageDomain', 'typert']

/** ThreadMap plugin configuration. */
export interface Config {
  /** Refuse Client startup when the compatibility hooks are unavailable. */
  strictCompatibility?: boolean
}

/** Runtime validation for ThreadMap configuration. */
export const Config: z<Config> = z.object({
  strictCompatibility: z.boolean().default(true),
})

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** Host ThreadMap Remote owner. */
    threadMap: ThreadMapService
  }
}

/** Host Remote service backed by one versioned storage domain. */
export class ThreadMapService extends TypertRemoteService {
  static inject = ['sessionController', 'sessionQuery', 'storageDomain', 'typert']

  private domain?: Domain<typeof threadMapDomainSpec>
  private repository?: ThreadMapRepository

  constructor(ctx: Context) {
    super(ctx, 'threadMap', { namespace: 'threadMap' })
  }

  protected async [Service.init](): Promise<void> {
    this.domain = await this.ctx.storageDomain.open(threadMapDomainSpec)
    this.repository = new ThreadMapRepository(
      this.domain.table('maps') as KvTable<ThreadMapId, ThreadMapAggregate>,
    )
    this.ctx.effect(() => async () => { await this.domain?.close() }, 'thread-map: domain')
  }

  /** Enable ThreadMap for one root Session. */
  @Remote('enable')
  enable(request: ThreadMapEnableRequest): Promise<ThreadMapEnableValue> {
    return this.requireRepository().enable(request.rootSessionId)
  }

  /** Find the map containing one root or internal Session. */
  @Remote('get')
  async get(request: ThreadMapGetRequest, signal?: AbortSignal): Promise<ThreadMapSnapshot | undefined> {
    signal?.throwIfAborted()
    return this.requireRepository().getForSession(request.sessionId)
  }

  /** Load the visible graph over DSH's cancellable stream carrier. */
  @Remote({ mode: 'stream' })
  async *readGraph(request: ThreadMapGetRequest, signal: AbortSignal): AsyncIterable<{ snapshot?: ThreadMapSnapshot }> {
    signal.throwIfAborted()
    const snapshot = await this.get(request, signal)
    signal.throwIfAborted()
    yield snapshot === undefined ? {} : { snapshot }
  }

  /** Preview one graph member's own latest assistant reply on demand. */
  @Remote({ mode: 'stream' })
  async *readReplyPreview(request: ThreadMapGetRequest, signal: AbortSignal): AsyncIterable<{ excerpt?: string }> {
    signal.throwIfAborted()
    const snapshot = this.requireRepository().getForSession(request.sessionId)
    if (snapshot === undefined || visibleThreadMapAncestor(snapshot, request.sessionId) !== request.sessionId) {
      yield {}
      return
    }
    using source = await this.ctx.sessionQuery.observeSession(request.sessionId, { signal, projectionMode: 'none' })
    const excerpt = await readLatestReplyPreview(source, signal)
    signal.throwIfAborted()
    yield excerpt === undefined ? {} : { excerpt }
  }

  /** List every persisted ThreadMap. */
  @Remote('list')
  async list(): Promise<ThreadMapListValue> {
    return { maps: this.requireRepository().list() }
  }

  /** Return the session-to-root lookup needed for sidebar projection on startup. */
  @Remote('membershipIndex')
  async membershipIndex(): Promise<ThreadMapIndexValue> {
    return this.requireRepository().membershipIndex()
  }

  @Remote('deleteBranch')
  deleteBranch(request: ThreadMapDeleteBranchRequest): Promise<ThreadMapSnapshot> {
    return this.requireRepository().deleteBranch(request.sessionId, request.revision)
  }

  @Remote('restoreBranch')
  restoreBranch(request: ThreadMapGetRequest): Promise<ThreadMapSnapshot> {
    return this.requireRepository().restoreBranch(request.sessionId)
  }

  /** Fork one completed node and attach the resulting Session to its map. */
  @Remote('fork')
  fork(request: ThreadMapForkRequest): Promise<ThreadMapForkValue> {
    return this.requireRepository().fork(
      request.parentSessionId,
      request.question,
      request.atSeq,
      current => this.createBranchSession(request, current),
    )
  }

  private async createBranchSession({ atSeq, parentSessionId }: ThreadMapForkRequest, current: ThreadMapSnapshot) {
    // Inherited answers belong to the ancestor that originally answered them.
    // Native forks preserve event sequences in the inherited prefix.
    if (atSeq !== undefined) {
      const parents = new Map(current.members.map(member => [member.sessionId, member.parentSessionId]))
      while (true) {
        using candidate = await this.ctx.sessionQuery.observeSession(parentSessionId)
        if (candidate.events[atSeq]?.type !== 'turn/end') {
          throw new Error('ThreadMap requires a completed turn for the selected answer')
        }
        const ancestor = parents.get(parentSessionId)
        if (atSeq >= candidate.inheritedEventCount || ancestor === undefined) break
        parentSessionId = ancestor
      }
    }
    using source = await this.ctx.sessionQuery.observeSession(parentSessionId)
    const hasCompletedTurn = source.events.some(event => event.type === 'turn/end')
    if (shouldCreateFreshChild(parentSessionId, current.map.rootSessionId, hasCompletedTurn)) {
      const created = await this.ctx.sessionController.create({
        ...(source.header.cwd === undefined ? {} : { cwd: source.header.cwd }),
        ...(source.header.agentPreset === undefined ? {} : { agentPreset: source.header.agentPreset }),
      })
      return { parentSessionId, childSessionId: created.sessionId }
    }
    const forked = await this.ctx.sessionController.fork({
      sessionId: parentSessionId,
      ...(atSeq === undefined ? {} : { atSeq }),
    })
    return { parentSessionId, childSessionId: forked.sessionId }
  }

  private requireRepository(): ThreadMapRepository {
    if (this.repository === undefined) throw new Error('thread-map: repository is not ready')
    return this.repository
  }
}

/** Mount the Host Remote service. */
export function apply(ctx: Context): void {
  ctx.plugin(ThreadMapService)
}
