export const REQUIRED_COMPAT_SERVICES = [
    'conversationSubmitTargets',
    'uiWorkspace',
    'workspaceSessionPresentation',
];
export function missingCompatibilityServices(ctx) {
    return REQUIRED_COMPAT_SERVICES.filter(service => ctx.get(service) === undefined);
}
//# sourceMappingURL=compat.js.map