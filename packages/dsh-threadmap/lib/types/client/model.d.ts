import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client';
import type { ThreadMapId, ThreadMapIndexValue, ThreadMapSnapshot } from '../types.ts';
/** Resolve the visible main Session across the alpha.1 and alpha.2 list contracts. */
export declare function selectedSessionId(list: SessionListState): SessionId | undefined;
export interface ThreadMapNode {
    readonly sessionId: SessionId;
    readonly parentSessionId?: SessionId;
    readonly question?: string;
    readonly depth: number;
}
export interface ThreadMapCanvasNode extends ThreadMapNode {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}
export interface ThreadMapCanvasLayout {
    readonly nodes: readonly ThreadMapCanvasNode[];
    readonly width: number;
    readonly height: number;
}
export type ThreadMapNavigationDirection = 'previous' | 'next' | 'parent' | 'child';
export type ThreadMapViewMode = 'focus' | 'tree' | 'compact';
export interface ThreadMapCanvasState {
    readonly viewMode: ThreadMapViewMode;
    readonly collapsed: ReadonlySet<SessionId>;
    readonly scrollLeft: number;
    readonly scrollTop: number;
    readonly zoom: number;
    readonly viewportInitialized: boolean;
}
export declare function getThreadMapNavigationTarget(nodes: readonly ThreadMapNode[], sessionId: SessionId, direction: ThreadMapNavigationDirection): SessionId | undefined;
export declare function filterCollapsedThreadMapNodes(nodes: readonly ThreadMapNode[], collapsed: ReadonlySet<SessionId>): readonly ThreadMapNode[];
export declare function getThreadMapPath(snapshot: ThreadMapSnapshot, sessionId: SessionId): readonly SessionId[];
export declare function flattenThreadMap(snapshot: ThreadMapSnapshot): readonly ThreadMapNode[];
/** Lay a pre-order ThreadMap out as a top-to-bottom bubble tree. */
export declare function layoutThreadMapCanvas(nodes: readonly ThreadMapNode[], compact?: boolean): ThreadMapCanvasLayout;
export declare class ThreadMapClientModel {
    private readonly rootsBySession;
    private readonly populatedRoots;
    private readonly snapshotsByRoot;
    private readonly canvasByMap;
    private readonly listeners;
    replace(snapshots: readonly ThreadMapSnapshot[]): void;
    /** Merge the startup index without disturbing a graph opened while it was loading. */
    mergeMembershipIndex({ entries }: ThreadMapIndexValue): void;
    update(snapshot: ThreadMapSnapshot): void;
    rootFor(sessionId: SessionId): SessionId | undefined;
    get(sessionId: SessionId): ThreadMapSnapshot | undefined;
    getCanvasState(mapId: ThreadMapId, defaultViewMode: ThreadMapViewMode): ThreadMapCanvasState;
    setCanvasState(mapId: ThreadMapId, state: ThreadMapCanvasState): void;
    project(list: SessionListState, keepBlankRoots?: boolean): SessionListState;
    subscribe(listener: () => void): () => void;
    private index;
    private indexMembership;
    private emit;
}
//# sourceMappingURL=model.d.ts.map