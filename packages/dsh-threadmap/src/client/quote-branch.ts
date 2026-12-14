import React from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { TranslateNS } from '@deepseek-ai/dsh-client-locale/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { ForkQuoteSource } from './compat.ts'
import { styles } from './styles.ts'

type Interaction = {
  sessionId: SessionId
  trigger: string
  readText(): string | null
  open(): void
}

type ChatView = {
  nodes: { get(key: string): {
    kind: string
    location: { turn?: { turn: number; end?: { seq: number } } }
  } | undefined }
}

type QuoteSummary = { label: string; title: string; body: string; forkSource: ForkQuoteSource }

type ActionProps = {
  useSession<T>(select: (state: { sessionId: SessionId }) => T): T
  inputActions: { insertQuote(text: string, summary?: QuoteSummary): boolean }
  readText(): string | null
  clearSelection(): void
  dismiss(): void
}

const SLOT = 'conversation.chat.text-interaction'
const ACTION = 'threadmap-quote-branch'

function selectedAnswer(chat: ChatView | undefined): { turn: number; atSeq: number } | undefined {
  const selection = document.getSelection()
  if (chat === undefined || selection === null || selection.isCollapsed) return
  const rowOf = (node: Node | null) => (node instanceof Element ? node : node?.parentElement)
    ?.closest<HTMLElement>('[data-chat-node-key]')
  const row = rowOf(selection.anchorNode)
  if (row === undefined || row === null || row !== rowOf(selection.focusNode)) return
  const node = chat.nodes.get(row.dataset.chatNodeKey ?? '')
  if (node?.kind !== 'assistant-step' || node.location.turn === undefined) return
  const { turn, end } = node.location.turn
  if (end !== undefined) return { turn, atSeq: end.seq }
}

export function registerQuoteBranch(ctx: Context, t: TranslateNS<'threadMap'>, hasMember: (id: SessionId) => boolean): void {
  const conversation = ctx.get('uiConversation') as {
    interactions?: { register(definition: { id: string; priority: number; onInteraction(request: Interaction): void }): () => void }
    binding(id: SessionId): { target(key: 'chat'): { getSnapshot(): ChatView | undefined } }
  } | undefined
  if (conversation?.interactions === undefined) return
  const slots = ctx.slots as {
    inject(name: string, install: () => () => void): () => void
    register(options: { name: string; key: string }, action: (props: ActionProps) => React.ReactNode): () => void
  }
  const answer = (id: SessionId) => selectedAnswer(conversation.binding(id).target('chat').getSnapshot())

  function QuoteBranchAction(props: ActionProps): React.ReactNode {
    const sessionId = props.useSession(state => state.sessionId)
    // The native surface continues to own the selected text and menu lifetime.
    const source = answer(sessionId)
    if (source === undefined) return null
    const label = t('branch.quote')
    const insertQuote = (branch: boolean): void => {
      const text = props.readText()
      if (text === null) return
      if (!props.inputActions.insertQuote(text, branch ? {
        label,
        title: t('branch.quote.source', { turn: source.turn }),
        body: text,
        forkSource: { sessionId, atSeq: source.atSeq },
      } : undefined)) return
      props.clearSelection()
      props.dismiss()
    }
    const button = (text: string, branch: boolean) => React.createElement('button', {
      type: 'button', style: styles.button,
      onPointerDown: (event: React.PointerEvent) => { event.preventDefault() },
      onClick: () => { insertQuote(branch) },
    }, text)
    return React.createElement('div', { style: { display: 'flex', gap: 4 } },
      button(t('branch.quote.plain'), false), button(label, true))
  }

  ctx.effect(() => slots.inject(SLOT, () => slots.register({ name: SLOT, key: ACTION }, QuoteBranchAction)),
    'thread-map: quote branch action')
  const interactions = conversation.interactions
  ctx.effect(() => interactions.register({
    id: ACTION,
    priority: 1,
    onInteraction(request) {
      if (request.trigger !== 'selection' || !hasMember(request.sessionId) || request.readText() === null
        || answer(request.sessionId) === undefined) return
      request.open()
    },
  }), 'thread-map: quote branch gesture')
}
