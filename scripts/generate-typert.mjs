import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const workspaceRoot = resolve(scriptDir, '..')
const dshRoot = resolve(process.env.DSH_TARGET_ROOT || join(workspaceRoot, '.reference', 'deepseek-harness'))
const packageRoot = join(workspaceRoot, 'packages', 'dsh-threadmap')
const stageRelative = 'packages/extensions/dsh-threadmap-build'
const stageRoot = join(dshRoot, ...stageRelative.split('/'))
const hostConfigName = '.threadmap-tsconfig.host.json'
const clientConfigName = '.threadmap-tsconfig.client.json'
const hostConfigPath = join(dshRoot, hostConfigName)
const clientConfigPath = join(dshRoot, clientConfigName)
const typescriptUrl = pathToFileURL(join(dshRoot, 'node_modules/typescript/lib/typescript.js')).href
const ts = await import(typescriptUrl)

function json(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

function jsonConfig(path) {
  const result = ts.readConfigFile(path, ts.sys.readFile)
  if (result.error !== undefined) throw new Error(`Cannot read ${path}: ${String(result.error.messageText)}`)
  return result.config
}

function aggregate(name, project) {
  const source = jsonConfig(join(dshRoot, name))
  return {
    ...source,
    references: [...(source.references ?? []), { path: `./${stageRelative}/${project}` }],
  }
}

function emitCrossVersionCodecs(source) {
  // DSH <= 0.1.6-alpha.1 consumes the eager `schema` field, while alpha.2
  // consumes the lazy `create()` factory. Keep both representations in the
  // published artifact so one plugin snapshot can be mounted by either Host.
  if (/\bschema:\s*[\w$]+,/.test(source)) {
    return source.replace(
      /^(\s*)schema:\s*([\w$]+),$/gmu,
      (_match, indent, symbol) => `${indent}schema: ${symbol},\n${indent}create: () => ${symbol},`,
    )
  }
  return source.replace(
    /^(\s*)create:\s*([\w$]+),$/gmu,
    (_match, indent, symbol) => `${indent}schema: ${symbol}(),\n${indent}create: ${symbol},`,
  )
}

try {
  rmSync(stageRoot, { recursive: true, force: true })
  mkdirSync(stageRoot, { recursive: true })
  cpSync(join(packageRoot, 'src'), join(stageRoot, 'src'), { recursive: true })
  cpSync(join(packageRoot, 'package.json'), join(stageRoot, 'package.json'))
  mkdirSync(join(stageRoot, 'node_modules'))
  symlinkSync(
    join(packageRoot, 'node_modules', 'zod'),
    join(stageRoot, 'node_modules', 'zod'),
    process.platform === 'win32' ? 'junction' : 'dir',
  )

  for (const name of ['tsconfig.host.json', 'tsconfig.client.json']) {
    const config = jsonConfig(join(packageRoot, name))
    writeJson(join(stageRoot, name), { ...config, extends: '../../../tsconfig.base.json' })
  }
  writeJson(hostConfigPath, aggregate('tsconfig.host.json', 'tsconfig.host.json'))
  writeJson(clientConfigPath, aggregate('tsconfig.client.json', 'tsconfig.client.json'))

  const generatorUrl = pathToFileURL(join(
    dshRoot,
    'packages/typert/generator/lib/types/index.js',
  )).href
  const { WorkspaceAnalyzer, FaceModelEmitter } = await import(generatorUrl)
  const model = new WorkspaceAnalyzer({
    root: dshRoot,
    hostConfig: hostConfigName,
    clientConfig: clientConfigName,
    packages: ['dsh-threadmap'],
    faces: ['host'],
    checkDiagnostics: true,
  }).analyze()
  const face = model.faces.find(candidate => candidate.face === 'host')
  if (face === undefined) throw new Error('ThreadMap Host face was not discovered')
  const artifact = new FaceModelEmitter(face).emit('dsh-threadmap')
  if (artifact.remote === undefined) throw new Error('ThreadMap Remote methods were not discovered')

  const output = join(packageRoot, 'lib')
  mkdirSync(output, { recursive: true })
  writeFileSync(join(output, 'typert.host.js'), emitCrossVersionCodecs(artifact.js), 'utf8')
  writeFileSync(join(output, 'typert.host.d.ts'), artifact.dts, 'utf8')
  writeFileSync(join(output, 'typert.remote-client.js'), emitCrossVersionCodecs(artifact.remote.js), 'utf8')
  writeFileSync(join(output, 'typert.remote-client.d.ts'), artifact.remote.dts, 'utf8')
  writeFileSync(join(output, 'typert.remote-client.d.ts.map'), artifact.remote.dtsMap, 'utf8')
} finally {
  rmSync(stageRoot, { recursive: true, force: true })
  rmSync(hostConfigPath, { force: true })
  rmSync(clientConfigPath, { force: true })
}
