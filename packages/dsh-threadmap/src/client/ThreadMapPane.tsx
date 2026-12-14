import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { visibleThreadMapAncestor } from '../branches.ts'
import type { ThreadMapDeleteBranchRequest, ThreadMapEnableValue, ThreadMapSnapshot } from '../types.ts'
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
import type { ReplyPreviewCache } from './reply-preview-cache.ts'
import { indexThreadMapCanvas, threadMapViewportContent, type CanvasViewport } from './viewport.ts'

export interface ThreadMapPaneInjected {
  readonly model: ThreadMapClientModel
  readonly load: (sessionId: SessionId, signal?: AbortSignal) => Promise<ThreadMapSnapshot | undefined>
  readonly replyPreviews: ReplyPreviewCache
  readonly enable: (sessionId: SessionId) => Promise<ThreadMapEnableValue>
  readonly open: (sessionId: SessionId) => Promise<void>
  readonly deleteBranch: (request: ThreadMapDeleteBranchRequest) => Promise<void>
  readonly restoreBranch: (sessionId: SessionId) => Promise<void>
  readonly ExportAction?: ComponentType<{ sessionId: SessionId }> | undefined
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

export function ThreadMapPane(props: ThreadMapPaneProps): ReactNode {
  const { sessionId, useTabInfo } = props as ThreadMapPaneProps & { sessionId: SessionId }
  // The sidebar can retain hidden tab bodies. Give graph reads the lifetime of
  // the visible tab, rather than the lifetime of the saved tab record.
  if (!useTabInfo().tab.visible) return null
  return <ThreadMapPaneContent key={sessionId} {...props} sessionId={sessionId} />
}

function ThreadMapPaneContent({ sessionId, model, load, replyPreviews, enable, open, deleteBranch, restoreBranch, ExportAction, t }: ThreadMapPaneProps & { sessionId: SessionId }): ReactNode {
  const initialSnapshot = model.get(sessionId)
  const subscribe = useCallback((listener: () => void) => model.subscribe(listener), [model])
  const getSnapshot = useCallback(() => model.get(sessionId), [model, sessionId])
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>(
    initialSnapshot === undefined ? 'loading' : 'ready',
  )
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    if (loadAttempt === 0 && model.get(sessionId) !== undefined) {
      setPhase('ready')
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    setPhase('loading')
    void load(sessionId, signal).then(() => {
      if (signal.aborted) return
      setPhase('ready')
    }, () => {
      if (!signal.aborted) setPhase(model.get(sessionId) === undefined ? 'error' : 'ready')
    })
    return () => { controller.abort() }
  }, [load, loadAttempt, model, sessionId])

  const onEnable = async (): Promise<void> => {
    setPhase('loading')
    try {
      await enable(sessionId)
      setPhase('ready')
    } catch {
      setPhase('error')
    }
  }

