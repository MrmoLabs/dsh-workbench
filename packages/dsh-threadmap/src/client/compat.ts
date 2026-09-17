import type { Context } from '@deepseek-ai/cordis'

export const REQUIRED_COMPAT_SERVICES = [
  'conversationSubmitTargets',
  'workspaceSessionPresentation',
] as const

export function missingCompatibilityServices(ctx: Context): readonly string[] {
  return REQUIRED_COMPAT_SERVICES.filter(service => ctx.get(service) === undefined)
}
