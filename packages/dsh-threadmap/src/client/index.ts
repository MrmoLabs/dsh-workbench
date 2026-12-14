import React from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { ClientRemote } from '@deepseek-ai/dsh-api-gateway/client'
import type { ISessions } from '@deepseek-ai/dsh-api-session-controller/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import threadMapRemote from 'dsh-threadmap/remote'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-chat/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import { visibleThreadMapAncestor } from '../branches.ts'
import type {
  ThreadMapDeleteBranchRequest,
  ThreadMapEnableValue,
  ThreadMapEnableRequest,
  ThreadMapGetRequest,
  ThreadMapSnapshot,
} from '../types.ts'
import { missingCompatibilityServices, type SessionPresentation, type SubmitTargets } from './compat.ts'
import { THREAD_MAP_ID, THREAD_MAP_KIND, threadMapDefinition } from './definition.ts'
import { en, zh } from './locales.ts'
import { selectedSessionId, ThreadMapClientModel } from './model.ts'
import { ThreadMapPane } from './ThreadMapPane.tsx'
import { ThreadMapTitle } from './ThreadMapTitle.tsx'
import { registerQuoteBranch } from './quote-branch.ts'
import { ReplyPreviewCache } from './reply-preview-cache.ts'

interface WarmableSession {
  open?: () => Promise<void>
}

const NS = 'threadMap'
const EXPORT_RENDER_MODE_ATTRIBUTE = 'data-dsh-threadmap-export-open'
const NAVIGATION_MOTION_ATTRIBUTE = 'data-dsh-threadmap-navigation'
export const inject = [
  'slots', 'locale', 'remote', 'sessions', 'sidebarRight', 'sidebarRightTabs',
  'conversationSubmitTargets', 'uiConversation', 'uiWorkspace', 'workspaceSessionPresentation',
]

function valueOf<T>(result: RemoteResult<T>): T {
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}

