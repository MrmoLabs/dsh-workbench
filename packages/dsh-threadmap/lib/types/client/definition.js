export const THREAD_MAP_KIND = 'threadmap';
export const THREAD_MAP_ID = 'dsh-threadmap';
export function threadMapDefinition(t) {
    return {
        id: THREAD_MAP_ID,
        kind: THREAD_MAP_KIND,
        title: () => t('type.label'),
        guide: [{
                order: 20,
                title: () => t('guide.title'),
                description: () => t('guide.description'),
            }],
    };
}
//# sourceMappingURL=definition.js.map