import React from 'react';
import threadMapRemote from 'dsh-threadmap/remote';
import { missingCompatibilityServices } from "./compat.js";
import { THREAD_MAP_ID, THREAD_MAP_KIND, threadMapDefinition } from "./definition.js";
import { en, zh } from "./locales.js";
import { selectedSessionId, ThreadMapClientModel } from "./model.js";
import { ThreadMapPane } from "./ThreadMapPane.js";
import { ThreadMapTitle } from "./ThreadMapTitle.js";
const NS = 'threadMap';
const EXPORT_RENDER_MODE_ATTRIBUTE = 'data-dsh-threadmap-export-open';
const NAVIGATION_MOTION_ATTRIBUTE = 'data-dsh-threadmap-navigation';
export const inject = [
    'slots', 'locale', 'remote', 'sessions', 'sidebarRight', 'sidebarRightTabs',
    'conversationSubmitTargets', 'uiWorkspace', 'workspaceSessionPresentation',
];
function valueOf(result) {
    if (!result.ok)
        throw new Error(result.error.message);
    return result.value;
}
function registerUi(ctx) {
    const missing = missingCompatibilityServices(ctx);
    if (missing.length > 0)
        throw new Error(`dsh-threadmap requires compatibility services: ${missing.join(', ')}`);
    const sessions = ctx.get('sessions');
    const remote = ctx.remote.threadMap;
    const model = new ThreadMapClientModel();
    const exportedSessions = new Set();
    const navigationTimers = new Set();
    let navigationMotionTimer;
    let navigationRevision = 0;
    // A ThreadMap node changes the active Session, so DSH mounts that Session's
    // sidebar store. The host normally treats the freshly mounted, already-open
    // panel as a user-triggered reveal and slides it in from the right. For map
    // navigation that is visual noise: the panel was already visible and should
    // read as one persistent canvas. Zero only the shared slow-motion token for
    // the short Session handoff window; ordinary sidebar open/close gestures keep
    // their native animation.
    const navigationMotionStyle = document.createElement('style');
    navigationMotionStyle.dataset.dshThreadMapNavigationMotion = '';
    navigationMotionStyle.textContent = `
html[${NAVIGATION_MOTION_ATTRIBUTE}] {
  --ds-transition-duration-slow: 0s;
}`;
    document.head.append(navigationMotionStyle);
    const suppressNavigationMotion = () => {
        document.documentElement.setAttribute(NAVIGATION_MOTION_ATTRIBUTE, '');
        if (navigationMotionTimer !== undefined)
            clearTimeout(navigationMotionTimer);
        navigationMotionTimer = setTimeout(() => {
            navigationMotionTimer = undefined;
            document.documentElement.removeAttribute(NAVIGATION_MOTION_ATTRIBUTE);
        }, 450);
    };
    ctx.effect(() => () => {
        if (navigationMotionTimer !== undefined)
            clearTimeout(navigationMotionTimer);
        navigationMotionStyle.remove();
        document.documentElement.removeAttribute(NAVIGATION_MOTION_ATTRIBUTE);
    }, 'thread-map: navigation motion');
    // Exported conversations can contain one very large inherited Markdown
    // answer. Limit layout and paint work to content near the viewport while
    // that freshly exported Session is open. The scope is deliberately narrow:
    // ordinary DSH conversations and ThreadMap nodes keep their native rendering.
    const exportRenderStyle = document.createElement('style');
    exportRenderStyle.dataset.dshThreadMapExportRender = '';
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
}`;
    document.head.append(exportRenderStyle);
    const syncExportRenderMode = () => {
        const current = selectedSessionId(sessions.list.getSnapshot());
        document.documentElement.toggleAttribute(EXPORT_RENDER_MODE_ATTRIBUTE, current !== undefined && exportedSessions.has(current));
    };
    const stopExportRenderMode = sessions.list.subscribe(syncExportRenderMode);
    ctx.effect(() => () => {
        stopExportRenderMode();
        exportRenderStyle.remove();
        document.documentElement.removeAttribute(EXPORT_RENDER_MODE_ATTRIBUTE);
    }, 'thread-map: exported conversation render mode');
    const openThreadMapSession = async (sessionId) => {
        const revision = ++navigationRevision;
        const alreadyCurrent = selectedSessionId(sessions.list.getSnapshot()) === sessionId;
        // Preserve the visible ThreadMap across the Session boundary. A target
        // Session may not have mounted its session-scoped sidebar store yet, so the
        // host retains this open and applies it synchronously when that store is
        // minted. The target's first painted frame is therefore already expanded;
        // there is no collapsed frame to flash before the old retry loop catches up.
        ctx.sidebarRight.prepareTabIn(sessionId, THREAD_MAP_KIND);
        if (!alreadyCurrent) {
            // DSH normally selects a Session before its history window is ready,
            // which briefly replaces the conversation with "loading history".
            // The concrete 0.1.5 Session supports the same idempotent open used by
            // the stage follower. Warm it first when available, then publish the
            // selection atomically. Keep the feature guarded for compatible hosts.
            const warmable = sessions.binding(sessionId)?.session;
            if (typeof warmable?.open === 'function')
                await warmable.open();
            if (revision !== navigationRevision)
                return;
            suppressNavigationMotion();
            React.startTransition(() => { ctx.uiWorkspace.openSession(sessionId); });
        }
    };
    ctx.effect(() => () => {
        for (const timer of navigationTimers)
            clearTimeout(timer);
        navigationTimers.clear();
    }, 'thread-map: navigation timers');
    const load = async (sessionId) => {
        const snapshot = valueOf(await remote.get({ sessionId }));
        if (snapshot !== undefined)
            model.update(snapshot);
        return snapshot;
    };
    const enable = async (rootSessionId) => {
        const value = valueOf(await remote.enable({ rootSessionId }));
        model.update(value.snapshot);
        return value;
    };
    const t = ctx.locale.bind(NS);
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'thread-map: dictionaries');
    ctx.effect(() => ctx.sidebarRightTabs.register(threadMapDefinition(t)), 'thread-map: tab type');
    ctx.effect(() => ctx.workspaceSessionPresentation.register(THREAD_MAP_ID, list => model.project(list)), 'thread-map: workspace projection');
    void remote.list().then(async (result) => {
        if (!result.ok)
            return;
        model.replace(result.value.maps);
        await sessions.refresh();
    });
    ctx.effect(() => ctx.conversationSubmitTargets.register(THREAD_MAP_ID, async (request) => {
        if (request.mode === 'steer')
            return undefined;
        const snapshot = model.get(request.sourceSessionId) ?? await load(request.sourceSessionId);
        if (snapshot === undefined)
            return undefined;
        const binding = sessions.binding(request.sourceSessionId);
        if (binding?.session.getSnapshot().blank === true
            && request.sourceSessionId !== snapshot.map.rootSessionId)
            return undefined;
        const forked = valueOf(await remote.fork({
            parentSessionId: request.sourceSessionId,
            question: request.text,
        }));
        model.update(forked.snapshot);
        await sessions.refresh();
        void openThreadMapSession(forked.childSessionId);
        return forked.childSessionId;
    }), 'thread-map: submit target');
    const paneInjected = () => ({
        model,
        load,
        enable,
        open: (sessionId) => openThreadMapSession(sessionId),
    });
    ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: THREAD_MAP_ID, locale: NS, inject: paneInjected }, ThreadMapPane)), 'thread-map: pane');
    ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: THREAD_MAP_ID }, ThreadMapTitle)), 'thread-map: title');
    function ExportBranchAction({ sessionId, seq, unavailable, t: translate, }) {
        const [state, setState] = React.useState('idle');
        const pending = React.useRef(false);
        const label = state === 'exporting'
            ? translate('exporting')
            : state === 'failed'
                ? translate('export.failed')
                : translate('export');
        const onExport = async () => {
            if (pending.current)
                return;
            pending.current = true;
            setState('exporting');
            try {
                const childSessionId = await sessions.fork({ sessionId, atSeq: seq, increaseTitle: true });
                exportedSessions.add(childSessionId);
                document.documentElement.setAttribute(EXPORT_RENDER_MODE_ATTRIBUTE, '');
                // Opening publishes a large inherited transcript synchronously. Move it
                // to a new task so the completed loading state can paint first.
                const timer = setTimeout(() => {
                    navigationTimers.delete(timer);
                    React.startTransition(() => { ctx.uiWorkspace.openSession(childSessionId); });
                }, 0);
                navigationTimers.add(timer);
            }
            catch {
                pending.current = false;
                setState('failed');
            }
        };
        return React.createElement('button', {
            type: 'button',
            disabled: unavailable || state === 'exporting',
            title: label,
            'aria-label': label,
            'aria-live': 'polite',
            onClick: () => { void onExport(); },
        }, label);
    }
    ctx.effect(() => ctx.slots.inject('conversation.chat.branch-action', () => ctx.slots.register({
        name: 'conversation.chat.branch-action',
        locale: NS,
        select: owner => model.get(owner.sessionId) === undefined ? null : {},
    }, ExportBranchAction)), 'thread-map: branch export');
}
export async function apply(ctx) {
    const disposeRemote = await ctx.remote.$mount(threadMapRemote);
    const ui = ctx.inject([
        'slots', 'locale', 'remote.threadMap', 'sessions', 'sidebarRight', 'sidebarRightTabs',
        'conversationSubmitTargets', 'uiWorkspace', 'workspaceSessionPresentation',
    ], registerUi);
    try {
        await ui;
    }
    catch (error) {
        await ui.dispose();
        await disposeRemote();
        throw error;
    }
    return async () => {
        await ui.dispose();
        await disposeRemote();
    };
}
//# sourceMappingURL=index.js.map