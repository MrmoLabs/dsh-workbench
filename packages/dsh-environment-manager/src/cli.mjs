#!/usr/bin/env node
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_HOST, DEFAULT_PORT } from './core/defaults.mjs'
import { createManagerServer } from './http/server.mjs'
import { ManagerStore } from './persistence/store.mjs'
import { EnvironmentManager } from './services/environment-manager.mjs'
import { JobManager } from './services/jobs.mjs'
import { OfficialSourceManager } from './services/official-source.mjs'
import { PluginSourceManager } from './services/plugin-source.mjs'
import { assertSupportedNodeVersion } from './core/runtime-version.mjs'

assertSupportedNodeVersion()

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const workspaceRoot = resolve(packageRoot, '..', '..')

function option(name, fallback) {
  const index = process.argv.indexOf(name)
  return index === -1 ? fallback : process.argv[index + 1]
}

const host = option('--host', process.env.DSH_ENV_MANAGER_HOST || DEFAULT_HOST)
const port = Number(option('--port', process.env.DSH_ENV_MANAGER_PORT || DEFAULT_PORT))
const dataRoot = resolve(option('--data-root', process.env.DSH_ENV_MANAGER_HOME || resolve(workspaceRoot, '.runtime', 'environment-manager')))

const store = new ManagerStore({ dataRoot, workspaceRoot })
await store.load()
const manager = new EnvironmentManager(store)
const officialSources = new OfficialSourceManager(store)
const pluginSources = new PluginSourceManager(store)
const jobs = new JobManager()
const application = createManagerServer({ store, manager, officialSources, pluginSources, jobs, host, port })
await application.listen()

console.log(`DSH 多实例工作台已启动：http://${host}:${port}`)
console.log(`管理数据：${dataRoot}`)

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await application.close()
    process.exit(0)
  })
}
