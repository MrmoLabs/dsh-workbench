import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { createPortableCopy } from '../packages/dsh-environment-manager/src/core/portable-copy.mjs'
import { assertSupportedNodeVersion } from '../packages/dsh-environment-manager/src/core/runtime-version.mjs'

assertSupportedNodeVersion()

const scriptRoot = dirname(fileURLToPath(import.meta.url))
const workspaceRoot = resolve(scriptRoot, '..')
const destination = process.argv[2]
if (!destination) {
  console.error('用法：node scripts/create-portable-copy.mjs <目标绝对路径>')
  process.exit(2)
}

const output = await createPortableCopy({ workspaceRoot, destination })
console.log(`便携副本已创建：${output}`)
console.log('目标电脑首次启动后，请在环境页面重建原有实例。')
