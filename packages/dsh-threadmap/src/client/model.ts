import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ThreadMapId, ThreadMapIndexValue, ThreadMapSnapshot } from '../types.ts'

interface SessionSummaryCompat {
  readonly id: SessionId
  readonly blank?: boolean
  readonly retainedBy?: Readonly<Record<string, number | undefined>>
}

type SessionListCompat = SessionListState & {
  readonly current?: SessionId
  readonly byId: Record<SessionId, SessionSummaryCompat>
}

/** Resolve the visible main Session across the alpha.1 and alpha.2 list contracts. */
export function selectedSessionId(list: SessionListState): SessionId | undefined {
  const compatible = list as SessionListCompat
  if (compatible.current !== undefined) return compatible.current
  return Object.values(compatible.byId)
    .find(session => (session.retainedBy?.mainView ?? 0) > 0)?.id
}

export interface ThreadMapNode {
  readonly sessionId: SessionId
  readonly parentSessionId?: SessionId
  readonly question?: string
  readonly depth: number
}

export interface ThreadMapCanvasNode extends ThreadMapNode {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface ThreadMapCanvasLayout {
  readonly nodes: readonly ThreadMapCanvasNode[]
  readonly width: number
  readonly height: number
}

export type ThreadMapNavigationDirection = 'previous' | 'next' | 'parent' | 'child'
export type ThreadMapViewMode = 'focus' | 'tree' | 'compact'

export interface ThreadMapCanvasState {
  readonly viewMode: ThreadMapViewMode
  readonly collapsed: ReadonlySet<SessionId>
  readonly scrollLeft: number
  readonly scrollTop: number
  readonly zoom: number
  readonly viewportInitialized: boolean
}

export function getThreadMapNavigationTarget(
  nodes: readonly ThreadMapNode[],
  sessionId: SessionId,
  direction: ThreadMapNavigationDirection,
): SessionId | undefined {
  const index = nodes.findIndex(node => node.sessionId === sessionId)
  if (index < 0) return undefined
  if (direction === 'previous') return nodes[index - 1]?.sessionId
  if (direction === 'next') return nodes[index + 1]?.sessionId
  if (direction === 'parent') return nodes[index]?.parentSessionId
  return nodes.find(node => node.parentSessionId === sessionId)?.sessionId
}

export function filterCollapsedThreadMapNodes(
  nodes: readonly ThreadMapNode[],
  collapsed: ReadonlySet<SessionId>,
): readonly ThreadMapNode[] {
  if (collapsed.size === 0) return nodes
  const hidden = new Set<SessionId>()
  for (const node of nodes) {
    if (node.parentSessionId !== undefined
      && (collapsed.has(node.parentSessionId) || hidden.has(node.parentSessionId))) {
      hidden.add(node.sessionId)
    }
  }
  return nodes.filter(node => !hidden.has(node.sessionId))
}

export function getThreadMapPath(snapshot: ThreadMapSnapshot, sessionId: SessionId): readonly SessionId[] {
  const parents = new Map(snapshot.members.map(member => [member.sessionId, member.parentSessionId ?? snapshot.map.rootSessionId]))
  const path: SessionId[] = []
  const seen = new Set<SessionId>()
  let cursor: SessionId | undefined = sessionId

  while (cursor !== undefined && !seen.has(cursor)) {
    path.unshift(cursor)
    if (cursor === snapshot.map.rootSessionId) return path
    seen.add(cursor)
    cursor = parents.get(cursor)
  }

  return [snapshot.map.rootSessionId]
}

export function flattenThreadMap(snapshot: ThreadMapSnapshot): readonly ThreadMapNode[] {
  const children = new Map<SessionId, typeof snapshot.members[number][]>()
  for (const member of snapshot.members) {
    const parent = member.parentSessionId ?? snapshot.map.rootSessionId
    const entries = children.get(parent) ?? []
    entries.push(member)
    children.set(parent, entries)
  }
  const nodes: ThreadMapNode[] = [{ sessionId: snapshot.map.rootSessionId, depth: 0 }]
  const visit = (parentSessionId: SessionId, depth: number): void => {
    for (const member of children.get(parentSessionId) ?? []) {
      if (member.deletedAt !== undefined) continue
      nodes.push({
        sessionId: member.sessionId,
        parentSessionId,
        question: member.question,
        depth,
      })
      visit(member.sessionId, depth + 1)
    }
  }
  visit(snapshot.map.rootSessionId, 1)
  return nodes
}

/** Lay a pre-order ThreadMap out as a top-to-bottom bubble tree. */
export function layoutThreadMapCanvas(
  nodes: readonly ThreadMapNode[],
  compact = false,
): ThreadMapCanvasLayout {
  if (nodes.length === 0) return { nodes: [], width: 520, height: 320 }
  const nodeWidth = compact ? 142 : 178
  const nodeHeight = compact ? 50 : 66
  const levelGap = compact ? 42 : 66
  const laneGap = compact ? 18 : 30
  const padding = compact ? 24 : 34
  const byId = new Map(nodes.map(node => [node.sessionId, node]))
  const children = new Map<SessionId, ThreadMapNode[]>()
  for (const node of nodes) {
    if (node.parentSessionId === undefined || !byId.has(node.parentSessionId)) continue
    const entries = children.get(node.parentSessionId) ?? []
    entries.push(node)
    children.set(node.parentSessionId, entries)
  }

  let nextLane = 0
  const placed = new Map<SessionId, ThreadMapCanvasNode>()
  const place = (node: ThreadMapNode): ThreadMapCanvasNode => {
    const childNodes = (children.get(node.sessionId) ?? []).map(place)
    const x = childNodes.length === 0
      ? padding + nextLane++ * (nodeWidth + laneGap)
      : (childNodes[0]!.x + childNodes.at(-1)!.x) / 2
    const result = {
      ...node,
      x,
      y: padding + node.depth * (nodeHeight + levelGap),
      width: nodeWidth,
      height: nodeHeight,
    }
    placed.set(node.sessionId, result)
    return result
  }

  for (const node of nodes) {
    if (node.parentSessionId === undefined || !byId.has(node.parentSessionId)) place(node)
  }
  const result = nodes.map(node => placed.get(node.sessionId)!).filter(Boolean)
  return {
    nodes: result,
    width: Math.max(520, ...result.map(node => node.x + node.width + padding)),
    height: Math.max(420, ...result.map(node => node.y + node.height + padding)),
  }
}

export class ThreadMapClientModel {
  private readonly rootsBySession = new Map<SessionId, SessionId>()
  private readonly populatedRoots = new Set<SessionId>()
  private readonly snapshotsByRoot = new Map<SessionId, ThreadMapSnapshot>()
  private readonly canvasByMap = new Map<ThreadMapId, ThreadMapCanvasState>()
  private readonly listeners = new Set<() => void>()

