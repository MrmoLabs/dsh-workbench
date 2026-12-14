import React from 'react';
import { styles } from "./styles.js";
const SLOT = 'conversation.chat.text-interaction';
const ACTION = 'threadmap-quote-branch';
function selectedAnswer(chat) {
    const selection = document.getSelection();
    if (chat === undefined || selection === null || selection.isCollapsed)
        return;
    const rowOf = (node) => (node instanceof Element ? node : node?.parentElement)
        ?.closest('[data-chat-node-key]');
    const row = rowOf(selection.anchorNode);
    if (row === undefined || row === null || row !== rowOf(selection.focusNode))
        return;
    const node = chat.nodes.get(row.dataset.chatNodeKey ?? '');
    if (node?.kind !== 'assistant-step' || node.location.turn === undefined)
        return;
    const { turn, end } = node.location.turn;
    if (end !== undefined)
        return { turn, atSeq: end.seq };
}
export function registerQuoteBranch(ctx, t, hasMember) {
    const conversation = ctx.get('uiConversation');
    if (conversation?.interactions === undefined)
        return;
    const slots = ctx.slots;
    const answer = (id) => selectedAnswer(conversation.binding(id).target('chat').getSnapshot());
    function QuoteBranchAction(props) {
        const sessionId = props.useSession(state => state.sessionId);
        // The native surface continues to own the selected text and menu lifetime.
        const source = answer(sessionId);
        if (source === undefined)
            return null;
        const label = t('branch.quote');
        const insertQuote = (branch) => {
            const text = props.readText();
            if (text === null)
                return;
            if (!props.inputActions.insertQuote(text, branch ? {
                label,
                title: t('branch.quote.source', { turn: source.turn }),
                body: text,
                forkSource: { sessionId, atSeq: source.atSeq },
            } : undefined))
                return;
            props.clearSelection();
            props.dismiss();
        };
        const button = (text, branch) => React.createElement('button', {
            type: 'button', style: styles.button,
            onPointerDown: (event) => { event.preventDefault(); },
            onClick: () => { insertQuote(branch); },
        }, text);
        return React.createElement('div', { style: { display: 'flex', gap: 4 } }, button(t('branch.quote.plain'), false), button(label, true));
    }
    ctx.effect(() => slots.inject(SLOT, () => slots.register({ name: SLOT, key: ACTION }, QuoteBranchAction)), 'thread-map: quote branch action');
    const interactions = conversation.interactions;
    ctx.effect(() => interactions.register({
        id: ACTION,
        priority: 1,
        onInteraction(request) {
            if (request.trigger !== 'selection' || !hasMember(request.sessionId) || request.readText() === null
                || answer(request.sessionId) === undefined)
                return;
            request.open();
        },
    }), 'thread-map: quote branch gesture');
}
//# sourceMappingURL=quote-branch.js.map