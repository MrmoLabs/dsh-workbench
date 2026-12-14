/** ThreadMap storage-domain declaration. */
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain';
import { threadMapAggregateSchema } from "./types.js";
// Storage-domain uses parse() for table schemas. DSH releases can use different Zod minor versions.
const valueSchema = threadMapAggregateSchema;
/** Version-one ThreadMap domain: one atomic aggregate per logical map. */
export const threadMapDomainSpec = defineDomain({
    name: 'threadmap',
    version: 1,
    tables: {
        maps: domainTable(valueSchema),
    },
});
//# sourceMappingURL=domain.js.map