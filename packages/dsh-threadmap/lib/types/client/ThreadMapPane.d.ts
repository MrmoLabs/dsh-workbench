import { type ComponentType, type ReactNode } from 'react';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { ThreadMapDeleteBranchRequest, ThreadMapEnableValue, ThreadMapSnapshot } from '../types.ts';
import { type ThreadMapClientModel } from './model.ts';
import type { ReplyPreviewCache } from './reply-preview-cache.ts';
export interface ThreadMapPaneInjected {
    readonly model: ThreadMapClientModel;
    readonly load: (sessionId: SessionId, signal?: AbortSignal) => Promise<ThreadMapSnapshot | undefined>;
    readonly replyPreviews: ReplyPreviewCache;
    readonly enable: (sessionId: SessionId) => Promise<ThreadMapEnableValue>;
    readonly open: (sessionId: SessionId) => Promise<void>;
    readonly deleteBranch: (request: ThreadMapDeleteBranchRequest) => Promise<void>;
    readonly restoreBranch: (sessionId: SessionId) => Promise<void>;
    readonly ExportAction?: ComponentType<{
        sessionId: SessionId;
    }> | undefined;
}
export type ThreadMapPaneProps = PropsRuntime<'sidebar.right.pane.tab'> & PropsLocale<'threadMap'> & ThreadMapPaneInjected;
export declare function ThreadMapPane(props: ThreadMapPaneProps): ReactNode;
//# sourceMappingURL=ThreadMapPane.d.ts.map