import type { Context } from '@deepseek-ai/cordis';
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol';
import type { ThreadMapEnableValue, ThreadMapEnableRequest, ThreadMapForkRequest, ThreadMapForkValue, ThreadMapGetRequest, ThreadMapListValue, ThreadMapSnapshot } from '../types.ts';
interface ThreadMapRemoteNamespace {
    enable(request: ThreadMapEnableRequest): Promise<RemoteResult<ThreadMapEnableValue>>;
    get(request: ThreadMapGetRequest): Promise<RemoteResult<ThreadMapSnapshot | undefined>>;
    list(): Promise<RemoteResult<ThreadMapListValue>>;
    fork(request: ThreadMapForkRequest): Promise<RemoteResult<ThreadMapForkValue>>;
}
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface TypertRemoteNamespaceMap {
        threadMap: ThreadMapRemoteNamespace;
    }
}
export declare const inject: string[];
export declare function apply(ctx: Context): Promise<() => Promise<void>>;
export {};
//# sourceMappingURL=index.d.ts.map