/** ThreadMap storage-domain declaration. */

import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { threadMapAggregateSchema, type ThreadMapAggregate, type ThreadMapId } from './types.ts'

/** Version-one ThreadMap domain: one atomic aggregate per logical map. */
export const threadMapDomainSpec = defineDomain({
  name: 'threadmap',
  version: 1,
  tables: {
    maps: domainTable<ThreadMapId, ThreadMapAggregate>(threadMapAggregateSchema),
  },
})