function registerUi(ctx: Context): void {
  const missing = missingCompatibilityServices(ctx)
  if (missing.length > 0) throw new Error(`dsh-threadmap requires compatibility services: ${missing.join(', ')}`)

  const sessions = ctx.get('sessions') as ISessions
  const remote = (ctx.remote as ClientRemote).threadMap
  const model = new ThreadMapClientModel()
  const presentation = ctx.get('workspaceSessionPresentation') as SessionPresentation
  const submitTargets = ctx.get('conversationSubmitTargets') as SubmitTargets
  const usesModernHost = presentation.invalidate !== undefined
  const exportedSessions = new Set<SessionId>()
  const unacceptedBranches = new Map<SessionId, {
    readonly text: string
    readonly atSeq: number | undefined
    readonly child: SessionId
  }>()
  const navigationTimers = new Set<ReturnType<typeof setTimeout>>()
  let navigationMotionTimer: ReturnType<typeof setTimeout> | undefined
  let navigationRevision = 0

  // A ThreadMap node changes the active Session, so DSH mounts that Session's
  // sidebar store. The host normally treats the freshly mounted, already-open
  // panel as a user-triggered reveal and slides it in from the right. For map
  // navigation that is visual noise: the panel was already visible and should
  // read as one persistent canvas. Zero only the shared slow-motion token for
  // the short Session handoff window; ordinary sidebar open/close gestures keep
  // their native animation.
  const navigationMotionStyle = document.createElement('style')
  navigationMotionStyle.dataset.dshThreadMapNavigationMotion = ''
  navigationMotionStyle.textContent = `
html[${NAVIGATION_MOTION_ATTRIBUTE}] {
  --ds-transition-duration-slow: 0s;
}`
  document.head.append(navigationMotionStyle)
  const suppressNavigationMotion = (): void => {
    document.documentElement.setAttribute(NAVIGATION_MOTION_ATTRIBUTE, '')
    if (navigationMotionTimer !== undefined) clearTimeout(navigationMotionTimer)
    navigationMotionTimer = setTimeout(() => {
      navigationMotionTimer = undefined
      document.documentElement.removeAttribute(NAVIGATION_MOTION_ATTRIBUTE)
    }, 450)
  }
  ctx.effect(() => () => {
    if (navigationMotionTimer !== undefined) clearTimeout(navigationMotionTimer)
    navigationMotionStyle.remove()
    document.documentElement.removeAttribute(NAVIGATION_MOTION_ATTRIBUTE)
  }, 'thread-map: navigation motion')

  // Exported conversations can contain one very large inherited Markdown
  // answer. Limit layout and paint work to content near the viewport while
  // that freshly exported Session is open. The scope is deliberately narrow:
  // ordinary DSH conversations and ThreadMap nodes keep their native rendering.
  const exportRenderStyle = document.createElement('style')
  exportRenderStyle.dataset.dshThreadMapExportRender = ''
  exportRenderStyle.textContent = `
html[${EXPORT_RENDER_MODE_ATTRIBUTE}] [data-chat-flow] > [data-chat-flow-key] {
  content-visibility: auto;
  contain-intrinsic-block-size: auto 120px;
}
html[${EXPORT_RENDER_MODE_ATTRIBUTE}] [data-chat-flow-kind="assistant-step"] :where(
  p, ul, ol, pre, table, blockquote, h1, h2, h3, h4, h5, h6, hr
) {
  content-visibility: auto;
  contain-intrinsic-block-size: auto 96px;
}
html[${EXPORT_RENDER_MODE_ATTRIBUTE}] [data-chat-flow-kind="assistant-step"] :where(table, ul, ol) {
  contain-intrinsic-block-size: auto 220px;
}`
  document.head.append(exportRenderStyle)
  const syncExportRenderMode = (): void => {
    const current = selectedSessionId(sessions.list.getSnapshot())
    document.documentElement.toggleAttribute(
      EXPORT_RENDER_MODE_ATTRIBUTE,
      current !== undefined && exportedSessions.has(current),
    )
  }
  const stopExportRenderMode = sessions.list.subscribe(syncExportRenderMode)
  ctx.effect(() => () => {
    stopExportRenderMode()
    exportRenderStyle.remove()
    document.documentElement.removeAttribute(EXPORT_RENDER_MODE_ATTRIBUTE)
  }, 'thread-map: exported conversation render mode')
  const openThreadMapSession = async (sessionId: ThreadMapGetRequest['sessionId']): Promise<void> => {
    const revision = ++navigationRevision
    const alreadyCurrent = selectedSessionId(sessions.list.getSnapshot()) === sessionId

    // Preserve the visible ThreadMap across the Session boundary. A target
    // Session may not have mounted its session-scoped sidebar store yet, so the
    // host retains this open and applies it synchronously when that store is
    // minted. The target's first painted frame is therefore already expanded;
    // there is no collapsed frame to flash before the old retry loop catches up.
    if ('prepareTabIn' in ctx.sidebarRight && typeof ctx.sidebarRight.prepareTabIn === 'function') {
      ctx.sidebarRight.prepareTabIn(sessionId, THREAD_MAP_KIND)
    }

    if (!alreadyCurrent) {
      // DSH normally selects a Session before its history window is ready,
      // which briefly replaces the conversation with "loading history".
      // The concrete 0.1.5 Session supports the same idempotent open used by
      // the stage follower. Warm it first when available, then publish the
      // selection atomically. Keep the feature guarded for compatible hosts.
      const warmable = sessions.binding(sessionId)?.session as WarmableSession | undefined
      if (typeof warmable?.open === 'function') await warmable.open()
      if (revision !== navigationRevision) return
      suppressNavigationMotion()
      React.startTransition(() => { ctx.uiWorkspace.openSession(sessionId) })
    }
    if (usesModernHost) {
      // Let the official tab seat adopt the newly selected Session first.
      const reveal = (frames: number): void => {
        if (revision !== navigationRevision) return
        if (selectedSessionId(sessions.list.getSnapshot()) === sessionId) {
          try {
            ctx.sidebarRight.openTab(THREAD_MAP_KIND)
            return
          } catch (error) {
            if (frames === 0) {
              console.warn('ThreadMap could not open its tab', error)
              return
            }
          }
        }
        if (frames === 0) return
        const timer = setTimeout(() => {
          navigationTimers.delete(timer)
          reveal(frames - 1)
        }, 16)
        navigationTimers.add(timer)
      }
      reveal(30)
    }
  }
  ctx.effect(() => () => {
    for (const timer of navigationTimers) clearTimeout(timer)
    navigationTimers.clear()
  }, 'thread-map: navigation timers')
  const load = async (sessionId: ThreadMapGetRequest['sessionId'], signal?: AbortSignal): Promise<ThreadMapSnapshot | undefined> => {
    signal?.throwIfAborted()
    let snapshot: ThreadMapSnapshot | undefined
    if (signal === undefined) {
      snapshot = valueOf(await remote.get({ sessionId }))
    } else {
      for await (const item of remote.readGraph({ sessionId }, signal)) snapshot = item.snapshot
    }
    signal?.throwIfAborted()
    if (snapshot !== undefined) model.update(snapshot)
    return snapshot
  }
  const replyPreviews = new ReplyPreviewCache(sessions.list, async (sessionId, signal) => {
    let excerpt: string | undefined
    for await (const item of remote.readReplyPreview({ sessionId }, signal)) excerpt = item.excerpt
    signal.throwIfAborted()
    return excerpt
  })
  ctx.effect(() => replyPreviews.subscribe(() => replyPreviews.prune()), 'thread-map: reply preview cache')
  const enable = async (rootSessionId: ThreadMapEnableRequest['rootSessionId']): Promise<ThreadMapEnableValue> => {
    const value = valueOf(await remote.enable({ rootSessionId }))
    model.update(value.snapshot)
    return value
  }

  const deleteBranch = async (request: ThreadMapDeleteBranchRequest): Promise<void> => {
    const snapshot = valueOf(await remote.deleteBranch(request))
    model.update(snapshot)
    for (const [source, pending] of unacceptedBranches) {
      const current = model.get(pending.child)
      if (current?.map.id === snapshot.map.id && visibleThreadMapAncestor(current, pending.child) !== pending.child) {
        unacceptedBranches.delete(source)
      }
    }
    const selected = selectedSessionId(sessions.list.getSnapshot())
    if (selected === undefined) return
    const current = model.get(selected)
    if (current?.map.id !== snapshot.map.id) return
    const fallback = visibleThreadMapAncestor(current, selected)
    if (fallback !== selected) {
      void openThreadMapSession(fallback).catch(error => {
        console.warn('ThreadMap could not open the parent of a deleted branch', error)
      })
    }
  }

  const restoreBranch = async (sessionId: SessionId): Promise<void> => {
    model.update(valueOf(await remote.restoreBranch({ sessionId })))
  }

  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'thread-map: dictionaries')
  if (submitTargets.supportsQuoteFork === true) {
    registerQuoteBranch(ctx, t, id => model.rootFor(id) !== undefined)
  }
  ctx.effect(() => ctx.sidebarRightTabs.register(threadMapDefinition(t)), 'thread-map: tab type')
  ctx.effect(() => presentation.register(
    THREAD_MAP_ID,
    list => model.project(list, usesModernHost),
  ), 'thread-map: workspace projection')
  if (usesModernHost) {
    ctx.effect(() => model.subscribe(() => presentation.invalidate?.()), 'thread-map: projection updates')
  }

  const indexReady = (async (): Promise<void> => {
    try {
      model.mergeMembershipIndex(valueOf(await remote.membershipIndex()))
      if (!usesModernHost) await sessions.refresh()
    } catch (error) {
      console.warn('ThreadMap could not load the membership index', error)
    }
  })()

  ctx.effect(() => submitTargets.register(THREAD_MAP_ID, async (request) => {
    const sources = new Set(request.quotes?.flatMap(({ summary }) => summary?.forkSource?.sessionId === request.sourceSessionId
      ? [summary.forkSource.atSeq] : []))
    if (sources.size > 1) throw new Error(t('branch.quote.conflict'))
    const atSeq = [...sources][0]
    if (request.mode === 'steer' && atSeq === undefined) return undefined
    if (model.rootFor(request.sourceSessionId) === undefined) await indexReady
    // Another window may have added a membership after the startup index arrived.
    const root = model.rootFor(request.sourceSessionId) ?? (await load(request.sourceSessionId))?.map.rootSessionId
    if (root === undefined) return undefined
    const snapshot = model.get(request.sourceSessionId)
    if (snapshot !== undefined && visibleThreadMapAncestor(snapshot, request.sourceSessionId) !== request.sourceSessionId) {
      throw new Error(t('branch.deleted'))
    }
    const binding = sessions.binding(request.sourceSessionId)
    if (atSeq === undefined && binding?.session.getSnapshot().blank === true
      && request.sourceSessionId !== root) return undefined
    const previous = unacceptedBranches.get(request.sourceSessionId)
    let pending = previous?.text === request.text && previous.atSeq === atSeq ? previous : undefined
    if (pending === undefined) {
      const forked = valueOf(await remote.fork({
        parentSessionId: request.sourceSessionId,
        question: request.text,
        ...(atSeq === undefined ? {} : { atSeq }),
      }))
      pending = { text: request.text, atSeq, child: forked.childSessionId }
      if (request.afterAccepted !== undefined) unacceptedBranches.set(request.sourceSessionId, pending)
      model.update(forked.snapshot)
    }
    const child = pending.child
    await sessions.refresh()
    const openTarget = (): void => {
      if (unacceptedBranches.get(request.sourceSessionId) === pending) unacceptedBranches.delete(request.sourceSessionId)
      if (selectedSessionId(sessions.list.getSnapshot()) === request.sourceSessionId) {
        void openThreadMapSession(child).catch(error => {
          console.warn('ThreadMap could not open the new branch', error)
        })
      }
    }
    if (request.afterAccepted !== undefined) {
      request.afterAccepted(openTarget)
    } else {
      openTarget()
    }
    return child
  }), 'thread-map: submit target')

  const paneInjected = () => ({
    model,
    load,
    replyPreviews,
    enable,
    deleteBranch,
    restoreBranch,
    open: openThreadMapSession,
    ...(usesModernHost ? { ExportAction: ExportFromPane } : {}),
  })
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register(
    { name: 'sidebar.right.pane.tab', key: THREAD_MAP_ID, locale: NS, inject: paneInjected },
    ThreadMapPane,
  )), 'thread-map: pane')
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register(
    { name: 'sidebar.right.pane.tab.title', key: THREAD_MAP_ID },
    ThreadMapTitle,
  )), 'thread-map: title')

  function ExportBranchAction({
    sessionId, seq, unavailable, t: translate,
  }: {
    sessionId: SessionId
    seq?: number
    unavailable: boolean
    t: (key: 'export' | 'exporting' | 'export.failed') => string
  }): React.ReactNode {
    const [state, setState] = React.useState<'idle' | 'exporting' | 'failed'>('idle')
    const pending = React.useRef(false)
    const label = state === 'exporting'
      ? translate('exporting')
      : state === 'failed'
        ? translate('export.failed')
        : translate('export')

    const onExport = async (): Promise<void> => {
      if (pending.current) return
      pending.current = true
      setState('exporting')
      try {
        const childSessionId = await sessions.fork({
          sessionId,
          ...(seq === undefined ? {} : { atSeq: seq }),
          increaseTitle: true,
        })
        exportedSessions.add(childSessionId)
        document.documentElement.setAttribute(EXPORT_RENDER_MODE_ATTRIBUTE, '')
        // Opening publishes a large inherited transcript synchronously. Move it
        // to a new task so the completed loading state can paint first.
        const timer = setTimeout(() => {
          navigationTimers.delete(timer)
          React.startTransition(() => { ctx.uiWorkspace.openSession(childSessionId) })
        }, 0)
        navigationTimers.add(timer)
      } catch {
        pending.current = false
        setState('failed')
      }
    }

    return React.createElement('button', {
      type: 'button',
      disabled: unavailable || state === 'exporting',
      title: label,
      'aria-label': label,
      'aria-live': 'polite',
      onClick: () => { void onExport() },
    }, label)
  }

  function ExportFromPane({ sessionId }: { sessionId: SessionId }): React.ReactNode {
    const session = sessions.binding(sessionId)?.session
    const canExport = React.useSyncExternalStore(
      listener => session?.subscribe(listener) ?? (() => {}),
      () => {
        const state = session?.getSnapshot()
        return state !== undefined && !state.blank && !state.running
      },
    )
    return React.createElement(ExportBranchAction, { sessionId, unavailable: !canExport, t })
  }

  if (!usesModernHost) {
    const legacySlots = ctx.slots as {
      inject(name: string, install: () => () => void): () => void
      register(
        options: { name: string; locale: string; select(owner: { sessionId: SessionId }): object | null },
        component: typeof ExportBranchAction,
      ): () => void
    }
    ctx.effect(() => legacySlots.inject('conversation.chat.branch-action', () => legacySlots.register({
      name: 'conversation.chat.branch-action',
      locale: NS,
      select: owner => model.rootFor(owner.sessionId) === undefined ? null : {},
    }, ExportBranchAction)), 'thread-map: branch export')
  }

}

export async function apply(ctx: Context): Promise<() => Promise<void>> {
  const disposeRemote = await ctx.remote.$mount(threadMapRemote)
  const ui = ctx.inject([
    'slots', 'locale', 'remote.threadMap', 'sessions', 'sidebarRight', 'sidebarRightTabs',
    'conversationSubmitTargets', 'uiConversation', 'uiWorkspace', 'workspaceSessionPresentation',
  ], registerUi)
  try {
    await ui
  } catch (error) {
    await ui.dispose()
    await disposeRemote()
    throw error
  }
  return async () => {
    await ui.dispose()
    await disposeRemote()
  }
}
