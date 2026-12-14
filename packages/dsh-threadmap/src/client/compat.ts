import type { Context } from '@deepseek-ai/cordis'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

export interface SubmitTargetRequest {
  readonly sourceSessionId: SessionId
  readonly text: string
  readonly mode: string
  readonly quotes?: readonly { readonly summary?: { readonly forkSource?: ForkQuoteSource } }[]
  readonly afterAccepted?: (callback: () => void) => void
}

export interface ForkQuoteSource {
  readonly sessionId: SessionId
  readonly atSeq: number
}

export interface SubmitTargets {
  readonly supportsQuoteFork?: boolean
  register(id: string, resolve: (request: SubmitTargetRequest) => Promise<SessionId | undefined>): () => void
}

export interface SessionPresentation {
  register(id: string, project: (list: SessionListState) => SessionListState): () => void
  invalidate?(): void
}

export const REQUIRED_COMPAT_SERVICES = [
  'conversationSubmitTargets',
  'uiWorkspace',
  'workspaceSessionPresentation',
] as const

export function missingCompatibilityServices(ctx: Context): readonly string[] {
  return REQUIRED_COMPAT_SERVICES.filter(service => ctx.get(service) === undefined)
}
