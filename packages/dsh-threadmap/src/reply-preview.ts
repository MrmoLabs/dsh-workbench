import type { SessionEvent, SessionLogOffset, SessionSeqCursor } from '@deepseek-ai/dsh-session/types'

interface PreviewObservation {
  readonly inheritedEventCount: number
  readonly cursor: SessionSeqCursor
  readonly events: readonly SessionEvent[]
  // Older DSH observations expose only the materialized event array.
  readonly data?: {
    readEvents(from: SessionLogOffset, to: SessionLogOffset): Promise<readonly SessionEvent[]>
  }
}

const pageSize = 64
const previewLimit = 240
const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' })

function shortExcerpt(text: string): string {
  const leading = text.slice(0, previewLimit + 1)
  let end = 0
  let count = 0
  for (const { index, segment } of sentences.segment(leading)) {
    end = index + segment.trimEnd().length
    if (++count === 2) break
  }
  const excerpt = leading.slice(0, Math.min(end, previewLimit)).replace(/[\uD800-\uDBFF]$/u, '').trimEnd()
  return text.slice(excerpt.length).trim() === '' ? excerpt : `${excerpt}…`
}

/** Read backward from the branch tip and stop at the latest completed reply with visible text. */
export async function readLatestReplyPreview(source: PreviewObservation, signal: AbortSignal): Promise<string | undefined> {
  const start = source.inheritedEventCount
  let completedTurn: number | undefined
  for (let end = source.cursor + 1; end > start;) {
    signal.throwIfAborted()
    const from = Math.max(start, end - pageSize)
    const events = source.data === undefined ? source.events.slice(from, end)
      : await source.data.readEvents(from as SessionLogOffset, end as SessionLogOffset)
    signal.throwIfAborted()
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i]!
      if (event.type === 'turn/end') {
        const { turn, reason } = event.data
        completedTurn = reason.kind === 'completed' || reason.kind === 'max-tokens' ? turn : undefined
      } else if (event.type === 'assistant/message' && event.data.turn === completedTurn && !event.data.interrupted) {
        const text = event.data.message.content.flatMap(block => block.type === 'text' && block.text.trim() !== ''
          ? [block.text.trim()] : []).join('\n')
        if (text !== '') return shortExcerpt(text)
      }
    }
    end = from
  }
}
