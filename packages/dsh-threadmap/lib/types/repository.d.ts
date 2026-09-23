/** Durable ThreadMap aggregate repository and its invariants. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { KvTable } from '@deepseek-ai/dsh-storage-domain';
import { type ThreadMapAggregate, type ThreadMapEnableValue, type ThreadMapId as ThreadMapIdType, type ThreadMapSnapshot } from './types.ts';
/** A stored Session appears in more than one map or more than once in one map. */
export declare class ThreadMapMembershipConflictError extends Error {
    readonly sessionId: SessionId;
    constructor(sessionId: SessionId);
}
/** Repository dependencies, injectable for deterministic tests. */
export interface ThreadMapRepositoryOptions {
    readonly now?: () => string;
    readonly createId?: () => ThreadMapIdType;
}
/** Atomic map-level persistence over the storage-domain table. */
export declare class ThreadMapRepository {
    private readonly maps;
    private readonly mapBySession;
    private operationTail;
    private readonly now;
    private readonly createId;
    constructor(maps: KvTable<ThreadMapIdType, ThreadMapAggregate>, options?: ThreadMapRepositoryOptions);
    /** Enable a root Session idempotently. */
    enable(rootSessionId: SessionId): Promise<ThreadMapEnableValue>;
    /** Read the map containing a root or member Session. */
    getForSession(sessionId: SessionId): ThreadMapSnapshot | undefined;
    /** Read all maps in stable identity order. */
    list(): readonly ThreadMapSnapshot[];
    /** Attach a newly forked Session below an existing node. */
    attach(parentSessionId: SessionId, childSessionId: SessionId, question: string, turnEndSeq?: number): Promise<ThreadMapSnapshot>;
    private rebuildMembershipIndex;
    private claim;
    private enqueue;
}
//# sourceMappingURL=repository.d.ts.map