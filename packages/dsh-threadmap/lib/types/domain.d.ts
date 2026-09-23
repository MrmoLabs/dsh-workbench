/** ThreadMap storage-domain declaration. */
import { type ThreadMapId } from './types.ts';
/** Version-one ThreadMap domain: one atomic aggregate per logical map. */
export declare const threadMapDomainSpec: {
    name: string;
    version: number;
    tables: {
        maps: import("@deepseek-ai/dsh-storage-domain").DomainTableSpec<ThreadMapId, {
            map: {
                id: ThreadMapId;
                rootSessionId: import("@deepseek-ai/dsh-session").SessionId;
                createdAt: string;
                deletedAt?: string | undefined;
            };
            members: {
                mapId: ThreadMapId;
                sessionId: import("@deepseek-ai/dsh-session").SessionId;
                question: string;
                parentSessionId?: import("@deepseek-ai/dsh-session").SessionId | undefined;
                turnEndSeq?: number | undefined;
                deletedAt?: string | undefined;
            }[];
            revision: number;
        }>;
    };
};
//# sourceMappingURL=domain.d.ts.map