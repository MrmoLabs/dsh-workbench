import type { SidebarRightTabDefinition } from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { TranslateNS } from '@deepseek-ai/dsh-client-locale/client'
import type {} from './locales.ts'

export const THREAD_MAP_KIND = 'threadmap'
export const THREAD_MAP_ID = 'dsh-threadmap'

export function threadMapDefinition(t: TranslateNS<'threadMap'>): SidebarRightTabDefinition {
  const guide = {
    id: THREAD_MAP_ID,
    order: 20,
    title: () => t('guide.title'),
    description: () => t('guide.description'),
  }
  return {
    id: THREAD_MAP_ID,
    kind: THREAD_MAP_KIND,
    title: () => t('type.label'),
    guide: [guide],
  }
}
