import type { ThreadMapForkRequest, ThreadMapSnapshot } from './types.ts'

/** Root baseline Sessions never receive the first question themselves. */
export function shouldCreateFreshChild(
  parentSessionId: ThreadMapForkRequest['parentSessionId'],
  rootSessionId: ThreadMapSnapshot['map']['rootSessionId'],
  hasCompletedTurn: boolean,
): boolean {
  return parentSessionId === rootSessionId && !hasCompletedTurn
}
