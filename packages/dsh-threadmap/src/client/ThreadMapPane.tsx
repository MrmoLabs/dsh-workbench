import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { ThreadMapEnableValue, ThreadMapSnapshot } from '../types.ts'
import {
  filterCollapsedThreadMapNodes,
  flattenThreadMap,
  getThreadMapNavigationTarget,
  getThreadMapPath,
  layoutThreadMapCanvas,
  type ThreadMapCanvasState,
  type ThreadMapClientModel,
  type ThreadMapNavigationDirection,
  type ThreadMapViewMode,
} from './model.ts'
import { styles } from './styles.ts'

export interface ThreadMapPaneInjected {
  readonly model: ThreadMapClientModel
  readonly load: (sessionId: SessionId) => Promise<ThreadMapSnapshot | undefined>
  readonly enable: (sessionId: SessionId) => Promise<ThreadMapEnableValue>
  readonly open: (sessionId: SessionId) => Promise<void>
}

export type ThreadMapPaneProps = PropsRuntime<'sidebar.right.pane.tab'>
  & PropsLocale<'threadMap'>
  & ThreadMapPaneInjected

const VIEW_MODE_STORAGE_KEY = 'dsh-threadmap.view-mode'
const MIN_ZOOM = 0.7
const MAX_ZOOM = 1.4
const ZOOM_STEP = 0.1

function readViewMode(): ThreadMapViewMode {
  if (typeof window === 'undefined') return 'focus'
  try {
    const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY)
    return stored === 'tree' || stored === 'compact' ? stored : 'focus'
  } catch {
    return 'focus'
  }
}

