/** ThreadMap storage-domain declaration. */
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain';
import { threadMapAggregateSchema } from "./types.js";
/** Version-one ThreadMap domain: one atomic aggregate per logical map. */
export const threadMapDomainSpec = defineDomain({
    name: 'threadmap',
    version: 1,
    tables: {
        maps: domainTable(threadMapAggregateSchema),
    },
});
//# sourceMappingURL=domain.js.map