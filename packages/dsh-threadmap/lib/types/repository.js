/** Durable ThreadMap aggregate repository and its invariants. */
import { randomUUID } from '@deepseek-ai/dsh-util-crypto';
import { ThreadMapId, } from "./types.js";
/** A stored Session appears in more than one map or more than once in one map. */
export class ThreadMapMembershipConflictError extends Error {
    sessionId;
    constructor(sessionId) {
        super(`ThreadMap Session "${sessionId}" has more than one membership`);
        this.sessionId = sessionId;
        this.name = 'ThreadMapMembershipConflictError';
    }
}
/** Atomic map-level persistence over the storage-domain table. */
export class ThreadMapRepository {
    maps;
    mapBySession = new Map();
    rootByMap = new Map();
    operationTail = Promise.resolve();
    now;
    createId;
    constructor(maps, options = {}) {
        this.maps = maps;
        this.now = options.now ?? (() => new Date().toISOString());
        this.createId = options.createId ?? (() => ThreadMapId(randomUUID()));
        this.rebuildMembershipIndex();
    }
    /** Enable a root Session idempotently. */
    enable(rootSessionId) {
        return this.enqueue(async () => {
            const existing = this.getForSession(rootSessionId);
            if (existing !== undefined)
                return { snapshot: existing, created: false };
            const id = this.createId();
            const createdAt = this.now();
            const aggregate = {
                map: { id, rootSessionId, createdAt },
                members: [],
                revision: 0,
            };
            await this.maps.put(id, aggregate);
            this.rootByMap.set(id, rootSessionId);
            this.mapBySession.set(rootSessionId, id);
            return { snapshot: aggregate, created: true };
        });
    }
    /** Read the map containing a root or member Session. */
    getForSession(sessionId) {
        const mapId = this.mapBySession.get(sessionId);
        if (mapId === undefined)
            return undefined;
        return this.maps.get(mapId);
    }
    hasSession(sessionId) {
        return this.mapBySession.has(sessionId);
    }
    /** Read all maps in stable identity order. */
    list() {
        return [...this.maps.entries()]
            .sort(([left], [right]) => String(left).localeCompare(String(right)))
            .map(([, aggregate]) => aggregate);
    }
    /** The roots and sessions are already indexed when the repository opens. */
    membershipIndex() {
        return { entries: Array.from(this.mapBySession, ([sessionId, mapId]) => ({
                sessionId, rootSessionId: this.rootByMap.get(mapId),
            })) };
    }
    /** Attach a newly forked Session below an existing node. */
    attach(parentSessionId, childSessionId, question, turnEndSeq) {
        return this.enqueue(async () => {
            if (this.mapBySession.has(childSessionId)) {
                throw new ThreadMapMembershipConflictError(childSessionId);
            }
            const mapId = this.mapBySession.get(parentSessionId);
            if (mapId === undefined) {
                throw new Error(`ThreadMap parent Session "${parentSessionId}" is not enabled`);
            }
            const current = this.maps.get(mapId);
            if (current === undefined)
                throw new Error(`ThreadMap "${mapId}" is missing`);
            const member = {
                mapId,
                sessionId: childSessionId,
                parentSessionId,
                question,
                ...(turnEndSeq === undefined ? {} : { turnEndSeq }),
            };
            const next = {
                ...current,
                members: [...current.members, member],
                revision: current.revision + 1,
            };
            await this.maps.put(mapId, next);
            this.mapBySession.set(childSessionId, mapId);
            return next;
        });
    }
    rebuildMembershipIndex() {
        for (const [, aggregate] of this.maps.entries()) {
            this.rootByMap.set(aggregate.map.id, aggregate.map.rootSessionId);
            this.claim(aggregate.map.rootSessionId, aggregate.map.id);
            for (const member of aggregate.members) {
                if (member.mapId !== aggregate.map.id) {
                    throw new Error(`ThreadMap member "${member.sessionId}" names the wrong map`);
                }
                this.claim(member.sessionId, aggregate.map.id);
            }
        }
    }
    claim(sessionId, mapId) {
        if (this.mapBySession.has(sessionId))
            throw new ThreadMapMembershipConflictError(sessionId);
        this.mapBySession.set(sessionId, mapId);
    }
    enqueue(operation) {
        const result = this.operationTail.then(operation);
        this.operationTail = result.then(() => { }, () => { });
        return result;
    }
}
//# sourceMappingURL=repository.js.map