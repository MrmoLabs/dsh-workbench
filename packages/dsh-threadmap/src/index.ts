/** Host entry: durable ThreadMap repository and Remote namespace. */

import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-api-session-controller'
import type {} from '@deepseek-ai/dsh-session-query'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { Domain, KvTable } from '@deepseek-ai/dsh-storage-domain'
import { threadMapDomainSpec } from './domain.ts'
import { shouldCreateFreshChild } from './fork-policy.ts'
import { ThreadMapRepository } from './repository.ts'
import type {
  ThreadMapAggregate,
  ThreadMapEnableRequest,
  ThreadMapEnableValue,
  ThreadMapGetRequest,
  ThreadMapForkRequest,
  ThreadMapForkValue,
  ThreadMapId,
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
  async get(request: ThreadMapGetRequest): Promise<ThreadMapSnapshot | undefined> {
    return this.requireRepository().getForSession(request.sessionId)
  }

  /** List every persisted ThreadMap. */
  @Remote('list')
  async list(): Promise<ThreadMapListValue> {
    return { maps: this.requireRepository().list() }
  }

  /** Fork one completed node and attach the resulting Session to its map. */
  @Remote('fork')
  async fork(request: ThreadMapForkRequest): Promise<ThreadMapForkValue> {
    const repository = this.requireRepository()
    const current = repository.getForSession(request.parentSessionId)
    if (current === undefined) {
      throw new Error(`ThreadMap parent Session "${request.parentSessionId}" is not enabled`)
    }
    let childSessionId
    using source = await this.ctx.sessionQuery.observeSession(request.parentSessionId)
    const hasCompletedTurn = source.events.some(event => event.type === 'turn/end')
    if (shouldCreateFreshChild(request.parentSessionId, current.map.rootSessionId, hasCompletedTurn)) {
      const created = await this.ctx.sessionController.create({
        ...(source.header.cwd === undefined ? {} : { cwd: source.header.cwd }),
        ...(source.header.agentPreset === undefined ? {} : { agentPreset: source.header.agentPreset }),
      })
      childSessionId = created.sessionId
    } else {
      const forked = await this.ctx.sessionController.fork({
        sessionId: request.parentSessionId,
        ...(request.atSeq === undefined ? {} : { atSeq: request.atSeq }),
      })
      childSessionId = forked.sessionId
    }
    const snapshot = await repository.attach(
      request.parentSessionId,
      childSessionId,
      request.question,
      request.atSeq,
    )
    return { childSessionId, snapshot }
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