  if (phase === 'loading') return <div style={styles.status}>{t('loading')}</div>
  if (phase === 'error') {
    return <div style={styles.status}><p>{t('unavailable')}</p><button style={styles.button} onClick={() => { setLoadAttempt(attempt => attempt + 1) }}>{t('retry')}</button></div>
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

  return <ThreadMapCanvas key={snapshot.map.id} {...{ sessionId, snapshot, model, load, open, deleteBranch, restoreBranch, replyPreviews, ExportAction, t }} />
}

type ThreadMapCanvasProps = Pick<ThreadMapPaneProps, 'model' | 'load' | 'open' | 'deleteBranch' | 'restoreBranch' | 'replyPreviews' | 'ExportAction' | 't'> & {
  readonly sessionId: SessionId
  readonly snapshot: ThreadMapSnapshot
}

interface ReplyPreviewTarget {
  readonly sessionId: SessionId
  readonly anchor: HTMLButtonElement
  readonly trigger: 'pointer' | 'keyboard'
}

function ThreadMapCanvas({ sessionId, snapshot, model, load, open, deleteBranch, restoreBranch, replyPreviews, ExportAction, t }: ThreadMapCanvasProps): ReactNode {
  const mapId = snapshot.map.id
  const nodes = useMemo(() => flattenThreadMap(snapshot), [snapshot])
  const activeSessionId = useMemo(() => visibleThreadMapAncestor(snapshot, sessionId), [sessionId, snapshot])
  const activePath = useMemo(() => new Set(getThreadMapPath(snapshot, activeSessionId)), [activeSessionId, snapshot])
  const [deleteTarget, setDeleteTarget] = useState<SessionId>()
  const [trashOpen, setTrashOpen] = useState(false)
  const [mutatingBranch, setMutatingBranch] = useState(false)
  const [branchError, setBranchError] = useState(false)
  const cancelDeleteRef = useRef<HTMLButtonElement>(null)
  const trashId = useId()
  const targetIndex = nodes.findIndex(node => node.sessionId === deleteTarget)
  const targetNode = nodes[targetIndex]
  let deleteCount = 0
  if (targetNode !== undefined) {
    let end = targetIndex + 1
    while (end < nodes.length && nodes[end]!.depth > targetNode.depth) end++
    deleteCount = end - targetIndex
  }
  const deletedBranches = useMemo(() => {
    const visibleIds = new Set(nodes.map(node => node.sessionId))
    return snapshot.members.filter(member => member.deletedAt !== undefined
      && visibleIds.has(member.parentSessionId ?? snapshot.map.rootSessionId))
  }, [nodes, snapshot])

  useEffect(() => {
    if (deleteTarget !== undefined) cancelDeleteRef.current?.focus()
  }, [deleteTarget])
  const [canvasState, setCanvasState] = useState<ThreadMapCanvasState>(() => {
    const saved = model.getCanvasState(mapId, readViewMode())
    return { ...saved, collapsed: new Set([...saved.collapsed].filter(id => !activePath.has(id))) }
  })
  const [viewport, setViewport] = useState<CanvasViewport>()
  const [previewTarget, setPreviewTarget] = useState<ReplyPreviewTarget>()
  const previewId = useId()
  const nodeRefs = useRef(new Map<SessionId, HTMLButtonElement>())
  const pendingFocus = useRef<SessionId | undefined>(undefined)
  const lastZoom = useRef(canvasState.zoom)
  const bodyRef = useRef<HTMLDivElement>(null)
  const frame = useRef<number | undefined>(undefined)
  const dragRef = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null)
  const visibleNodes = useMemo(() => filterCollapsedThreadMapNodes(nodes, canvasState.collapsed), [nodes, canvasState.collapsed])
  const compact = canvasState.viewMode === 'compact'
  const canvasLayout = useMemo(() => layoutThreadMapCanvas(visibleNodes, compact), [visibleNodes, compact])
  const canvasIndex = useMemo(() => indexThreadMapCanvas(canvasLayout), [canvasLayout])
  const drawn = useMemo(() => threadMapViewportContent(canvasIndex, viewport), [canvasIndex, viewport])
  const activePreview = previewTarget !== undefined && drawn.nodes.some(node => node.sessionId === previewTarget.sessionId)
    ? previewTarget : undefined
  const currentNode = nodes.find(node => node.sessionId === sessionId)
  const canDeleteCurrent = currentNode !== undefined && currentNode.depth > 0
  const activeLabel = currentNode?.question ?? t('root.label')
  const parents = useMemo(() => new Set(nodes.map(node => node.parentSessionId)), [nodes])

  const persistCanvasState = (next: ThreadMapCanvasState): void => {
    setCanvasState(next)
    const current = model.getCanvasState(mapId, next.viewMode)
    model.setCanvasState(mapId, { ...current, viewMode: next.viewMode, zoom: next.zoom, collapsed: next.collapsed })
  }

  const persistViewport = useCallback((): void => {
    const scroller = bodyRef.current
    if (scroller === null || scroller.clientWidth === 0 || scroller.clientHeight === 0) return
    const current = model.getCanvasState(mapId, canvasState.viewMode)
    model.setCanvasState(mapId, { ...current, scrollLeft: scroller.scrollLeft, scrollTop: scroller.scrollTop, viewportInitialized: true })
  }, [canvasState.viewMode, mapId, model])

