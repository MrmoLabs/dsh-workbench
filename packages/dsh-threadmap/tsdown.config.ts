import { defineConfig } from '../../.reference/deepseek-harness/node_modules/tsdown/dist/index.mjs'

const PACKAGE_ID = 'dsh-threadmap'
const nodeExternal = /^(?:@deepseek-ai\/|react(?:\/|$)|zod(?:\/|$))/
const clientExternal = /^(?:@deepseek-ai\/|react(?:\/|$))/

export default defineConfig([
  {
    name: PACKAGE_ID,
    entry: ['lib/types/index.js'],
    outDir: 'lib',
    format: ['esm'],
    platform: 'node',
    target: 'es2024',
    fixedExtension: false,
    clean: false,
    dts: false,
    deps: { neverBundle: nodeExternal },
  },
  {
    name: `${PACKAGE_ID}/client`,
    entry: { client: 'lib/types/client/index.js' },
    outDir: 'lib',
    format: 'cjs',
    platform: 'browser',
    target: 'es2024',
    fixedExtension: false,
    clean: false,
    dts: false,
    sourcemap: true,
    deps: {
      alwaysBundle: [/^zod(?:\/|$)/],
      neverBundle: clientExternal,
    },
    outputOptions: {
      entryFileNames: 'client.js',
      sourcemapExcludeSources: false,
      banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(PACKAGE_ID)}, factory: (require) => {`,
      footer: 'return module.exports; } });',
      intro: 'var module = { exports: {} }; var exports = module.exports;',
    },
  },
])
