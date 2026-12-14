/** Resolve a node to itself when visible, or to the closest visible ancestor. */
export function visibleThreadMapAncestor(snapshot, sessionId) {
    const root = snapshot.map.rootSessionId;
    if (sessionId === root)
        return root;
    const members = new Map(snapshot.members.map(member => [member.sessionId, member]));
    const seen = new Set();
    let cursor = sessionId;
    let visible = sessionId;
    while (cursor !== root && !seen.has(cursor)) {
        seen.add(cursor);
        const member = members.get(cursor);
        if (member === undefined)
            return root;
        cursor = member.parentSessionId ?? root;
        if (member.deletedAt !== undefined)
            visible = cursor;
    }
    return cursor === root ? visible : root;
}
//# sourceMappingURL=branches.js.map