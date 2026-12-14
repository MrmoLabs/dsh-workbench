import { assertPort } from './util.mjs'

export function environmentPorts({ target, port }) {
  return target === 'desktop' ? [port, port + 1, port + 2] : [port]
}

export function supportsDesktopPlugins(version) {
  return Boolean(version.recipes?.desktopPluginInit?.file && version.recipes.desktopPluginInstall?.file)
}

export function validateTarget(target, port, version) {
  if (target !== 'web' && target !== 'desktop') throw new Error('不支持的实例类型')
  if (target === 'desktop') {
    if (!version.recipes?.desktopStart?.file || !version.recipes.desktopPrepare) {
      throw new Error(`${version.name} 未配置 Desktop 命令适配器`)
    }
    assertPort(port + 2)
  }
}