  const measureViewport = useCallback((): void => {
    const scroller = bodyRef.current
    if (scroller === null || scroller.clientWidth === 0 || scroller.clientHeight === 0) return
    const zoom = canvasState.zoom
    const next = {
      left: scroller.scrollLeft / zoom,
      top: scroller.scrollTop / zoom,
      right: (scroller.scrollLeft + scroller.clientWidth) / zoom,
      bottom: (scroller.scrollTop + scroller.clientHeight) / zoom,
    }
    setViewport(current => current?.left === next.left && current.top === next.top
      && current.right === next.right && current.bottom === next.bottom ? current : next)
  }, [canvasState.zoom])

  const scheduleViewport = useCallback((): void => {
    if (frame.current !== undefined) return
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined
      measureViewport()
    })
  }, [measureViewport])

  useLayoutEffect(() => {
    const scroller = bodyRef.current
    if (scroller === null) return
    const saved = model.getCanvasState(mapId, canvasState.viewMode)
    const zoom = canvasState.zoom
    if (saved.viewportInitialized) {
      const factor = zoom / lastZoom.current
      scroller.scrollLeft = (saved.scrollLeft + scroller.clientWidth / 2) * factor - scroller.clientWidth / 2
      scroller.scrollTop = (saved.scrollTop + scroller.clientHeight / 2) * factor - scroller.clientHeight / 2
    } else {
      const current = canvasIndex.nodesById.get(sessionId)
      if (current !== undefined) {
        scroller.scrollLeft = (current.x + current.width / 2) * zoom - scroller.clientWidth / 2
        scroller.scrollTop = (current.y + current.height / 2) * zoom - scroller.clientHeight / 2
      }
    }
    lastZoom.current = zoom
    persistViewport()
    measureViewport()
    const resize = new ResizeObserver(scheduleViewport)
    resize.observe(scroller)
    return () => {
      resize.disconnect()
      if (frame.current !== undefined) cancelAnimationFrame(frame.current)
      frame.current = undefined
    }
  }, [canvasIndex, canvasState.viewMode, canvasState.zoom, mapId, measureViewport, model, persistViewport, scheduleViewport, sessionId])

  useLayoutEffect(() => {
    const target = pendingFocus.current
    if (target === undefined) return
    const button = nodeRefs.current.get(target)
    if (button === undefined) return
    pendingFocus.current = undefined
    button.focus({ preventScroll: true })
  }, [drawn.nodes])

  useLayoutEffect(() => {
    if (activePreview === undefined && previewTarget !== undefined) setPreviewTarget(undefined)
  }, [activePreview, previewTarget])

  useEffect(() => {
    try { window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, canvasState.viewMode) } catch { /* Optional preference. */ }
  }, [canvasState.viewMode])

  const onNodeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, nodeSessionId: SessionId): void => {
    if (event.key === 'Escape' && previewTarget !== undefined) {
      event.preventDefault()
      event.stopPropagation()
      setPreviewTarget(undefined)
      return
    }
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
    const button = nodeRefs.current.get(target)
    if (button !== undefined) {
      button.focus()
      return
    }
    const node = canvasIndex.nodesById.get(target)
    const scroller = bodyRef.current
    if (node === undefined || scroller === null) return
    pendingFocus.current = target
    scroller.scrollLeft = (node.x + node.width / 2) * canvasState.zoom - scroller.clientWidth / 2
    scroller.scrollTop = (node.y + node.height / 2) * canvasState.zoom - scroller.clientHeight / 2
    persistViewport()
    measureViewport()
  }

  const requestDelete = (target: SessionId): void => {
    if (mutatingBranch || target === snapshot.map.rootSessionId) return
    setPreviewTarget(undefined)
    setBranchError(false)
    setTrashOpen(false)
    setDeleteTarget(target)
  }

  const updateBranch = async (operation: () => Promise<void>): Promise<void> => {
    setMutatingBranch(true)
    setBranchError(false)
    try {
      await operation()
      setDeleteTarget(undefined)
    } catch {
      setBranchError(true)
      await load(sessionId).catch(() => undefined)
    } finally {
      setMutatingBranch(false)
    }
  }

  const dismissPreview = (anchor: HTMLButtonElement, trigger: ReplyPreviewTarget['trigger']): void => {
    setPreviewTarget(current => current?.anchor === anchor && current.trigger === trigger ? undefined : current)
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
        {ExportAction !== undefined && <ExportAction key={sessionId} sessionId={sessionId} />}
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
        {(canDeleteCurrent || deletedBranches.length > 0) && (
          <div style={styles.branchActions}>
            {canDeleteCurrent && (
              <button type="button" style={styles.button} disabled={mutatingBranch} onClick={() => requestDelete(sessionId)}>
                {t('branch.deleteCurrent')}
              </button>
            )}
            {deletedBranches.length > 0 && (
              <button
                type="button"
                style={styles.button}
                aria-expanded={trashOpen}
                aria-controls={trashOpen ? trashId : undefined}
                disabled={mutatingBranch}
                onClick={() => {
                  setTrashOpen(open => !open)
                  setDeleteTarget(undefined)
                  setBranchError(false)
                }}
              >
                {t('branch.trash', { count: deletedBranches.length })}
              </button>
            )}
          </div>
        )}
        {targetNode !== undefined && (
          <div style={styles.branchPanel}>
            <strong style={styles.branchQuestion}>{targetNode.question}</strong>
            <div>{t(deleteCount > 1 ? 'branch.confirmSubtree' : 'branch.confirmNode', { count: deleteCount })}</div>
            <div style={styles.branchActions}>
              <button
                ref={cancelDeleteRef}
                type="button"
                style={styles.button}
                disabled={mutatingBranch}
                onClick={() => { setDeleteTarget(undefined); setBranchError(false) }}
              >
                {t('branch.cancel')}
              </button>
              <button
                type="button"
                style={{ ...styles.button, ...styles.dangerButton }}
                disabled={mutatingBranch}
                onClick={() => { void updateBranch(() => deleteBranch({ sessionId: targetNode.sessionId, revision: snapshot.revision })) }}
              >
                {t('branch.delete')}
              </button>
            </div>
          </div>
        )}
        {trashOpen && deletedBranches.length > 0 && (
          <ul id={trashId} style={styles.trashList}>
            {deletedBranches.map(branch => (
              <li key={branch.sessionId} style={styles.trashItem}>
                <span style={styles.branchQuestion} title={branch.question}>{branch.question}</span>
                <button
                  type="button"
                  style={styles.button}
                  aria-label={t('branch.restoreLabel', { question: branch.question })}
                  disabled={mutatingBranch}
                  onClick={() => { void updateBranch(() => restoreBranch(branch.sessionId)) }}
                >
                  {t('branch.restore')}
                </button>
              </li>
            ))}
          </ul>
        )}
        {branchError && <div role="alert" style={styles.branchPanel}>{t('branch.updateFailed')}</div>}
        <div style={styles.contextNotice} role="note">
          {t('context.inheritance', { depth: activePath.size })} {t('canvas.hint')}
        </div>
      </header>
      <div ref={bodyRef} style={styles.body} onScroll={() => { persistViewport(); scheduleViewport() }}>
        <div style={{ width: canvasLayout.width * canvasState.zoom, height: canvasLayout.height * canvasState.zoom, overflow: 'clip' }}>
        <div
          style={{ ...styles.canvas, width: canvasLayout.width, height: canvasLayout.height, transform: `scale(${canvasState.zoom})` }}
          role="tree"
          aria-label={t('type.label')}
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={finishCanvasDrag}
          onPointerCancel={finishCanvasDrag}
        >
          {viewport !== undefined && <svg
            aria-hidden="true"
            width={viewport.right - viewport.left}
            height={viewport.bottom - viewport.top}
            viewBox={`${viewport.left} ${viewport.top} ${viewport.right - viewport.left} ${viewport.bottom - viewport.top}`}
            style={{ ...styles.canvasSvg, inset: 'auto', left: viewport.left, top: viewport.top, overflow: 'hidden' }}
          >
            {drawn.edges.map(({ from, to, x1, y1, x2, y2, bend }) => {
              const active = activePath.has(to.sessionId) && activePath.has(from.sessionId)
              return (
                <path
                  key={to.sessionId}
                  d={`M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`}
                  style={{ ...styles.edge, ...(active ? styles.activeEdge : {}) }}
                />
              )
            })}
          </svg>}
        {drawn.nodes.map(node => {
          const current = node.sessionId === sessionId
          const onActivePath = activePath.has(node.sessionId)
          const hasChildren = parents.has(node.sessionId)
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
              aria-describedby={activePreview?.sessionId === node.sessionId ? previewId : undefined}
              style={{
                ...styles.node,
                ...(hasChildren ? styles.nodeWithAction : {}),
                ...(canvasState.viewMode === 'compact' ? styles.compactNode : {}),
                ...(onActivePath ? styles.pathNode : {}),
                ...(canvasState.viewMode === 'focus' && !onActivePath ? styles.offPathNode : {}),
                ...(node.depth === 0 ? styles.rootNode : {}),
                ...(current ? styles.currentNode : {}),
              }}
              onPointerEnter={event => {
                if (event.pointerType !== 'touch') setPreviewTarget({ sessionId: node.sessionId, anchor: event.currentTarget, trigger: 'pointer' })
              }}
              onPointerLeave={event => { dismissPreview(event.currentTarget, 'pointer') }}
              onFocus={event => {
                if (event.currentTarget.matches(':focus-visible')) {
                  setPreviewTarget({ sessionId: node.sessionId, anchor: event.currentTarget, trigger: 'keyboard' })
                }
              }}
              onBlur={event => { dismissPreview(event.currentTarget, 'keyboard') }}
              onClick={() => { setPreviewTarget(undefined); persistViewport(); void open(node.sessionId) }}
              onKeyDown={event => { onNodeKeyDown(event, node.sessionId) }}
              onContextMenu={node.depth === 0 ? undefined : event => {
                event.preventDefault()
                requestDelete(node.sessionId)
              }}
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
      {activePreview !== undefined && <NodeReplyPreview
        key={activePreview.sessionId}
        target={activePreview}
        id={previewId}
        previews={replyPreviews}
        viewport={viewport}
        t={t}
      />}
      <span style={styles.visuallyHidden} aria-live="polite">{t('current.announcement', { question: activeLabel })}</span>
    </section>
  )
}

function NodeReplyPreview({ target, id, previews, viewport, t }: {
  readonly target: ReplyPreviewTarget
  readonly id: string
  readonly previews: ReplyPreviewCache
  readonly viewport: CanvasViewport | undefined
  readonly t: ThreadMapPaneProps['t']
}): ReactNode {
  const { anchor, sessionId } = target
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<CSSProperties>({ visibility: 'hidden' })
  const getRevision = useCallback(() => previews.revision(sessionId), [previews, sessionId])
  const revision = useSyncExternalStore(previews.subscribe, getRevision, getRevision)
  const [result, setResult] = useState<{
    revision: string | undefined
    reply?: { text: string | undefined }
  }>()

  useLayoutEffect(() => {
    const panel = ref.current?.parentElement?.getBoundingClientRect()
    if (panel === undefined) return
    const node = anchor.getBoundingClientRect()
    const width = Math.min(300, panel.width - 16)
    const left = Math.max(8, Math.min(node.left - panel.left, panel.width - width - 8))
    const placement = panel.bottom - node.bottom >= 140 || node.top - panel.top < 140
      ? { top: node.bottom - panel.top + 8 } : { bottom: panel.bottom - node.top + 8 }
    setPosition({ width, left, ...placement })
  }, [anchor, viewport])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const read = () => {
      void previews.load(sessionId, signal).then(text => {
        if (!signal.aborted) setResult({ revision, reply: { text } })
      }, () => {
        if (!signal.aborted) setResult({ revision })
      })
    }
    if (previews.get(sessionId) !== undefined) {
      read()
      return () => { controller.abort() }
    }
    const timer = window.setTimeout(read, 180)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [previews, revision, sessionId])

  const current = result?.revision === revision ? result : undefined
  const reply = previews.get(sessionId) ?? current?.reply
  const text = reply !== undefined ? reply.text ?? t('preview.empty')
    : current === undefined ? t('preview.loading') : t('preview.unavailable')
  return <div ref={ref} id={id} role="tooltip" aria-live="polite" style={{ ...styles.replyPreview, ...position }}>{text}</div>
}
