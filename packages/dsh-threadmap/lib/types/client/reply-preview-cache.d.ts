import type { ISessions } from '@deepseek-ai/dsh-api-session-controller/client';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
type SessionList = ISessions['list'];
interface CachedReply {
    readonly text: string | undefined;
    readonly revision: string;
    readonly expiresAt: number;
}
/** Retain recent excerpts for this client, with validity tied to the DSH session list. */
export declare class ReplyPreviewCache {
    private readonly sessions;
    private readonly read;
    private readonly entries;
    constructor(sessions: SessionList, read: (id: SessionId, signal: AbortSignal) => Promise<string | undefined>);
    readonly subscribe: (listener: () => void) => (() => void);
    revision(id: SessionId): string | undefined;
    get(id: SessionId): CachedReply | undefined;
    /** Discard entries as soon as a session starts, changes, or leaves the list. */
    prune(): void;
    load(id: SessionId, signal: AbortSignal): Promise<string | undefined>;
}
export {};
//# sourceMappingURL=reply-preview-cache.d.ts.map