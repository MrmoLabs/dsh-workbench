/** ThreadMap storage-domain declaration. */

import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { threadMapAggregateSchema, type ThreadMapAggregate, type ThreadMapId } from './types.ts'

type StorageSchema = Parameters<typeof domainTable<ThreadMapId, ThreadMapAggregate>>[0]

// Storage-domain uses parse() for table schemas. DSH releases can use different Zod minor versions.
const valueSchema: { parse(value: unknown): ThreadMapAggregate } = threadMapAggregateSchema

/** Version-one ThreadMap domain: one atomic aggregate per logical map. */
export const threadMapDomainSpec = defineDomain({
  name: 'threadmap',
  version: 1,
  tables: {
    maps: domainTable<ThreadMapId, ThreadMapAggregate>(valueSchema as StorageSchema),
  },
})
