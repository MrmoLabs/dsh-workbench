import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { ThreadMapCanvasLayout, ThreadMapCanvasNode } from './model.ts';
export interface CanvasViewport {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}
interface CanvasEdge {
    readonly from: ThreadMapCanvasNode;
    readonly to: ThreadMapCanvasNode;
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
    readonly bend: number;
}
interface CanvasRow {
    readonly y: number;
    readonly height: number;
    readonly nodes: ThreadMapCanvasNode[];
    readonly edges: CanvasEdge[];
    edgeBottom: number;
}
export declare function indexThreadMapCanvas(layout: ThreadMapCanvasLayout): {
    nodesById: Map<SessionId, ThreadMapCanvasNode>;
    order: Map<SessionId, number>;
    rows: CanvasRow[];
};
export declare function threadMapViewportContent(index: ReturnType<typeof indexThreadMapCanvas>, viewport: CanvasViewport | undefined): {
    nodes: ThreadMapCanvasNode[];
    edges: CanvasEdge[];
};
export {};
//# sourceMappingURL=viewport.d.ts.map