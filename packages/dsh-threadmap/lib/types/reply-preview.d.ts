import type { SessionEvent, SessionLogOffset, SessionSeqCursor } from '@deepseek-ai/dsh-session/types';
interface PreviewObservation {
    readonly inheritedEventCount: number;
    readonly cursor: SessionSeqCursor;
    readonly events: readonly SessionEvent[];
    readonly data?: {
        readEvents(from: SessionLogOffset, to: SessionLogOffset): Promise<readonly SessionEvent[]>;
    };
}
/** Read backward from the branch tip and stop at the latest completed reply with visible text. */
export declare function readLatestReplyPreview(source: PreviewObservation, signal: AbortSignal): Promise<string | undefined>;
export {};
//# sourceMappingURL=reply-preview.d.ts.map