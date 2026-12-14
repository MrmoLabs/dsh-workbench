declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        threadMap: ThreadMapLocaleKey;
    }
}
export declare const zh: {
    readonly 'type.label': "对话图谱";
    readonly 'guide.title': "ThreadMap 对话图谱";
    readonly 'guide.description': "从当前对话建立可分支、可回溯的一问一答树";
    readonly 'root.label': "基准对话";
    readonly 'current.label': "当前节点";
    readonly 'current.announcement': "当前节点：{question}";
    readonly 'summary.position': "{count} 个节点 · 当前第 {depth} 层";
    readonly 'view.label': "图谱布局";
    readonly 'view.focus': "聚焦路径";
    readonly 'view.tree': "完整画布";
    readonly 'view.compact': "缩略画布";
    readonly 'canvas.hint': "拖动空白处可平移画布。";
    readonly 'preview.loading': "正在读取回答…";
    readonly 'preview.empty': "此分支暂无回答";
    readonly 'preview.unavailable': "暂时无法读取回答";
    readonly 'zoom.label': "画布缩放";
    readonly 'zoom.out': "缩小画布";
    readonly 'zoom.in': "放大画布";
    readonly 'zoom.reset': "恢复 100% 缩放";
    readonly 'context.inheritance': "当前路径继承 {depth} 层历史；总 token 是路径累计，多步工具调用会重复携带当前上下文。";
    readonly 'branch.deleteCurrent': "删除当前节点";
    readonly 'branch.delete': "移到废纸篓";
    readonly 'branch.cancel': "取消";
    readonly 'branch.confirmNode': "将从图谱隐藏此节点。你可以从废纸篓恢复。";
    readonly 'branch.confirmSubtree': "将从图谱隐藏此节点及其子分支，共 {count} 个节点。你可以从废纸篓恢复。";
    readonly 'branch.trash': "废纸篓（{count}）";
    readonly 'branch.restore': "恢复";
    readonly 'branch.restoreLabel': "恢复“{question}”";
    readonly 'branch.updateFailed': "图谱更新失败。请确认最新的分支状态后重试。";
    readonly 'branch.deleted': "此节点已移到废纸篓，请先恢复再继续提问。";
    readonly 'branch.collapse': "折叠“{question}”的子分支";
    readonly 'branch.expand': "展开“{question}”的子分支";
    readonly 'branch.quote': "引用并分支";
    readonly 'branch.quote.plain': "引用文本";
    readonly 'branch.quote.source': "从第 {turn} 轮回答创建分支";
    readonly 'branch.quote.conflict': "草稿引用了多个分支起点，请只保留同一轮的分支引用。";
    readonly 'empty.title': "尚未启用 ThreadMap";
    readonly 'empty.description': "启用后，后续每次提问都会从当前节点创建一个新分支。";
    readonly enable: "为当前对话启用";
    readonly loading: "正在读取图谱…";
    readonly unavailable: "ThreadMap 暂时不可用。";
    readonly retry: "重试";
    readonly export: "导出为普通 DSH 对话";
    readonly exporting: "正在创建普通对话…";
    readonly 'export.failed': "导出失败，请重试";
};
export type ThreadMapLocaleKey = keyof typeof zh;
export declare const en: Record<ThreadMapLocaleKey, string>;
//# sourceMappingURL=locales.d.ts.map