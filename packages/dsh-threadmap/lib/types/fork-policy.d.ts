import type { ThreadMapForkRequest, ThreadMapSnapshot } from './types.ts';
/** Root baseline Sessions never receive the first question themselves. */
export declare function shouldCreateFreshChild(parentSessionId: ThreadMapForkRequest['parentSessionId'], rootSessionId: ThreadMapSnapshot['map']['rootSessionId'], hasCompletedTurn: boolean): boolean;
//# sourceMappingURL=fork-policy.d.ts.map