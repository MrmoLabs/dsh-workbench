# ThreadMap for DSH

ThreadMap organizes one DSH base conversation as a branchable, navigable tree with one question-and-answer turn per node.

The supported DSH versions are `0.1.5-rc.1`, `0.1.6-alpha.1`, `0.1.6-alpha.2`, `0.1.7-alpha.2`, and `0.2.3-alpha.4`, plus Desktop `0.2.2-rc.5`, `0.3.0-rc.1`, `0.3.0-rc.2`, and `0.3.0-rc.3`. Apply the matching extension-point patch when building DSH. All ThreadMap data, UI, and interaction logic lives in the plugin.

[Build and install the standalone Windows Desktop ZIP](DESKTOP.md).

## Current capabilities

- Adds a ThreadMap entry to the right-sidebar guide.
- Creates an independent child Session for each question and inherits the ancestor conversation.
- On patched Desktop `0.2.2-rc.5` and `0.3.0-rc.1` through `0.3.0-rc.3`, select text in a completed historical answer and click “Quote and branch”. Send from the native composer to fork through the selected answer's turn. Remove the quote card to restore the default branch point.
- Shows only the user's original question on each graph node.
- Draws depth from top to bottom on a large, scrollable canvas, with sibling branches spreading horizontally as bubble nodes connected by curves.
- Provides focused-path, full-canvas, and compact-canvas layouts, remembers the last choice, and supports drag-to-pan on empty canvas space.
- Supports arrow-key navigation, current-path highlighting, and collapsing inactive branches.
- Opens the complete ancestor conversation in the center when a node is selected.
- Keeps only the base conversation visible in the left conversation list.
- Offers “Export as a regular DSH conversation” in the ThreadMap sidebar on Desktop `0.2.2-rc.5`, Desktop `0.3.0-rc.1` through `0.3.0-rc.3`, and DSH `0.2.3-alpha.4`. Older supported releases offer it in the native branch action's position.
- Shows export progress, prevents duplicate clicks, and limits off-screen rendering in a freshly exported long conversation to reduce page jank.
- Explains that a child inherits its complete ancestor path: the context indicator is the current request pressure, while the token total is cumulative across model/tool steps and can include repeated cache reads.
- Leaves ordinary DSH conversations unchanged.

## Context and token semantics

ThreadMap uses DSH's native Session fork. A child receives the ancestor event history once and then appends its own turn. The same ancestor is not duplicated inside one request, but a deeper path naturally produces a larger context. A tool-heavy turn can also invoke the model several times; every step carries the current context, so its cumulative token total can be much larger than the context indicator.

This is the same history model used by ordinary DSH conversations: an ordinary Session keeps appending messages, while a native branch seeds a new Session from the selected completed-turn prefix. DSH mitigates growth with provider KV-cache reuse, pruning for oversized tool results, automatic compaction at the configured pressure threshold (80% by default), and the manual `/compact` command. ThreadMap adds no second copy to an individual model request and inherits those native compaction rules.

## Development status

This is an early development build. The current build has passed local `dsh web` checks for the three-column flow, canvas panning, layout switching, keyboard navigation, branch collapsing, restart recovery, and export flow, but it is still not recommended for important conversations. Development and validation use `dsh web` directly.
