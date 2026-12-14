/** Host entry: durable ThreadMap repository and Remote namespace. */
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __addDisposableResource = (this && this.__addDisposableResource) || function (env, value, async) {
    if (value !== null && value !== void 0) {
        if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
        var dispose, inner;
        if (async) {
            if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
            dispose = value[Symbol.asyncDispose];
        }
        if (dispose === void 0) {
            if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
            dispose = value[Symbol.dispose];
            if (async) inner = dispose;
        }
        if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
        if (inner) dispose = function() { try { inner.call(this); } catch (e) { return Promise.reject(e); } };
        env.stack.push({ value: value, dispose: dispose, async: async });
    }
    else if (async) {
        env.stack.push({ async: true });
    }
    return value;
};
var __disposeResources = (this && this.__disposeResources) || (function (SuppressedError) {
    return function (env) {
        function fail(e) {
            env.error = env.hasError ? new SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
            env.hasError = true;
        }
        var r, s = 0;
        function next() {
            while (r = env.stack.pop()) {
                try {
                    if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
                    if (r.dispose) {
                        var result = r.dispose.call(r.value);
                        if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) { fail(e); return next(); });
                    }
                    else s |= 1;
                }
                catch (e) {
                    fail(e);
                }
            }
            if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
            if (env.hasError) throw env.error;
        }
        return next();
    };
})(typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
});
import { Context, Service } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { visibleThreadMapAncestor } from "./branches.js";
import { threadMapDomainSpec } from "./domain.js";
import { shouldCreateFreshChild } from "./fork-policy.js";
import { readLatestReplyPreview } from "./reply-preview.js";
import { ThreadMapRepository } from "./repository.js";
export * from "./domain.js";
export * from "./fork-policy.js";
export * from "./repository.js";
export * from "./types.js";
/** DSH release whose Client compatibility hooks this plugin requires. */
export const DSH_COMPAT_VERSION = '0.1.5-rc.1';
/** Cordis plugin identity. */
export const name = 'thread-map';
/** Host services needed for durable state and generated Remote registration. */
export const inject = ['sessionController', 'sessionQuery', 'storageDomain', 'typert'];
/** Runtime validation for ThreadMap configuration. */
export const Config = z.object({
    strictCompatibility: z.boolean().default(true),
});
/** Host Remote service backed by one versioned storage domain. */
let ThreadMapService = (() => {
    let _classSuper = TypertRemoteService;
    let _instanceExtraInitializers = [];
    let _enable_decorators;
    let _get_decorators;
    let _readGraph_decorators;
    let _readReplyPreview_decorators;
    let _list_decorators;
    let _membershipIndex_decorators;
    let _deleteBranch_decorators;
    let _restoreBranch_decorators;
    let _fork_decorators;
    return class ThreadMapService extends _classSuper {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _enable_decorators = [Remote('enable')];
            _get_decorators = [Remote('get')];
            _readGraph_decorators = [Remote({ mode: 'stream' })];
            _readReplyPreview_decorators = [Remote({ mode: 'stream' })];
            _list_decorators = [Remote('list')];
            _membershipIndex_decorators = [Remote('membershipIndex')];
            _deleteBranch_decorators = [Remote('deleteBranch')];
            _restoreBranch_decorators = [Remote('restoreBranch')];
            _fork_decorators = [Remote('fork')];
            __esDecorate(this, null, _enable_decorators, { kind: "method", name: "enable", static: false, private: false, access: { has: obj => "enable" in obj, get: obj => obj.enable }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _get_decorators, { kind: "method", name: "get", static: false, private: false, access: { has: obj => "get" in obj, get: obj => obj.get }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _readGraph_decorators, { kind: "method", name: "readGraph", static: false, private: false, access: { has: obj => "readGraph" in obj, get: obj => obj.readGraph }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _readReplyPreview_decorators, { kind: "method", name: "readReplyPreview", static: false, private: false, access: { has: obj => "readReplyPreview" in obj, get: obj => obj.readReplyPreview }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _list_decorators, { kind: "method", name: "list", static: false, private: false, access: { has: obj => "list" in obj, get: obj => obj.list }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _membershipIndex_decorators, { kind: "method", name: "membershipIndex", static: false, private: false, access: { has: obj => "membershipIndex" in obj, get: obj => obj.membershipIndex }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _deleteBranch_decorators, { kind: "method", name: "deleteBranch", static: false, private: false, access: { has: obj => "deleteBranch" in obj, get: obj => obj.deleteBranch }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _restoreBranch_decorators, { kind: "method", name: "restoreBranch", static: false, private: false, access: { has: obj => "restoreBranch" in obj, get: obj => obj.restoreBranch }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _fork_decorators, { kind: "method", name: "fork", static: false, private: false, access: { has: obj => "fork" in obj, get: obj => obj.fork }, metadata: _metadata }, null, _instanceExtraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        static inject = ['sessionController', 'sessionQuery', 'storageDomain', 'typert'];
        domain = __runInitializers(this, _instanceExtraInitializers);
        repository;
        constructor(ctx) {
            super(ctx, 'threadMap', { namespace: 'threadMap' });
        }
        async [Service.init]() {
            this.domain = await this.ctx.storageDomain.open(threadMapDomainSpec);
            this.repository = new ThreadMapRepository(this.domain.table('maps'));
            this.ctx.effect(() => async () => { await this.domain?.close(); }, 'thread-map: domain');
        }
        /** Enable ThreadMap for one root Session. */
        enable(request) {
            return this.requireRepository().enable(request.rootSessionId);
        }
        /** Find the map containing one root or internal Session. */
        async get(request, signal) {
            signal?.throwIfAborted();
            return this.requireRepository().getForSession(request.sessionId);
        }
        /** Load the visible graph over DSH's cancellable stream carrier. */
        async *readGraph(request, signal) {
            signal.throwIfAborted();
            const snapshot = await this.get(request, signal);
            signal.throwIfAborted();
            yield snapshot === undefined ? {} : { snapshot };
        }
        /** Preview one graph member's own latest assistant reply on demand. */
        async *readReplyPreview(request, signal) {
            const env_1 = { stack: [], error: void 0, hasError: false };
            try {
                signal.throwIfAborted();
                const snapshot = this.requireRepository().getForSession(request.sessionId);
                if (snapshot === undefined || visibleThreadMapAncestor(snapshot, request.sessionId) !== request.sessionId) {
                    yield {};
                    return;
                }
                const source = __addDisposableResource(env_1, await this.ctx.sessionQuery.observeSession(request.sessionId, { signal, projectionMode: 'none' }), false);
                const excerpt = await readLatestReplyPreview(source, signal);
                signal.throwIfAborted();
                yield excerpt === undefined ? {} : { excerpt };
            }
            catch (e_1) {
                env_1.error = e_1;
                env_1.hasError = true;
            }
            finally {
                __disposeResources(env_1);
            }
        }
        /** List every persisted ThreadMap. */
        async list() {
            return { maps: this.requireRepository().list() };
        }
        /** Return the session-to-root lookup needed for sidebar projection on startup. */
        async membershipIndex() {
            return this.requireRepository().membershipIndex();
        }
        deleteBranch(request) {
            return this.requireRepository().deleteBranch(request.sessionId, request.revision);
        }
        restoreBranch(request) {
            return this.requireRepository().restoreBranch(request.sessionId);
        }
        /** Fork one completed node and attach the resulting Session to its map. */
        fork(request) {
            return this.requireRepository().fork(request.parentSessionId, request.question, request.atSeq, current => this.createBranchSession(request, current));
        }
        async createBranchSession({ atSeq, parentSessionId }, current) {
            const env_2 = { stack: [], error: void 0, hasError: false };
            try {
                // Inherited answers belong to the ancestor that originally answered them.
                // Native forks preserve event sequences in the inherited prefix.
                if (atSeq !== undefined) {
                    const parents = new Map(current.members.map(member => [member.sessionId, member.parentSessionId]));
                    while (true) {
                        const env_3 = { stack: [], error: void 0, hasError: false };
                        try {
                            const candidate = __addDisposableResource(env_3, await this.ctx.sessionQuery.observeSession(parentSessionId), false);
                            if (candidate.events[atSeq]?.type !== 'turn/end') {
                                throw new Error('ThreadMap requires a completed turn for the selected answer');
                            }
                            const ancestor = parents.get(parentSessionId);
                            if (atSeq >= candidate.inheritedEventCount || ancestor === undefined)
                                break;
                            parentSessionId = ancestor;
                        }
                        catch (e_2) {
                            env_3.error = e_2;
                            env_3.hasError = true;
                        }
                        finally {
                            __disposeResources(env_3);
                        }
                    }
                }
                const source = __addDisposableResource(env_2, await this.ctx.sessionQuery.observeSession(parentSessionId), false);
                const hasCompletedTurn = source.events.some(event => event.type === 'turn/end');
                if (shouldCreateFreshChild(parentSessionId, current.map.rootSessionId, hasCompletedTurn)) {
                    const created = await this.ctx.sessionController.create({
                        ...(source.header.cwd === undefined ? {} : { cwd: source.header.cwd }),
                        ...(source.header.agentPreset === undefined ? {} : { agentPreset: source.header.agentPreset }),
                    });
                    return { parentSessionId, childSessionId: created.sessionId };
                }
                const forked = await this.ctx.sessionController.fork({
                    sessionId: parentSessionId,
                    ...(atSeq === undefined ? {} : { atSeq }),
                });
                return { parentSessionId, childSessionId: forked.sessionId };
            }
            catch (e_3) {
                env_2.error = e_3;
                env_2.hasError = true;
            }
            finally {
                __disposeResources(env_2);
            }
        }
        requireRepository() {
            if (this.repository === undefined)
                throw new Error('thread-map: repository is not ready');
            return this.repository;
        }
    };
})();
export { ThreadMapService };
/** Mount the Host Remote service. */
export function apply(ctx) {
    ctx.plugin(ThreadMapService);
}
//# sourceMappingURL=index.js.map