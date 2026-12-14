import { spawn } from 'node:child_process'
import { cp, mkdir, symlink, writeFile } from 'node:fs/promises'
import { delimiter, dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const release = '0.2.3-alpha.4'
const source = process.cwd()
const runtime = join(source, '.dsh-workbench-runtime')
const modules = join(runtime, 'node_modules')
const dsh = join(modules, '@deepseek-ai', 'dsh', 'lib', 'bin.js')
const pathName = Object.keys(process.env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH'
const env = {
  ...process.env,
  [pathName]: [dirname(process.execPath), join(modules, '.bin'), process.env[pathName]].filter(Boolean).join(delimiter),
}

function run(args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: source,
      env: { ...env, ...extraEnv },
      stdio: 'inherit',
      windowsHide: true,
    })
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code === 0) resolve()
      else reject(new Error(`DSH 命令退出（${code ?? signal}）`))
    })
  })
}

async function prepare(npmCli) {
  if (!npmCli) throw new Error('缺少 npm CLI 路径')
  await mkdir(runtime, { recursive: true })
  const manifest = {
    name: 'dsh-workbench-alpha4-web-runtime',
    version: release,
    private: true,
    dependencies: {
      '@deepseek-ai/dsh': release,
      '@lexical/history': '0.49.0',
      '@lexical/plain-text': '0.49.0',
      '@lexical/text': '0.49.0',
      '@lexical/utils': '0.49.0',
      clsx: '2.1.1',
      lexical: '0.49.0',
      lightningcss: '1.32.0',
      pnpm: '11.28.5',
      tsdown: '0.22.2',
    },
  }
  await writeFile(join(runtime, 'package.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  await run([npmCli, 'install', '--prefix', runtime, '--ignore-scripts', '--no-audit', '--no-fund'], {
    npm_config_cache: join(process.env.XDG_CACHE_HOME ?? runtime, 'npm-cache'),
  })
  await symlink(modules, join(source, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')

  // Rebuild the only two client packages touched by the ThreadMap patch.
  // The remainder of the instance uses the pinned official npm release.
  const { build } = await import(pathToFileURL(join(modules, 'tsdown', 'dist', 'index.mjs')).href)
  const { clientBundle } = await import(pathToFileURL(join(source, 'packages', 'client', 'tsdown.client.ts')).href)
  for (const name of ['ui-conversation', 'ui-workspace']) {
    const packageRoot = join(source, 'packages', 'client', name)
    const options = clientBundle(packageRoot, [])({}).find(option => option.platform === 'browser')
    if (!options) throw new Error(`找不到 ${name} 的 DSH Web 构建配置`)
    await build({ ...options, cwd: packageRoot, config: false })
    await cp(join(packageRoot, 'lib'), join(modules, '@deepseek-ai', 'dsh-client-' + name, 'lib'), {
      recursive: true,
      force: true,
    })
  }
}

const [operation, ...args] = process.argv.slice(2)
if (operation === 'prepare') await prepare(args[0])
else if (operation === 'dsh') await run([dsh, ...args])
else throw new Error('需要指定 prepare 或 dsh')
