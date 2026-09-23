import { get } from 'node:http'
import { DEFAULT_HOST, DEFAULT_PORT } from './core/defaults.mjs'

const MANAGER_TITLE = /<title>\s*DSH Workbench\s*<\/title>/u

export function managerAddress(args = [], env = process.env) {
  const option = (name, fallback) => {
    const index = args.indexOf(name)
    return index === -1 || args[index + 1] === undefined ? fallback : args[index + 1]
  }
  const host = option('--host', env.DSH_ENV_MANAGER_HOST || DEFAULT_HOST)
  const port = Number(option('--port', env.DSH_ENV_MANAGER_PORT || DEFAULT_PORT))
  const browserHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host
  const urlHost = browserHost.includes(':') ? `[${browserHost}]` : browserHost

  return { host, port, url: `http://${urlHost}:${port}/` }
}

export function probeManager({ url, timeoutMs = 1200 }) {
  return new Promise((resolve) => {
    let body = ''
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      resolve(result)
    }

    const request = get(url, { timeout: timeoutMs }, (response) => {
      response.setEncoding('utf8')
      response.on('data', (chunk) => {
        if (body.length < 16_384) body += chunk.slice(0, 16_384 - body.length)
      })
      response.on('end', () => finish({
        isManager: response.statusCode === 200 && MANAGER_TITLE.test(body),
        occupied: true,
      }))
      response.on('error', () => finish({ isManager: false, occupied: true }))
    })

    request.on('error', () => finish({ isManager: false, occupied: false }))
    request.on('timeout', () => {
      request.destroy()
      finish({ isManager: false, occupied: false })
    })
  })
}
