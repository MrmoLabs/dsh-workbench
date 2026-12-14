export declare const styles: {
    root: {
        position: "relative";
        display: "flex";
        flexDirection: "column";
        height: string;
        minHeight: number;
        color: "var(--dsw-alias-label-primary, var(--color-text, inherit))";
    };
    header: {
        position: "relative";
        zIndex: number;
        display: "flex";
        flexDirection: "column";
        gap: number;
        padding: string;
        borderBottom: string;
        background: string;
    };
    headerSummary: {
        display: "flex";
        alignItems: "center";
        justifyContent: "space-between";
        gap: number;
        minHeight: number;
    };
    headerTitle: {
        fontSize: number;
        fontWeight: number;
        lineHeight: number;
    };
    headerMeta: {
        padding: string;
        color: "var(--dsw-alias-label-caption, currentColor)";
        fontSize: number;
        lineHeight: number;
        textAlign: "center";
        whiteSpace: "nowrap";
        background: string;
        borderRadius: number;
    };
    viewSwitch: {
        display: "flex";
        alignItems: "center";
        gap: number;
        padding: number;
        background: string;
        borderRadius: number;
    };
    viewButton: {
        flex: string;
        minWidth: number;
        minHeight: number;
        padding: string;
        overflow: "hidden";
        color: "var(--dsw-alias-label-secondary, inherit)";
        font: "inherit";
        fontSize: number;
        lineHeight: number;
        whiteSpace: "nowrap";
        textOverflow: "ellipsis";
        background: string;
        border: number;
        borderRadius: number;
        cursor: "pointer";
    };
    activeViewButton: {
        color: "var(--dsw-alias-label-primary, inherit)";
        background: string;
    };
    zoomSwitch: {
        display: "grid";
        gridTemplateColumns: string;
        alignItems: "center";
        alignSelf: "flex-end";
        overflow: "hidden";
        border: string;
        borderRadius: number;
    };
    zoomButton: {
        minHeight: number;
        padding: number;
        color: "var(--dsw-alias-label-secondary, inherit)";
        font: "inherit";
        fontSize: number;
        background: string;
        border: number;
        cursor: "pointer";
    };
    zoomValue: {
        minHeight: number;
        padding: string;
        color: "var(--dsw-alias-label-primary, inherit)";
        font: "inherit";
        fontSize: number;
        fontVariantNumeric: "tabular-nums";
        background: string;
        border: number;
        borderLeft: string;
        borderRight: string;
        cursor: "pointer";
    };
    contextNotice: {
        padding: string;
        color: "var(--dsw-alias-label-secondary, inherit)";
        fontSize: number;
        lineHeight: number;
        background: string;
        border: string;
        borderRadius: number;
    };
    body: {
        position: "relative";
        flex: string;
        minHeight: number;
        overflow: "auto";
        overscrollBehavior: "contain";
        backgroundColor: "var(--dsw-alias-bg-layer-1, color-mix(in srgb, Canvas 96%, currentColor))";
    };
    canvas: {
        position: "relative";
        boxSizing: "border-box";
        transformOrigin: string;
        cursor: "grab";
        backgroundImage: "radial-gradient(circle, color-mix(in srgb, currentColor 16%, transparent) 1px, transparent 1.25px)";
        backgroundPosition: string;
        backgroundSize: string;
    };
    canvasSvg: {
        position: "absolute";
        inset: number;
        overflow: "visible";
        pointerEvents: "none";
    };
    edge: {
        fill: "none";
        stroke: "var(--dsw-alias-border-l3, color-mix(in srgb, currentColor 30%, transparent))";
        strokeWidth: number;
        vectorEffect: "non-scaling-stroke";
    };
    activeEdge: {
        stroke: "var(--dsw-alias-brand-primary, currentColor)";
        strokeWidth: number;
    };
    nodeShell: {
        position: "absolute";
        boxSizing: "border-box";
    };
    node: {
        position: "relative";
        display: "flex";
        alignItems: "center";
        boxSizing: "border-box";
        width: string;
        height: string;
        minHeight: number;
        overflow: "hidden";
        color: "inherit";
        textAlign: "left";
        background: string;
        border: string;
        borderRadius: number;
        padding: string;
        cursor: "pointer";
        boxShadow: "0 3px 12px color-mix(in srgb, currentColor 8%, transparent)";
    };
    nodeWithAction: {
        paddingBottom: number;
    };
    compactNode: {
        borderRadius: number;
        padding: string;
    };
    nodeText: {
        display: "-webkit-box";
        overflow: "hidden";
        fontSize: number;
        fontWeight: number;
        lineHeight: number;
        whiteSpace: "normal";
        overflowWrap: "anywhere";
        WebkitBoxOrient: "vertical";
        WebkitLineClamp: number;
    };
    compactNodeText: {
        fontSize: number;
        WebkitLineClamp: number;
    };
    replyPreview: {
        position: "absolute";
        zIndex: number;
        boxSizing: "border-box";
        padding: string;
        borderRadius: number;
        border: string;
        color: "var(--dsw-alias-label-primary, CanvasText)";
        background: string;
        boxShadow: "0 4px 16px color-mix(in srgb, currentColor 12%, transparent)";
        fontSize: number;
        lineHeight: number;
        whiteSpace: "pre-wrap";
        overflowWrap: "anywhere";
        pointerEvents: "none";
    };
    pathNode: {
        borderColor: "color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 58%, var(--dsw-alias-border-l3, transparent))";
    };
    offPathNode: {
        opacity: number;
        filter: "saturate(0.72)";
    };
    currentNode: {
        color: "var(--dsw-alias-label-primary, inherit)";
        background: string;
        borderColor: "var(--dsw-alias-brand-primary, currentColor)";
        boxShadow: "0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 16%, transparent), 0 5px 16px color-mix(in srgb, currentColor 12%, transparent)";
    };
    rootNode: {
        borderStyle: "dashed";
    };
    depthBadge: {
        position: "absolute";
        top: number;
        left: number;
        zIndex: number;
        minWidth: number;
        padding: string;
        color: "var(--dsw-alias-label-caption, inherit)";
        fontSize: number;
        fontWeight: number;
        lineHeight: string;
        textAlign: "center";
        background: string;
        border: string;
        borderRadius: number;
        pointerEvents: "none";
    };
    branchButton: {
        position: "absolute";
        left: string;
        bottom: number;
        zIndex: number;
        display: "inline-flex";
        alignItems: "center";
        justifyContent: "center";
        width: number;
        height: number;
        marginLeft: number;
        padding: number;
        color: "var(--dsw-alias-label-secondary, inherit)";
        font: "inherit";
        fontSize: number;
        lineHeight: number;
        background: string;
        border: string;
        borderRadius: string;
        cursor: "pointer";
        boxShadow: "0 2px 8px color-mix(in srgb, currentColor 9%, transparent)";
    };
    compactBranchButton: {
        width: number;
        height: number;
        bottom: number;
        marginLeft: number;
    };
    branchActions: {
        display: "flex";
        flexWrap: "wrap";
        gap: number;
    };
    branchPanel: {
        display: "grid";
        gap: number;
        padding: string;
        fontSize: number;
        lineHeight: number;
        background: string;
        borderRadius: number;
    };
    branchQuestion: {
        display: "block";
        minWidth: number;
        overflow: "hidden";
        textOverflow: "ellipsis";
        whiteSpace: "nowrap";
    };
    dangerButton: {
        color: "var(--dsw-alias-danger, #bd3e35)";
    };
    trashList: {
        display: "grid";
        gap: number;
        maxHeight: number;
        overflowY: "auto";
        margin: number;
        padding: number;
        listStyle: "none";
    };
    trashItem: {
        display: "grid";
        gridTemplateColumns: string;
        gap: number;
        alignItems: "center";
        padding: string;
        fontSize: number;
    };
    status: {
        padding: string;
        lineHeight: number;
    };
    button: {
        minHeight: number;
        border: string;
        borderRadius: number;
        background: string;
        color: "inherit";
        padding: string;
        cursor: "pointer";
    };
    visuallyHidden: {
        position: "absolute";
        width: number;
        height: number;
        padding: number;
        margin: number;
        overflow: "hidden";
        clip: "rect(0, 0, 0, 0)";
        whiteSpace: "nowrap";
        border: number;
    };
};
//# sourceMappingURL=styles.d.ts.map