export function ThreadMapPane({ sessionId, model, load, enable, open, t }: ThreadMapPaneProps): ReactNode {
  const initialSnapshot = model.get(sessionId)
  const subscribe = useCallback((listener: () => void) => model.subscribe(listener), [model])
  const getSnapshot = useCallback(() => model.get(sessionId), [model, sessionId])
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(
    initialSnapshot === undefined ? 'loading' : 'ready',
  )
  const [canvasState, setCanvasState] = useState<ThreadMapCanvasState>(() => initialSnapshot === undefined
    ? {
        viewMode: readViewMode(),
        collapsed: new Set(),
        scrollLeft: 0,
        scrollTop: 0,
        zoom: 1,
        viewportInitialized: false,
      }
    : model.getCanvasState(initialSnapshot.map.id, readViewMode()))
  const canvasMapIdRef = useRef(initialSnapshot?.map.id)
  const nodeRefs = useRef(new Map<SessionId, HTMLButtonElement>())
  const bodyRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null)

  const reload = useCallback(async (force = false) => {
    const cached = model.get(sessionId)
    if (cached !== undefined && !force) {
      setPhase('ready')
      return
    }
    if (cached === undefined) setPhase('loading')
    try {
      await load(sessionId)
      setPhase('ready')
    } catch {
      // A background refresh must not replace a usable graph with an error
      // or loading screen. Surface failure only when there is no cached map.
      if (cached === undefined) setPhase('error')
    }
  }, [load, model, sessionId])

  useEffect(() => { void reload() }, [reload])

  useEffect(() => {
    if (snapshot === undefined || canvasMapIdRef.current === snapshot.map.id) return
    canvasMapIdRef.current = snapshot.map.id
    setCanvasState(model.getCanvasState(snapshot.map.id, readViewMode()))
  }, [model, snapshot])

  const persistCanvasState = useCallback((next: ThreadMapCanvasState): void => {
    setCanvasState(next)
    if (snapshot !== undefined) model.setCanvasState(snapshot.map.id, next)
  }, [model, snapshot])

  const persistViewport = useCallback((): void => {
    const scroller = bodyRef.current
    if (snapshot === undefined || scroller === null) return
    const current = model.getCanvasState(snapshot.map.id, canvasState.viewMode)
    model.setCanvasState(snapshot.map.id, {
      ...current,
      scrollLeft: scroller.scrollLeft,
      scrollTop: scroller.scrollTop,
      viewportInitialized: true,
    })
  }, [canvasState.viewMode, model, snapshot])

  useLayoutEffect(() => {
    if (phase !== 'ready' || snapshot === undefined) return
    const scroller = bodyRef.current
    if (scroller === null) return
    const saved = model.getCanvasState(snapshot.map.id, canvasState.viewMode)
    if (saved.viewportInitialized) {
      scroller.scrollLeft = saved.scrollLeft
      scroller.scrollTop = saved.scrollTop
      return
    }
    const current = nodeRefs.current.get(sessionId)
    if (current !== undefined) {
      scroller.scrollLeft = Math.max(0, current.offsetLeft + current.offsetWidth / 2 - scroller.clientWidth / 2)
      scroller.scrollTop = Math.max(0, current.offsetTop + current.offsetHeight / 2 - scroller.clientHeight / 2)
    }
    model.setCanvasState(snapshot.map.id, {
      ...saved,
      scrollLeft: scroller.scrollLeft,
      scrollTop: scroller.scrollTop,
      viewportInitialized: true,
    })
  }, [canvasState.viewMode, model, phase, sessionId, snapshot])

  useEffect(() => () => { persistViewport() }, [persistViewport])

  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, canvasState.viewMode)
    } catch {
      // A denied storage preference must not make the graph unavailable.
    }
  }, [canvasState.viewMode])

  useEffect(() => {
    if (snapshot === undefined) return
    const active = new Set(getThreadMapPath(snapshot, sessionId))
    const nextCollapsed = new Set([...canvasState.collapsed].filter(id => !active.has(id)))
    if (nextCollapsed.size !== canvasState.collapsed.size) {
      persistCanvasState({ ...canvasState, collapsed: nextCollapsed })
    }
  }, [sessionId, snapshot?.revision])

  const onEnable = async (): Promise<void> => {
    setPhase('loading')
    try {
      const value = await enable(sessionId)
      canvasMapIdRef.current = value.snapshot.map.id
      setCanvasState(model.getCanvasState(value.snapshot.map.id, readViewMode()))
      setPhase('ready')
    } catch {
      setPhase('error')
    }
  }

  if (phase === 'loading') return <div style={styles.status}>{t('loading')}</div>
  if (phase === 'error') {
    return <div style={styles.status}><p>{t('unavailable')}</p><button style={styles.button} onClick={() => { void reload(true) }}>{t('retry')}</button></div>
  }
  if (snapshot === undefined) {
    return (
      <div style={styles.status}>
        <strong>{t('empty.title')}</strong>
        <p>{t('empty.description')}</p>
        <button style={styles.button} onClick={() => { void onEnable() }}>{t('enable')}</button>
      </div>
    )
  }

  const nodes = flattenThreadMap(snapshot)
  const activePath = new Set(getThreadMapPath(snapshot, sessionId))
  const visibleNodes = filterCollapsedThreadMapNodes(nodes, canvasState.collapsed)
  const canvasLayout = layoutThreadMapCanvas(visibleNodes, canvasState.viewMode === 'compact')
  const canvasNodes = new Map(canvasLayout.nodes.map(node => [node.sessionId, node]))
  const activeLabel = nodes.find(node => node.sessionId === sessionId)?.question ?? t('root.label')
  const childCounts = new Map<SessionId, number>()
  for (const node of nodes) {
    if (node.parentSessionId === undefined) continue
    childCounts.set(node.parentSessionId, (childCounts.get(node.parentSessionId) ?? 0) + 1)
  }

  const onNodeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, nodeSessionId: SessionId): void => {
    const direction: ThreadMapNavigationDirection | undefined = event.key === 'ArrowUp'
      ? 'parent'
      : event.key === 'ArrowDown'
        ? 'child'
        : event.key === 'ArrowLeft'
          ? 'previous'
          : event.key === 'ArrowRight'
            ? 'next'
            : undefined
    if (direction === undefined) return
    const target = getThreadMapNavigationTarget(visibleNodes, nodeSessionId, direction)
    if (target === undefined) return
    event.preventDefault()
    nodeRefs.current.get(target)?.focus()
  }

  const onCanvasPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || (event.target as Element).closest('button') !== null) return
    const scroller = bodyRef.current
    if (scroller === null) return
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: scroller.scrollLeft,
      top: scroller.scrollTop,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  const onCanvasPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current
    const scroller = bodyRef.current
    if (drag === null || scroller === null || drag.pointerId !== event.pointerId) return
    event.preventDefault()
    scroller.scrollLeft = drag.left - (event.clientX - drag.x)
    scroller.scrollTop = drag.top - (event.clientY - drag.y)
  }

  const finishCanvasDrag = (event: PointerEvent<HTMLDivElement>): void => {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <section style={styles.root} aria-label={t('type.label')}>
      <header style={styles.header}>
        <div style={styles.headerSummary}>
          <strong style={styles.headerTitle}>{t('type.label')}</strong>
          <span style={styles.headerMeta}>{t('summary.position', { count: nodes.length, depth: activePath.size })}</span>
        </div>
        <div style={styles.viewSwitch} role="group" aria-label={t('view.label')}>
          {(['focus', 'tree', 'compact'] as const).map(mode => (
            <button
              key={mode}
              type="button"
              aria-pressed={canvasState.viewMode === mode}
              style={{ ...styles.viewButton, ...(canvasState.viewMode === mode ? styles.activeViewButton : {}) }}
              onClick={() => { persistCanvasState({ ...canvasState, viewMode: mode }) }}
            >
              {t(`view.${mode}`)}
            </button>
          ))}
        </div>
        <div style={styles.zoomSwitch} role="group" aria-label={t('zoom.label')}>
          <button
            type="button"
            style={styles.zoomButton}
            aria-label={t('zoom.out')}
            disabled={canvasState.zoom <= MIN_ZOOM}
            onClick={() => { persistCanvasState({ ...canvasState, zoom: Math.max(MIN_ZOOM, canvasState.zoom - ZOOM_STEP) }) }}
          >−</button>
          <button
            type="button"
            style={styles.zoomValue}
            aria-label={t('zoom.reset')}
            onClick={() => { persistCanvasState({ ...canvasState, zoom: 1 }) }}
          >{Math.round(canvasState.zoom * 100)}%</button>
          <button
            type="button"
            style={styles.zoomButton}
            aria-label={t('zoom.in')}
            disabled={canvasState.zoom >= MAX_ZOOM}
            onClick={() => { persistCanvasState({ ...canvasState, zoom: Math.min(MAX_ZOOM, canvasState.zoom + ZOOM_STEP) }) }}
          >+</button>
        </div>
        <div style={styles.contextNotice} role="note">
          {t('context.inheritance', { depth: activePath.size })} {t('canvas.hint')}
        </div>
      </header>
      <div ref={bodyRef} style={styles.body} onScroll={persistViewport}>
        <div style={{ width: canvasLayout.width * canvasState.zoom, height: canvasLayout.height * canvasState.zoom }}>
        <div
          style={{ ...styles.canvas, width: canvasLayout.width, height: canvasLayout.height, transform: `scale(${canvasState.zoom})` }}
          role="tree"
          aria-label={t('type.label')}
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={finishCanvasDrag}
          onPointerCancel={finishCanvasDrag}
        >
          <svg
            aria-hidden="true"
            width={canvasLayout.width}
            height={canvasLayout.height}
            style={styles.canvasSvg}
          >
            {canvasLayout.nodes.map(node => {
              if (node.parentSessionId === undefined) return null
              const parent = canvasNodes.get(node.parentSessionId)
              if (parent === undefined) return null
              const x1 = parent.x + parent.width / 2
              const y1 = parent.y + parent.height
              const x2 = node.x + node.width / 2
              const y2 = node.y
              const bend = Math.max(24, (y2 - y1) * 0.5)
              const active = activePath.has(node.sessionId) && activePath.has(parent.sessionId)
              return (
                <path
                  key={`${parent.sessionId}:${node.sessionId}`}
                  d={`M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`}
                  style={{ ...styles.edge, ...(active ? styles.activeEdge : {}) }}
                />
              )
            })}
          </svg>
        {canvasLayout.nodes.map(node => {
          const current = node.sessionId === sessionId
          const onActivePath = activePath.has(node.sessionId)
          const hasChildren = (childCounts.get(node.sessionId) ?? 0) > 0
          const branchCollapsed = canvasState.collapsed.has(node.sessionId)
          const label = node.question ?? t('root.label')
          return (
          <div
            key={node.sessionId}
            role="none"
            style={{
              ...styles.nodeShell,
              left: node.x,
              top: node.y,
              width: node.width,
              height: node.height,
            } as CSSProperties}
          >
            <span aria-hidden="true" style={styles.depthBadge}>L{node.depth}</span>
            <button
              ref={element => {
                if (element === null) nodeRefs.current.delete(node.sessionId)
                else nodeRefs.current.set(node.sessionId, element)
              }}
              type="button"
              role="treeitem"
              aria-current={current ? 'step' : undefined}
              aria-level={node.depth + 1}
              aria-label={current ? `${label}，${t('current.label')}` : label}
              title={label}
              style={{
                ...styles.node,
                ...(hasChildren ? styles.nodeWithAction : {}),
                ...(canvasState.viewMode === 'compact' ? styles.compactNode : {}),
                ...(onActivePath ? styles.pathNode : {}),
                ...(canvasState.viewMode === 'focus' && !onActivePath ? styles.offPathNode : {}),
                ...(node.depth === 0 ? styles.rootNode : {}),
                ...(current ? styles.currentNode : {}),
              }}
              onClick={() => { persistViewport(); void open(node.sessionId) }}
              onKeyDown={event => { onNodeKeyDown(event, node.sessionId) }}
            >
              <span style={{ ...styles.nodeText, ...(canvasState.viewMode === 'compact' ? styles.compactNodeText : {}) }}>{label}</span>
            </button>
            {hasChildren && (!onActivePath || current) && (
              <button
                type="button"
                aria-label={t(branchCollapsed ? 'branch.expand' : 'branch.collapse', { question: label })}
                aria-expanded={!branchCollapsed}
                style={{ ...styles.branchButton, ...(canvasState.viewMode === 'compact' ? styles.compactBranchButton : {}) }}
                onClick={() => {
                    const next = new Set(canvasState.collapsed)
                    if (next.has(node.sessionId)) next.delete(node.sessionId)
                    else next.add(node.sessionId)
                    persistCanvasState({ ...canvasState, collapsed: next })
                }}
              >
                {branchCollapsed ? '+' : '−'}
              </button>
            )}
          </div>
          )
        })}
        </div>
        </div>
      </div>
      <span style={styles.visuallyHidden} aria-live="polite">{t('current.announcement', { question: activeLabel })}</span>
    </section>
  )
}
