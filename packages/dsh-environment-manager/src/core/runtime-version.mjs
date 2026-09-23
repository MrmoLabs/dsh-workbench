const REQUIRED_NODE = '^22.19.0 || >=24.0.0'

export function supportsNodeVersion(version = process.versions.node) {
  const [major, minor] = String(version).split('.').map(Number)
  if (!Number.isInteger(major) || !Number.isInteger(minor)) return false
  return (major === 22 && minor >= 19) || major >= 24
}

export function assertSupportedNodeVersion(version = process.versions.node) {
  if (supportsNodeVersion(version)) return
  throw new Error(`当前 Node.js ${version} 不受支持；DSH 多实例工作台需要 ${REQUIRED_NODE}`)
}

export { REQUIRED_NODE }
