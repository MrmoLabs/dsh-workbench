/** Shared, browser-safe ThreadMap persistence and Remote vocabulary. */

import { z } from 'zod'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

declare const threadMapIdBrand: unique symbol

/** Stable identity of one conversation map. */
export type ThreadMapId = string & { readonly [threadMapIdBrand]: true }

/** Brand a wire or storage string as a ThreadMap identity. */
export function ThreadMapId(value: string): ThreadMapId {
  return value as ThreadMapId
}

const sessionIdSchema = z.string().transform(value => value as SessionId)
const threadMapIdSchema = z.string().transform(ThreadMapId)

/** Durable metadata shared by every node in one map. */
export const threadMapRecordSchema = z.object({
  id: threadMapIdSchema,
  rootSessionId: sessionIdSchema,
  createdAt: z.string(),
  deletedAt: z.string().optional(),
})

/** Durable relationship between one DSH Session and its parent map node. */
export const threadMapMemberSchema = z.object({
  mapId: threadMapIdSchema,
  sessionId: sessionIdSchema,
  parentSessionId: sessionIdSchema.optional(),
  turnEndSeq: z.number().int().nonnegative().optional(),
  question: z.string().min(1),
  deletedAt: z.string().optional(),
})

/** Public map metadata. */
export type ThreadMapRecord = z.infer<typeof threadMapRecordSchema>

/** Public map membership record. */
export type ThreadMapMember = z.infer<typeof threadMapMemberSchema>

/** One atomically persisted map aggregate. */
export const threadMapAggregateSchema = z.object({
  map: threadMapRecordSchema,
  members: z.array(threadMapMemberSchema),
  revision: z.number().int().nonnegative(),
})

/** Stored map aggregate inferred from the durable schema. */
export type ThreadMapAggregate = z.infer<typeof threadMapAggregateSchema>

/** Browser-visible complete state for one map. */
export interface ThreadMapSnapshot {
  readonly map: ThreadMapRecord
  readonly members: readonly ThreadMapMember[]
  readonly revision: number
}

/** Enable ThreadMap for one root Session. */
export interface ThreadMapEnableRequest {
  readonly rootSessionId: SessionId
}

/** Find the map containing a Session. */
export interface ThreadMapGetRequest {
  readonly sessionId: SessionId
}

/** Create a child Session from one existing ThreadMap node. */
export interface ThreadMapForkRequest {
  readonly parentSessionId: SessionId
  /** Exact user text shown by the graph node. */
  readonly question: string
  /** Optional completed-turn anchor; omission means the latest completed turn. */
  readonly atSeq?: number
}

/** Delete a visible branch only at the revision the user confirmed. */
export interface ThreadMapDeleteBranchRequest {
  readonly sessionId: SessionId
  readonly revision: number
}

/** Newly created child and the complete map state after it was attached. */
export interface ThreadMapForkValue {
  readonly childSessionId: SessionId
  readonly snapshot: ThreadMapSnapshot
}

/** Enabled map returned with whether the call created it. */
export interface ThreadMapEnableValue {
  readonly snapshot: ThreadMapSnapshot
  readonly created: boolean
}

/** Complete map list for recovery and diagnostics. */
export interface ThreadMapListValue {
  readonly maps: readonly ThreadMapSnapshot[]
}

/** Sidebar membership without graph questions, edges, or map metadata. */
export interface ThreadMapIndexValue {
  readonly entries: readonly { readonly sessionId: SessionId; readonly rootSessionId: SessionId }[]
}

/** Structural Client Remote namespace before generated Typert augmentation loads. */
export interface ThreadMapRemote {
  enable(request: ThreadMapEnableRequest): Promise<ThreadMapEnableValue>
  get(request: ThreadMapGetRequest, signal?: AbortSignal): Promise<ThreadMapSnapshot | undefined>
  list(): Promise<ThreadMapListValue>
  membershipIndex(): Promise<ThreadMapIndexValue>
  fork(request: ThreadMapForkRequest): Promise<ThreadMapForkValue>
  deleteBranch(request: ThreadMapDeleteBranchRequest): Promise<ThreadMapSnapshot>
  restoreBranch(request: ThreadMapGetRequest): Promise<ThreadMapSnapshot>
}
