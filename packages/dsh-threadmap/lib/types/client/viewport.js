// Account for the badge, collapse button, and shadow around a node's box.
const nodeMargin = 18;
const edgeMargin = 2;
export function indexThreadMapCanvas(layout) {
    const nodesById = new Map(layout.nodes.map(node => [node.sessionId, node]));
    const order = new Map(layout.nodes.map((node, position) => [node.sessionId, position]));
    const byY = new Map();
    for (const node of layout.nodes) {
        let row = byY.get(node.y);
        if (row === undefined) {
            row = { y: node.y, height: node.height, nodes: [], edges: [], edgeBottom: node.y };
            byY.set(node.y, row);
        }
        row.nodes.push(node);
    }
    const rows = [...byY.values()].sort((left, right) => left.y - right.y);
    for (const row of rows)
        row.nodes.sort((left, right) => left.x - right.x);
    for (const to of layout.nodes) {
        const from = to.parentSessionId === undefined ? undefined : nodesById.get(to.parentSessionId);
        if (from === undefined)
            continue;
        const y1 = from.y + from.height;
        const y2 = to.y;
        const row = byY.get(from.y);
        row.edges.push({ from, to, x1: from.x + from.width / 2, y1, x2: to.x + to.width / 2, y2,
            bend: Math.max(24, (y2 - y1) * 0.5) });
        row.edgeBottom = Math.max(row.edgeBottom, y2);
    }
    return { nodesById, order, rows };
}
function lowerBound(length, before) {
    let left = 0;
    let right = length;
    while (left < right) {
        const mid = Math.floor((left + right) / 2);
        if (before(mid))
            left = mid + 1;
        else
            right = mid;
    }
    return left;
}
function edgeXAtY(edge, y) {
    if (y <= edge.y1)
        return edge.x1;
    if (y >= edge.y2)
        return edge.x2;
    // The edges are monotone in both axes. Find the parameter at the viewport's
    // top/bottom so a diagonal line is tested where it crosses this viewport.
    let min = 0;
    let max = 1;
    for (let i = 0; i < 18; i++) {
        const t = (min + max) / 2;
        const inverse = 1 - t;
        const value = edge.y1 + 3 * edge.bend * inverse * t * (inverse - t)
            + (edge.y2 - edge.y1) * t * t * (3 - 2 * t);
        if (value < y)
            min = t;
        else
            max = t;
    }
    const t = (min + max) / 2;
    return edge.x1 + (edge.x2 - edge.x1) * t * t * (3 - 2 * t);
}
function edgeIntersects(edge, viewport) {
    const left = viewport.left - edgeMargin;
    const right = viewport.right + edgeMargin;
    if (Math.max(edge.x1, edge.x2) < left || Math.min(edge.x1, edge.x2) > right)
        return false;
    const top = viewport.top - edgeMargin;
    const bottom = viewport.bottom + edgeMargin;
    if (edge.y2 < top || edge.y1 > bottom)
        return false;
    const xAtTop = edgeXAtY(edge, top);
    const xAtBottom = edgeXAtY(edge, bottom);
    return Math.max(xAtTop, xAtBottom) >= left && Math.min(xAtTop, xAtBottom) <= right;
}
export function threadMapViewportContent(index, viewport) {
    const nodes = [];
    const edges = [];
    if (viewport === undefined)
        return { nodes, edges };
    for (const row of index.rows) {
        if (row.y - nodeMargin > viewport.bottom)
            break;
        if (row.y + row.height + nodeMargin >= viewport.top) {
            const start = lowerBound(row.nodes.length, position => {
                const node = row.nodes[position];
                return node.x + node.width + nodeMargin < viewport.left;
            });
            for (let i = start; i < row.nodes.length; i++) {
                const node = row.nodes[i];
                if (node.x - nodeMargin > viewport.right)
                    break;
                nodes.push(node);
            }
        }
        if (row.edgeBottom + edgeMargin >= viewport.top) {
            for (const edge of row.edges)
                if (edgeIntersects(edge, viewport))
                    edges.push(edge);
        }
    }
    nodes.sort((left, right) => index.order.get(left.sessionId) - index.order.get(right.sessionId));
    return { nodes, edges };
}
//# sourceMappingURL=viewport.js.map