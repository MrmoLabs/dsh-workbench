import { type ReactNode } from 'react';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { ThreadMapEnableValue, ThreadMapSnapshot } from '../types.ts';
import { type ThreadMapClientModel } from './model.ts';
export interface ThreadMapPaneInjected {
    readonly model: ThreadMapClientModel;
    readonly load: (sessionId: SessionId) => Promise<ThreadMapSnapshot | undefined>;
    readonly enable: (sessionId: SessionId) => Promise<ThreadMapEnableValue>;
    readonly open: (sessionId: SessionId) => Promise<void>;
}
export type ThreadMapPaneProps = PropsRuntime<'sidebar.right.pane.tab'> & PropsLocale<'threadMap'> & ThreadMapPaneInjected;
export declare function ThreadMapPane({ sessionId, model, load, enable, open, t }: ThreadMapPaneProps): ReactNode;
//# sourceMappingURL=ThreadMapPane.d.ts.map