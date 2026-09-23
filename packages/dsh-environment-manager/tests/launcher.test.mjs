import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { afterEach, describe, it } from 'node:test'
import { managerAddress, probeManager } from '../src/launcher.mjs'

const servers = new Set()

async function serve(body, statusCode = 200) {
  const server = createServer((_request, response) => {
    response.writeHead(statusCode, { 'content-type': 'text/html; charset=utf-8' })
    response.end(body)
  })
  servers.add(server)
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const { port } = server.address()
  return `http://127.0.0.1:${port}/`
}

afterEach(async () => {
  await Promise.all([...servers].map(server => new Promise((resolve) => server.close(resolve))))
  servers.clear()
})

describe('manager launcher', () => {
  it('uses command-line options before environment defaults and opens wildcard binds via loopback', () => {
    assert.deepEqual(managerAddress(['--host', '0.0.0.0', '--port', '3188'], {
      DSH_ENV_MANAGER_HOST: '127.0.0.1',
      DSH_ENV_MANAGER_PORT: '3091',
    }), {
      host: '0.0.0.0',
      port: 3188,
      url: 'http://127.0.0.1:3188/',
    })
  })

  it('recognizes the manager page and distinguishes another service on the port', async () => {
    const managerUrl = await serve('<title>DSH Workbench</title>')
    const otherUrl = await serve('<title>Other service</title>')

    assert.deepEqual(await probeManager({ url: managerUrl }), { isManager: true, occupied: true })
    assert.deepEqual(await probeManager({ url: otherUrl }), { isManager: false, occupied: true })
  })

  it('treats an unavailable port as available for startup', async () => {
    const server = createServer()
    await new Promise((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', resolve)
    })
    const { port } = server.address()
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))

    assert.deepEqual(await probeManager({ url: `http://127.0.0.1:${port}/` }), {
      isManager: false,
      occupied: false,
    })
  })
})
