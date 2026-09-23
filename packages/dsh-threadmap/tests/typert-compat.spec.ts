import { describe, expect, it } from 'vitest'
import { TYPERT } from '../lib/typert.host.js'
import { TYPERT_REMOTE } from '../lib/typert.remote-client.js'

interface StrictCodec {
  readonly mode: 'strict'
  readonly schema: { parse(value: unknown): unknown }
  readonly create: () => { parse(value: unknown): unknown }
}

interface Descriptor {
  readonly parameters: readonly { readonly codec: StrictCodec }[]
  readonly result: StrictCodec
}

function strictCodecs(descriptors: readonly Descriptor[]): StrictCodec[] {
  return descriptors.flatMap(descriptor => [
    ...descriptor.parameters.map(parameter => parameter.codec),
    descriptor.result,
  ])
}

describe('Typert cross-version artifacts', () => {
  it('publishes eager schemas for alpha.1 and lazy factories for alpha.2', () => {
    const host = TYPERT as { readonly invocations: readonly Descriptor[] }
    const remote = TYPERT_REMOTE as { readonly descriptors: readonly Descriptor[] }

    for (const codec of [...strictCodecs(host.invocations), ...strictCodecs(remote.descriptors)]) {
      expect(codec.mode).toBe('strict')
      expect(typeof codec.schema?.parse).toBe('function')
      expect(typeof codec.create).toBe('function')
      expect(codec.create()).toBe(codec.schema)
    }
  })
})
