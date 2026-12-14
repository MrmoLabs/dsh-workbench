import type { SessionEvent, SessionSeqCursor } from '@deepseek-ai/dsh-session/types'
import { describe, expect, it } from 'vitest'
import { readLatestReplyPreview } from '../src/reply-preview.ts'

const endTurn = (turn: number, kind = 'completed') => ({ type: 'turn/end', data: { turn, reason: { kind } } })
const message = (turn: number, text: string) => ({
  type: 'assistant/message', data: { turn, message: { content: [
    { type: 'reasoning', text: 'Private reasoning' },
    { type: 'tool-call', name: 'read', arguments: 'private arguments' },
    { type: 'text', text },
  ] } },
})
const eventLog = (...records: object[]) => records as readonly SessionEvent[]
const cursor = (events: readonly SessionEvent[]) => (events.length - 1) as SessionSeqCursor

describe('latest branch reply preview', () => {
  it('returns two sentences from the most recent completed answer, including across a page boundary', async () => {
    const events = eventLog(message(1, 'Earlier answer.'), endTurn(1), message(2, 'I will check.'),
      message(2, '这是最新答案。第二句保留。第三句省略。'),
      ...Array.from({ length: 70 }, () => ({ type: 'step/end' })), endTurn(2),
      message(3, 'Unfinished answer.'), endTurn(3, 'aborted'))
    const pages: [number, number][] = []
    const excerpt = await readLatestReplyPreview({
      cursor: cursor(events), inheritedEventCount: 2,
      get events(): readonly SessionEvent[] { throw new Error('Paged reading should not materialize the event array') },
      data: { readEvents: async (from, to) => { pages.push([from, to]); return events.slice(from, to) } },
    }, new AbortController().signal)
    expect(excerpt).toBe('这是最新答案。第二句保留。…')
    expect(pages).toEqual([[13, 77], [2, 13]])
  })

  it('returns no answer for a branch that only has inherited or failed turns', async () => {
    const events = eventLog(message(1, 'Parent answer.'), endTurn(1), endTurn(2, 'error'))
    const excerpt = await readLatestReplyPreview({ cursor: cursor(events), inheritedEventCount: 2, events }, new AbortController().signal)
    expect(excerpt).toBeUndefined()
  })

  it('stops reading after cancellation during a page read', async () => {
    const events = eventLog(message(1, 'Existing answer.'), endTurn(1))
    const controller = new AbortController()
    await expect(readLatestReplyPreview({
      cursor: cursor(events), inheritedEventCount: 0, events,
      data: { readEvents: async () => { controller.abort(); return events } },
    }, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  })
})
