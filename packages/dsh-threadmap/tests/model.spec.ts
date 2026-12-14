import { describe, expect, it } from 'vitest'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import { ThreadMapId, type ThreadMapSnapshot } from '../src/types.ts'
import {
  filterCollapsedThreadMapNodes,
  flattenThreadMap,
  getThreadMapNavigationTarget,
  getThreadMapPath,
  layoutThreadMapCanvas,
  ThreadMapClientModel,
} from '../src/client/model.ts'
import { indexThreadMapCanvas, threadMapViewportContent } from '../src/client/viewport.ts'

const sid = (value: string): SessionId => value as SessionId

function snapshot(): ThreadMapSnapshot {
  return {
    map: {
      id: ThreadMapId('map'),
      rootSessionId: sid('root'),
      createdAt: '2026-09-12T00:00:00.000Z',
    },
    members: [
      { mapId: ThreadMapId('map'), sessionId: sid('a'), parentSessionId: sid('root'), question: 'A?' },
      { mapId: ThreadMapId('map'), sessionId: sid('b'), parentSessionId: sid('root'), question: 'B?' },
      { mapId: ThreadMapId('map'), sessionId: sid('a1'), parentSessionId: sid('a'), question: 'A1?' },
    ],
    revision: 3,
  }
}

describe('ThreadMap client projection', () => {
  it('flattens branches in stable parent-first order', () => {
    expect(flattenThreadMap(snapshot())).toEqual([
      { sessionId: sid('root'), depth: 0 },
      { sessionId: sid('a'), parentSessionId: sid('root'), question: 'A?', depth: 1 },
      { sessionId: sid('a1'), parentSessionId: sid('a'), question: 'A1?', depth: 2 },
      { sessionId: sid('b'), parentSessionId: sid('root'), question: 'B?', depth: 1 },
    ])
  })

  it('resolves the root-to-current path without including sibling branches', () => {
    expect(getThreadMapPath(snapshot(), sid('a1'))).toEqual([sid('root'), sid('a'), sid('a1')])
    expect(getThreadMapPath(snapshot(), sid('b'))).toEqual([sid('root'), sid('b')])
  })

  it('falls back to the root when the current Session is outside the map', () => {
    expect(getThreadMapPath(snapshot(), sid('ordinary'))).toEqual([sid('root')])
  })

  it('navigates the flattened tree by sequence, parent, and first child', () => {
    const nodes = flattenThreadMap(snapshot())
    expect(getThreadMapNavigationTarget(nodes, sid('a'), 'previous')).toBe(sid('root'))
    expect(getThreadMapNavigationTarget(nodes, sid('a'), 'next')).toBe(sid('a1'))
    expect(getThreadMapNavigationTarget(nodes, sid('a1'), 'parent')).toBe(sid('a'))
    expect(getThreadMapNavigationTarget(nodes, sid('root'), 'child')).toBe(sid('a'))
    expect(getThreadMapNavigationTarget(nodes, sid('b'), 'child')).toBeUndefined()
  })

  it('hides every descendant of a collapsed branch while keeping its root', () => {
    const nodes = flattenThreadMap(snapshot())
    expect(filterCollapsedThreadMapNodes(nodes, new Set([sid('a')]))).toEqual([
      { sessionId: sid('root'), depth: 0 },
      { sessionId: sid('a'), parentSessionId: sid('root'), question: 'A?', depth: 1 },
      { sessionId: sid('b'), parentSessionId: sid('root'), question: 'B?', depth: 1 },
    ])
  })

  it('lays depth out vertically and sibling branches horizontally', () => {
    const layout = layoutThreadMapCanvas(flattenThreadMap(snapshot()))
    const root = layout.nodes.find(node => node.sessionId === sid('root'))!
    const a = layout.nodes.find(node => node.sessionId === sid('a'))!
    const b = layout.nodes.find(node => node.sessionId === sid('b'))!
    expect(a.y).toBeGreaterThan(root.y)
    expect(b.y).toBe(a.y)
    expect(b.x).toBeGreaterThan(a.x)
    expect(root.x).toBe((a.x + b.x) / 2)
    expect(layout.width).toBeGreaterThanOrEqual(520)
    expect(layout.height).toBeGreaterThanOrEqual(420)
  })

  it('uses denser geometry for the compact canvas', () => {
    const nodes = flattenThreadMap(snapshot())
    const regular = layoutThreadMapCanvas(nodes)
    const compact = layoutThreadMapCanvas(nodes, true)
    expect(compact.nodes[0]!.width).toBeLessThan(regular.nodes[0]!.width)
    expect(compact.nodes[1]!.y).toBeLessThan(regular.nodes[1]!.y)
  })

  it('mounts only viewport nodes while retaining an edge that crosses between off-screen endpoints', () => {
    const index = indexThreadMapCanvas({ width: 1200, height: 1000, nodes: [
      { sessionId: sid('root'), depth: 0, x: 0, y: 0, width: 100, height: 50 },
      { sessionId: sid('child'), parentSessionId: sid('root'), depth: 1, x: 900, y: 500, width: 100, height: 50 },
    ] })

    const crossing = threadMapViewportContent(index, { left: 460, right: 540, top: 245, bottom: 305 })
    expect(crossing.nodes).toEqual([])
    expect(crossing.edges.map(edge => edge.to.sessionId)).toEqual([sid('child')])
    const away = threadMapViewportContent(index, { left: 460, right: 540, top: 60, bottom: 95 })
    expect(away.edges).toEqual([])
    const end = threadMapViewportContent(index, { left: 860, right: 1030, top: 485, bottom: 570 })
    expect(end.nodes.map(node => node.sessionId)).toEqual([sid('child')])
  })

  it('projects the sidebar from just the membership index at startup', () => {
    const model = new ThreadMapClientModel()
    model.mergeMembershipIndex({ entries: ['root', 'a', 'a1', 'b'].map(id => ({ sessionId: sid(id), rootSessionId: sid('root') })) })
    const summaries = Object.fromEntries(['root', 'a', 'a1', 'b', 'ordinary'].map(id => [sid(id), { id: sid(id) }]))
    const source = {
      ids: [sid('root'), sid('a'), sid('a1'), sid('b'), sid('ordinary')],
      byId: summaries,
      current: sid('a1'),
      phase: 'ready',
      subagentsByParent: {},
      jobsBySession: {},
      currentAddress: undefined,
    } as unknown as SessionListState

    const projected = model.project(source)
    expect(projected.ids).toEqual([sid('root'), sid('ordinary')])
    expect(projected.current).toBe(sid('root'))
    expect(Object.keys(projected.byId)).toEqual(['root', 'ordinary'])
    expect(model.get(sid('root'))).toBeUndefined()
    expect(model.get(sid('a1'))).toBeUndefined()
  })

  it('keeps a blank baseline of a populated map visible beside an exported Session', () => {
    const model = new ThreadMapClientModel()
    model.replace([snapshot()])
    const root = { id: sid('root'), blank: true }
    const source = {
      ids: [sid('root'), sid('a'), sid('exported')],
      byId: { root, a: { id: sid('a') }, exported: { id: sid('exported'), retainedBy: { mainView: 1 } } },
    } as unknown as SessionListState
    const list = model.project(source, true)
    expect(list.ids).toEqual([sid('root'), sid('exported')])
    expect(list.byId[sid('root')]).toMatchObject({ blank: false })
    expect(list.byId[sid('exported')]).toBe(source.byId[sid('exported')])
    expect(root.blank).toBe(true)
  })

  it('aliases alpha.2 main-view retention to the visible root', () => {
    const model = new ThreadMapClientModel()
    model.replace([snapshot()])
    const summary = (id: string, mainView = 0) => ({
      id: sid(id),
      retainedBy: mainView === 0 ? {} : { mainView },
    })
    const source = {
      ids: [sid('root'), sid('a'), sid('a1'), sid('b'), sid('ordinary')],
      byId: {
        [sid('root')]: summary('root'),
        [sid('a')]: summary('a'),
        [sid('a1')]: summary('a1', 1),
        [sid('b')]: summary('b'),
        [sid('ordinary')]: summary('ordinary'),
      },
      phase: 'ready',
      subagentsByParent: {},
      jobsBySession: {},
    } as unknown as SessionListState

    const projected = model.project(source)
    expect(projected.ids).toEqual([sid('root'), sid('ordinary')])
    expect((projected.byId[sid('root')] as { retainedBy?: { mainView?: number } }).retainedBy?.mainView).toBe(1)
  })

  it('leaves ordinary Session lists reference-identical without maps', () => {
    const source = { ids: [], byId: {} } as unknown as SessionListState
    expect(new ThreadMapClientModel().project(source)).toBe(source)
  })

  it('keeps canvas state for the lifetime of a map across Session switches', () => {
    const model = new ThreadMapClientModel()
    const current = snapshot()
    model.replace([current])
    const state = {
      ...model.getCanvasState(current.map.id, 'focus'),
      collapsed: new Set([sid('b')]),
      scrollLeft: 180,
      scrollTop: 96,
      zoom: 1.2,
      viewportInitialized: true,
    }
    model.setCanvasState(current.map.id, state)

    expect(model.getCanvasState(model.get(sid('a1'))!.map.id, 'tree')).toBe(state)
  })

  it('does not publish an unchanged graph revision again', () => {
    const model = new ThreadMapClientModel()
    let publications = 0
    model.subscribe(() => { publications += 1 })
    const current = snapshot()
    model.update(current)
    model.update({ ...current })

    expect(publications).toBe(1)
  })

  it('keeps newer graph details when a startup index or stale graph arrives late', () => {
    const model = new ThreadMapClientModel()
    const current = snapshot()
    model.update(current)
    model.mergeMembershipIndex({ entries: [{ sessionId: sid('root'), rootSessionId: sid('root') }] })
    model.update({ ...current, members: [], revision: 0 })

    expect(model.rootFor(sid('a1'))).toBe(sid('root'))
    expect(model.get(sid('a1'))).toBe(current)
  })
})
