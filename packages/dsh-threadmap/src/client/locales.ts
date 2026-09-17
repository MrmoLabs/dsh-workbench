import type {} from '@deepseek-ai/dsh-client-ui-slots'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    threadMap: ThreadMapLocaleKey
  }
}

export const zh = {
  'type.label': '对话图谱',
  'guide.title': 'ThreadMap 对话图谱',
  'guide.description': '从当前对话建立可分支、可回溯的一问一答树',
  'root.label': '基准对话',
  'current.label': '当前节点',
  'current.announcement': '当前节点：{question}',
  'summary.position': '{count} 个节点 · 当前第 {depth} 层',
  'view.label': '图谱布局',
  'view.focus': '聚焦路径',
  'view.tree': '完整画布',
  'view.compact': '缩略画布',
  'canvas.hint': '拖动空白处可平移画布。',
  'zoom.label': '画布缩放',
  'zoom.out': '缩小画布',
  'zoom.in': '放大画布',
  'zoom.reset': '恢复 100% 缩放',
  'context.inheritance': '当前路径继承 {depth} 层历史；总 token 是路径累计，多步工具调用会重复携带当前上下文。',
  'branch.collapse': '折叠“{question}”的子分支',
  'branch.expand': '展开“{question}”的子分支',
  'empty.title': '尚未启用 ThreadMap',
  'empty.description': '启用后，后续每次提问都会从当前节点创建一个新分支。',
  enable: '为当前对话启用',
  loading: '正在读取图谱…',
  unavailable: 'ThreadMap 暂时不可用。',
  retry: '重试',
  export: '导出为普通 DSH 对话',
  exporting: '正在创建普通对话…',
  'export.failed': '导出失败，请重试',
} as const

export type ThreadMapLocaleKey = keyof typeof zh

export const en: Record<ThreadMapLocaleKey, string> = {
  'type.label': 'ThreadMap',
  'guide.title': 'ThreadMap',
  'guide.description': 'Turn this conversation into a branchable, navigable question tree',
  'root.label': 'Base conversation',
  'current.label': 'Current node',
  'current.announcement': 'Current node: {question}',
  'summary.position': '{count} nodes · Current depth {depth}',
  'view.label': 'Map layout',
  'view.focus': 'Focused path',
  'view.tree': 'Full canvas',
  'view.compact': 'Compact canvas',
  'canvas.hint': 'Drag empty space to pan the canvas.',
  'zoom.label': 'Canvas zoom',
  'zoom.out': 'Zoom out',
  'zoom.in': 'Zoom in',
  'zoom.reset': 'Reset zoom to 100%',
  'context.inheritance': 'This path inherits {depth} history levels. Total tokens are cumulative, and multi-step tool runs resend the current context.',
  'branch.collapse': 'Collapse children of “{question}”',
  'branch.expand': 'Expand children of “{question}”',
  'empty.title': 'ThreadMap is not enabled',
  'empty.description': 'Once enabled, each new question creates a child from the selected node.',
  enable: 'Enable for this conversation',
  loading: 'Loading map…',
  unavailable: 'ThreadMap is temporarily unavailable.',
  retry: 'Retry',
  export: 'Export as a regular DSH conversation',
  exporting: 'Creating regular conversation…',
  'export.failed': 'Export failed. Try again',
}