  replace(snapshots: readonly ThreadMapSnapshot[]): void {
    this.rootsBySession.clear()
    this.populatedRoots.clear()
    this.snapshotsByRoot.clear()
    for (const snapshot of snapshots) this.index(snapshot)
    this.emit()
  }

  /** Merge the startup index without disturbing a graph opened while it was loading. */
  mergeMembershipIndex({ entries }: ThreadMapIndexValue): void {
    let changed = false
    for (const { sessionId, rootSessionId } of entries) {
      if (this.rootsBySession.has(sessionId)) continue
      this.indexMembership(sessionId, rootSessionId)
      changed = true
    }
    if (changed) this.emit()
  }

  update(snapshot: ThreadMapSnapshot): void {
    const previous = this.snapshotsByRoot.get(snapshot.map.rootSessionId)
    if (previous?.map.id === snapshot.map.id && previous.revision >= snapshot.revision) return
    this.index(snapshot)
    this.emit()
  }

  rootFor(sessionId: SessionId): SessionId | undefined {
    return this.rootsBySession.get(sessionId)
  }

  get(sessionId: SessionId): ThreadMapSnapshot | undefined {
    const root = this.rootFor(sessionId)
    return root === undefined ? undefined : this.snapshotsByRoot.get(root)
  }

  getCanvasState(mapId: ThreadMapId, defaultViewMode: ThreadMapViewMode): ThreadMapCanvasState {
    const current = this.canvasByMap.get(mapId)
    if (current !== undefined) return current
    const initial: ThreadMapCanvasState = {
      viewMode: defaultViewMode,
      collapsed: new Set(),
      scrollLeft: 0,
      scrollTop: 0,
      zoom: 1,
      viewportInitialized: false,
    }
    this.canvasByMap.set(mapId, initial)
    return initial
  }

  setCanvasState(mapId: ThreadMapId, state: ThreadMapCanvasState): void {
    this.canvasByMap.set(mapId, state)
  }

  project(list: SessionListState, keepBlankRoots = false): SessionListState {
    if (this.populatedRoots.size === 0) return list
    const ids = list.ids.filter(id => (this.rootFor(id) ?? id) === id)
    let byId = Object.fromEntries(ids.map(id => [id, list.byId[id]!])) as SessionListState['byId']
    if (keepBlankRoots) {
      for (const rootId of this.populatedRoots) {
        const root = byId[rootId] as SessionSummaryCompat | undefined
        // A blank baseline can own a populated graph. Keep its sidebar entry
        // when another conversation becomes active without changing its Session.
        if (root?.blank === true) {
          byId = { ...byId, [rootId]: { ...root, blank: false } } as SessionListState['byId']
        }
      }
    }
    const selected = selectedSessionId(list)
    const rootSessionId = selected === undefined ? undefined : this.rootFor(selected)
    const projected = {
      ...list,
      ids,
      byId,
    } as SessionListCompat
    if ('current' in list) return { ...projected, current: rootSessionId ?? selected } as SessionListState
    if (rootSessionId === undefined) return projected
    const root = byId[rootSessionId] as SessionSummaryCompat | undefined
    if (root === undefined) return projected
    byId = {
      ...byId,
      [rootSessionId]: {
        ...root,
        retainedBy: { ...root.retainedBy, mainView: Math.max(1, root.retainedBy?.mainView ?? 0) },
      },
    } as SessionListState['byId']
    return { ...projected, byId }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private index(snapshot: ThreadMapSnapshot): void {
    const root = snapshot.map.rootSessionId
    this.snapshotsByRoot.set(root, snapshot)
    this.indexMembership(root, root)
    for (const member of snapshot.members) this.indexMembership(member.sessionId, root)
  }

  private indexMembership(sessionId: SessionId, root: SessionId): void {
    this.rootsBySession.set(sessionId, root)
    if (sessionId !== root) this.populatedRoots.add(root)
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}
