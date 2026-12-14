import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { ThreadMapSnapshot } from './types.ts';
/** Resolve a node to itself when visible, or to the closest visible ancestor. */
export declare function visibleThreadMapAncestor(snapshot: ThreadMapSnapshot, sessionId: SessionId): SessionId;
//# sourceMappingURL=branches.d.ts.map