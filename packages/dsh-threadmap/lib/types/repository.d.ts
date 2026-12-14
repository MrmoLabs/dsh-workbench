/** Durable ThreadMap aggregate repository and its invariants. */
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { KvTable } from '@deepseek-ai/dsh-storage-domain';
import { type ThreadMapAggregate, type ThreadMapEnableValue, type ThreadMapForkValue, type ThreadMapId as ThreadMapIdType, type ThreadMapIndexValue, type ThreadMapSnapshot } from './types.ts';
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
    private readonly rootByMap;
    private operationTail;
    private readonly now;
    private readonly createId;
    constructor(maps: KvTable<ThreadMapIdType, ThreadMapAggregate>, options?: ThreadMapRepositoryOptions);
    /** Enable a root Session idempotently. */
    enable(rootSessionId: SessionId): Promise<ThreadMapEnableValue>;
    /** Read the map containing a root or member Session. */
    getForSession(sessionId: SessionId): ThreadMapSnapshot | undefined;
    hasSession(sessionId: SessionId): boolean;
    /** Read all maps in stable identity order. */
    list(): readonly ThreadMapSnapshot[];
    /** The roots and sessions are already indexed when the repository opens. */
    membershipIndex(): ThreadMapIndexValue;
    /** Attach a newly forked Session below an existing node. */
    attach(parentSessionId: SessionId, childSessionId: SessionId, question: string, turnEndSeq?: number): Promise<ThreadMapSnapshot>;
    /** Keep native Session creation and branch deletion in the same mutation queue. */
    fork(sourceSessionId: SessionId, question: string, turnEndSeq: number | undefined, createChild: (current: ThreadMapSnapshot) => Promise<{
        parentSessionId: SessionId;
        childSessionId: SessionId;
    }>): Promise<ThreadMapForkValue>;
    /** Mark the branch root so that independently deleted descendants stay in the trash. */
    deleteBranch(sessionId: SessionId, revision: number): Promise<ThreadMapSnapshot>;
    restoreBranch(sessionId: SessionId): Promise<ThreadMapSnapshot>;
    private setBranchDeleted;
    private rebuildMembershipIndex;
    private claim;
    private enqueue;
}
//# sourceMappingURL=repository.d.ts.map