import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { managerAddress, probeManager } from '../packages/dsh-environment-manager/src/launcher.mjs'

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const address = managerAddress(args)
const existing = await probeManager(address)

function openBrowser() {
  const browser = spawn('cmd.exe', ['/d', '/c', 'start', '', address.url], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  browser.once('error', (error) => {
    console.error(`[DSH Workbench] Could not open a browser automatically: ${error.message}`)
    console.error(`[DSH Workbench] Open this address manually: ${address.url}`)
  })
  browser.unref()
}

if (existing.isManager) {
  console.log(`[DSH Workbench] The manager is already running at ${address.url}`)
  openBrowser()
} else if (existing.occupied) {
  console.error(`[DSH Workbench] ${address.host}:${address.port} is occupied by another HTTP service.`)
  console.error('[DSH Workbench] Choose another port, for example: start-manager.cmd --port 3092')
  process.exitCode = 1
} else {
  try {
    await import(new URL('../packages/dsh-environment-manager/src/cli.mjs', import.meta.url))
    openBrowser()
  } catch (error) {
    if (error?.code === 'EADDRINUSE') {
      console.error(`[DSH Workbench] ${address.host}:${address.port} became occupied before startup.`)
      console.error('[DSH Workbench] Choose another port, for example: start-manager.cmd --port 3092')
    } else {
      console.error('[DSH Workbench] Startup failed:', error)
    }
    process.exitCode = 1
  }
}
