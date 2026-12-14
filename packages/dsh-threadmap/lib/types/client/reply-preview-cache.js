const maxAgeMs = 60_000;
const maxEntries = 128;
/** Retain recent excerpts for this client, with validity tied to the DSH session list. */
export class ReplyPreviewCache {
    sessions;
    read;
    entries = new Map();
    constructor(sessions, read) {
        this.sessions = sessions;
        this.read = read;
    }
    subscribe = (listener) => this.sessions.subscribe(listener);
    revision(id) {
        const row = this.sessions.getSnapshot().byId[id];
        return row === undefined ? undefined : `${row.updatedAt}:${row.running}:${row.blank}`;
    }
    get(id) {
        const entry = this.entries.get(id);
        return entry !== undefined && entry.expiresAt > Date.now() && entry.revision === this.revision(id)
            ? entry : undefined;
    }
    /** Discard entries as soon as a session starts, changes, or leaves the list. */
    prune() {
        for (const id of this.entries.keys())
            if (this.get(id) === undefined)
                this.entries.delete(id);
    }
    async load(id, signal) {
        signal.throwIfAborted();
        const entry = this.get(id);
        if (entry !== undefined) {
            this.entries.delete(id);
            this.entries.set(id, entry);
            return entry.text;
        }
        const revision = this.revision(id);
        let changed = false;
        const unsubscribe = this.subscribe(() => { if (this.revision(id) !== revision)
            changed = true; });
        try {
            const text = await this.read(id, signal);
            signal.throwIfAborted();
            const row = this.sessions.getSnapshot().byId[id];
            if (!changed && revision !== undefined && row?.running === false && this.revision(id) === revision) {
                this.prune();
                this.entries.delete(id);
                this.entries.set(id, { text, revision, expiresAt: Date.now() + maxAgeMs });
                if (this.entries.size > maxEntries)
                    this.entries.delete(this.entries.keys().next().value);
            }
            return text;
        }
        finally {
            unsubscribe();
        }
    }
}
//# sourceMappingURL=reply-preview-cache.js.map