/** Root baseline Sessions never receive the first question themselves. */
export function shouldCreateFreshChild(parentSessionId, rootSessionId, hasCompletedTurn) {
    return parentSessionId === rootSessionId && !hasCompletedTurn;
}
//# sourceMappingURL=fork-policy.js.map