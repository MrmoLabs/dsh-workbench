/** Shared, browser-safe ThreadMap persistence and Remote vocabulary. */
import { z } from 'zod';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
declare const threadMapIdBrand: unique symbol;
/** Stable identity of one conversation map. */
export type ThreadMapId = string & {
    readonly [threadMapIdBrand]: true;
};
/** Brand a wire or storage string as a ThreadMap identity. */
export declare function ThreadMapId(value: string): ThreadMapId;
/** Durable metadata shared by every node in one map. */
export declare const threadMapRecordSchema: z.ZodObject<{
    id: z.ZodPipe<z.ZodString, z.ZodTransform<ThreadMapId, string>>;
    rootSessionId: z.ZodPipe<z.ZodString, z.ZodTransform<SessionId, string>>;
    createdAt: z.ZodString;
    deletedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** Durable relationship between one DSH Session and its parent map node. */
export declare const threadMapMemberSchema: z.ZodObject<{
    mapId: z.ZodPipe<z.ZodString, z.ZodTransform<ThreadMapId, string>>;
    sessionId: z.ZodPipe<z.ZodString, z.ZodTransform<SessionId, string>>;
    parentSessionId: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<SessionId, string>>>;
    turnEndSeq: z.ZodOptional<z.ZodNumber>;
    question: z.ZodString;
    deletedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** Public map metadata. */
export type ThreadMapRecord = z.infer<typeof threadMapRecordSchema>;
/** Public map membership record. */
export type ThreadMapMember = z.infer<typeof threadMapMemberSchema>;
/** One atomically persisted map aggregate. */
export declare const threadMapAggregateSchema: z.ZodObject<{
    map: z.ZodObject<{
        id: z.ZodPipe<z.ZodString, z.ZodTransform<ThreadMapId, string>>;
        rootSessionId: z.ZodPipe<z.ZodString, z.ZodTransform<SessionId, string>>;
        createdAt: z.ZodString;
        deletedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    members: z.ZodArray<z.ZodObject<{
        mapId: z.ZodPipe<z.ZodString, z.ZodTransform<ThreadMapId, string>>;
        sessionId: z.ZodPipe<z.ZodString, z.ZodTransform<SessionId, string>>;
        parentSessionId: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<SessionId, string>>>;
        turnEndSeq: z.ZodOptional<z.ZodNumber>;
        question: z.ZodString;
        deletedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    revision: z.ZodNumber;
}, z.core.$strip>;
/** Stored map aggregate inferred from the durable schema. */
export type ThreadMapAggregate = z.infer<typeof threadMapAggregateSchema>;
/** Browser-visible complete state for one map. */
export interface ThreadMapSnapshot {
    readonly map: ThreadMapRecord;
    readonly members: readonly ThreadMapMember[];
    readonly revision: number;
}
/** Enable ThreadMap for one root Session. */
export interface ThreadMapEnableRequest {
    readonly rootSessionId: SessionId;
}
/** Find the map containing a Session. */
export interface ThreadMapGetRequest {
    readonly sessionId: SessionId;
}
/** Create a child Session from one existing ThreadMap node. */
export interface ThreadMapForkRequest {
    readonly parentSessionId: SessionId;
    /** Exact user text shown by the graph node. */
    readonly question: string;
    /** Optional completed-turn anchor; omission means the latest completed turn. */
    readonly atSeq?: number;
}
/** Delete a visible branch only at the revision the user confirmed. */
export interface ThreadMapDeleteBranchRequest {
    readonly sessionId: SessionId;
    readonly revision: number;
}
/** Newly created child and the complete map state after it was attached. */
export interface ThreadMapForkValue {
    readonly childSessionId: SessionId;
    readonly snapshot: ThreadMapSnapshot;
}
/** Enabled map returned with whether the call created it. */
export interface ThreadMapEnableValue {
    readonly snapshot: ThreadMapSnapshot;
    readonly created: boolean;
}
/** Complete map list for recovery and diagnostics. */
export interface ThreadMapListValue {
    readonly maps: readonly ThreadMapSnapshot[];
}
/** Sidebar membership without graph questions, edges, or map metadata. */
export interface ThreadMapIndexValue {
    readonly entries: readonly {
        readonly sessionId: SessionId;
        readonly rootSessionId: SessionId;
    }[];
}
/** Structural Client Remote namespace before generated Typert augmentation loads. */
export interface ThreadMapRemote {
    enable(request: ThreadMapEnableRequest): Promise<ThreadMapEnableValue>;
    get(request: ThreadMapGetRequest, signal?: AbortSignal): Promise<ThreadMapSnapshot | undefined>;
    list(): Promise<ThreadMapListValue>;
    membershipIndex(): Promise<ThreadMapIndexValue>;
    fork(request: ThreadMapForkRequest): Promise<ThreadMapForkValue>;
    deleteBranch(request: ThreadMapDeleteBranchRequest): Promise<ThreadMapSnapshot>;
    restoreBranch(request: ThreadMapGetRequest): Promise<ThreadMapSnapshot>;
}
export {};
//# sourceMappingURL=types.d.ts.map