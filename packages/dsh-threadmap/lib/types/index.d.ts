/** Host entry: durable ThreadMap repository and Remote namespace. */
import { Context, Service } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import type { ThreadMapDeleteBranchRequest, ThreadMapEnableRequest, ThreadMapEnableValue, ThreadMapGetRequest, ThreadMapForkRequest, ThreadMapForkValue, ThreadMapIndexValue, ThreadMapListValue, ThreadMapSnapshot } from './types.ts';
export * from './domain.ts';
export * from './fork-policy.ts';
export * from './repository.ts';
export * from './types.ts';
/** DSH release whose Client compatibility hooks this plugin requires. */
export declare const DSH_COMPAT_VERSION = "0.1.5-rc.1";
/** Cordis plugin identity. */
export declare const name = "thread-map";
/** Host services needed for durable state and generated Remote registration. */
export declare const inject: string[];
/** ThreadMap plugin configuration. */
export interface Config {
    /** Refuse Client startup when the compatibility hooks are unavailable. */
    strictCompatibility?: boolean;
}
/** Runtime validation for ThreadMap configuration. */
export declare const Config: z<Config>;
declare module '@deepseek-ai/cordis' {
    interface Context {
        /** Host ThreadMap Remote owner. */
        threadMap: ThreadMapService;
    }
}
/** Host Remote service backed by one versioned storage domain. */
export declare class ThreadMapService extends TypertRemoteService {
    static inject: string[];
    private domain?;
    private repository?;
    constructor(ctx: Context);
    protected [Service.init](): Promise<void>;
    /** Enable ThreadMap for one root Session. */
    enable(request: ThreadMapEnableRequest): Promise<ThreadMapEnableValue>;
    /** Find the map containing one root or internal Session. */
    get(request: ThreadMapGetRequest, signal?: AbortSignal): Promise<ThreadMapSnapshot | undefined>;
    /** Load the visible graph over DSH's cancellable stream carrier. */
    readGraph(request: ThreadMapGetRequest, signal: AbortSignal): AsyncIterable<{
        snapshot?: ThreadMapSnapshot;
    }>;
    /** Preview one graph member's own latest assistant reply on demand. */
    readReplyPreview(request: ThreadMapGetRequest, signal: AbortSignal): AsyncIterable<{
        excerpt?: string;
    }>;
    /** List every persisted ThreadMap. */
    list(): Promise<ThreadMapListValue>;
    /** Return the session-to-root lookup needed for sidebar projection on startup. */
    membershipIndex(): Promise<ThreadMapIndexValue>;
    deleteBranch(request: ThreadMapDeleteBranchRequest): Promise<ThreadMapSnapshot>;
    restoreBranch(request: ThreadMapGetRequest): Promise<ThreadMapSnapshot>;
    /** Fork one completed node and attach the resulting Session to its map. */
    fork(request: ThreadMapForkRequest): Promise<ThreadMapForkValue>;
    private createBranchSession;
    private requireRepository;
}
/** Mount the Host Remote service. */
export declare function apply(ctx: Context): void;
//# sourceMappingURL=index.d.ts.map