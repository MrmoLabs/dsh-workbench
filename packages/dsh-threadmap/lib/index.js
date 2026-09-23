import { Service } from "@deepseek-ai/cordis";
import z from "@deepseek-ai/schemastery";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import { defineDomain, domainTable } from "@deepseek-ai/dsh-storage-domain";
import { z as z$1 } from "zod";
import { randomUUID } from "@deepseek-ai/dsh-util-crypto";
//#region lib/types/types.js
/** Shared, browser-safe ThreadMap persistence and Remote vocabulary. */
/** Brand a wire or storage string as a ThreadMap identity. */
function ThreadMapId(value) {
	return value;
}
const sessionIdSchema = z$1.string().transform((value) => value);
const threadMapIdSchema = z$1.string().transform(ThreadMapId);
/** Durable metadata shared by every node in one map. */
const threadMapRecordSchema = z$1.object({
	id: threadMapIdSchema,
	rootSessionId: sessionIdSchema,
	createdAt: z$1.string(),
	deletedAt: z$1.string().optional()
});
/** Durable relationship between one DSH Session and its parent map node. */
const threadMapMemberSchema = z$1.object({
	mapId: threadMapIdSchema,
	sessionId: sessionIdSchema,
	parentSessionId: sessionIdSchema.optional(),
	turnEndSeq: z$1.number().int().nonnegative().optional(),
	question: z$1.string().min(1),
	deletedAt: z$1.string().optional()
});
/** One atomically persisted map aggregate. */
const threadMapAggregateSchema = z$1.object({
	map: threadMapRecordSchema,
	members: z$1.array(threadMapMemberSchema),
	revision: z$1.number().int().nonnegative()
});
//#endregion
//#region lib/types/domain.js
/** ThreadMap storage-domain declaration. */
/** Version-one ThreadMap domain: one atomic aggregate per logical map. */
const threadMapDomainSpec = defineDomain({
	name: "threadmap",
	version: 1,
	tables: { maps: domainTable(threadMapAggregateSchema) }
});
//#endregion
//#region lib/types/fork-policy.js
/** Root baseline Sessions never receive the first question themselves. */
function shouldCreateFreshChild(parentSessionId, rootSessionId, hasCompletedTurn) {
	return parentSessionId === rootSessionId && !hasCompletedTurn;
}
//#endregion
//#region lib/types/repository.js
/** Durable ThreadMap aggregate repository and its invariants. */
/** A stored Session appears in more than one map or more than once in one map. */
var ThreadMapMembershipConflictError = class extends Error {
	sessionId;
	constructor(sessionId) {
		super(`ThreadMap Session "${sessionId}" has more than one membership`);
		this.sessionId = sessionId;
		this.name = "ThreadMapMembershipConflictError";
	}
};
/** Atomic map-level persistence over the storage-domain table. */
var ThreadMapRepository = class {
	maps;
	mapBySession = /* @__PURE__ */ new Map();
	operationTail = Promise.resolve();
	now;
	createId;
	constructor(maps, options = {}) {
		this.maps = maps;
		this.now = options.now ?? (() => (/* @__PURE__ */ new Date()).toISOString());
		this.createId = options.createId ?? (() => ThreadMapId(randomUUID()));
		this.rebuildMembershipIndex();
	}
	/** Enable a root Session idempotently. */
	enable(rootSessionId) {
		return this.enqueue(async () => {
			const existing = this.getForSession(rootSessionId);
			if (existing !== void 0) return {
				snapshot: existing,
				created: false
			};
			const id = this.createId();
			const aggregate = {
				map: {
					id,
					rootSessionId,
					createdAt: this.now()
				},
				members: [],
				revision: 0
			};
			await this.maps.put(id, aggregate);
			this.mapBySession.set(rootSessionId, id);
			return {
				snapshot: aggregate,
				created: true
			};
		});
	}
	/** Read the map containing a root or member Session. */
	getForSession(sessionId) {
		const mapId = this.mapBySession.get(sessionId);
		if (mapId === void 0) return void 0;
		return this.maps.get(mapId);
	}
	/** Read all maps in stable identity order. */
	list() {
		return [...this.maps.entries()].sort(([left], [right]) => String(left).localeCompare(String(right))).map(([, aggregate]) => aggregate);
	}
	/** Attach a newly forked Session below an existing node. */
	attach(parentSessionId, childSessionId, question, turnEndSeq) {
		return this.enqueue(async () => {
			if (this.mapBySession.has(childSessionId)) throw new ThreadMapMembershipConflictError(childSessionId);
			const mapId = this.mapBySession.get(parentSessionId);
			if (mapId === void 0) throw new Error(`ThreadMap parent Session "${parentSessionId}" is not enabled`);
			const current = this.maps.get(mapId);
			if (current === void 0) throw new Error(`ThreadMap "${mapId}" is missing`);
			const member = {
				mapId,
				sessionId: childSessionId,
				parentSessionId,
				question,
				...turnEndSeq === void 0 ? {} : { turnEndSeq }
			};
			const next = {
				...current,
				members: [...current.members, member],
				revision: current.revision + 1
			};
			await this.maps.put(mapId, next);
			this.mapBySession.set(childSessionId, mapId);
			return next;
		});
	}
	rebuildMembershipIndex() {
		for (const [, aggregate] of this.maps.entries()) {
			this.claim(aggregate.map.rootSessionId, aggregate.map.id);
			for (const member of aggregate.members) {
				if (member.mapId !== aggregate.map.id) throw new Error(`ThreadMap member "${member.sessionId}" names the wrong map`);
				this.claim(member.sessionId, aggregate.map.id);
			}
		}
	}
	claim(sessionId, mapId) {
		if (this.mapBySession.has(sessionId)) throw new ThreadMapMembershipConflictError(sessionId);
		this.mapBySession.set(sessionId, mapId);
	}
	enqueue(operation) {
		const result = this.operationTail.then(operation);
		this.operationTail = result.then(() => {}, () => {});
		return result;
	}
};
//#endregion
//#region lib/types/index.js
/** Host entry: durable ThreadMap repository and Remote namespace. */
var __runInitializers = function(thisArg, initializers, value) {
	var useValue = arguments.length > 2;
	for (var i = 0; i < initializers.length; i++) value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
	return useValue ? value : void 0;
};
var __esDecorate = function(ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
	function accept(f) {
		if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected");
		return f;
	}
	var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
	var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
	var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
	var _, done = false;
	for (var i = decorators.length - 1; i >= 0; i--) {
		var context = {};
		for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
		for (var p in contextIn.access) context.access[p] = contextIn.access[p];
		context.addInitializer = function(f) {
			if (done) throw new TypeError("Cannot add initializers after decoration has completed");
			extraInitializers.push(accept(f || null));
		};
		var result = (0, decorators[i])(kind === "accessor" ? {
			get: descriptor.get,
			set: descriptor.set
		} : descriptor[key], context);
		if (kind === "accessor") {
			if (result === void 0) continue;
			if (result === null || typeof result !== "object") throw new TypeError("Object expected");
			if (_ = accept(result.get)) descriptor.get = _;
			if (_ = accept(result.set)) descriptor.set = _;
			if (_ = accept(result.init)) initializers.unshift(_);
		} else if (_ = accept(result)) if (kind === "field") initializers.unshift(_);
		else descriptor[key] = _;
	}
	if (target) Object.defineProperty(target, contextIn.name, descriptor);
	done = true;
};
var __addDisposableResource = function(env, value, async) {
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
		if (inner) dispose = function() {
			try {
				inner.call(this);
			} catch (e) {
				return Promise.reject(e);
			}
		};
		env.stack.push({
			value,
			dispose,
			async
		});
	} else if (async) env.stack.push({ async: true });
	return value;
};
var __disposeResources = (function(SuppressedError) {
	return function(env) {
		function fail(e) {
			env.error = env.hasError ? new SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
			env.hasError = true;
		}
		var r, s = 0;
		function next() {
			while (r = env.stack.pop()) try {
				if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
				if (r.dispose) {
					var result = r.dispose.call(r.value);
					if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) {
						fail(e);
						return next();
					});
				} else s |= 1;
			} catch (e) {
				fail(e);
			}
			if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
			if (env.hasError) throw env.error;
		}
		return next();
	};
})(typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
	var e = new Error(message);
	return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
});
/** DSH release whose Client compatibility hooks this plugin requires. */
const DSH_COMPAT_VERSION = "0.1.5-rc.1";
/** Cordis plugin identity. */
const name = "thread-map";
/** Host services needed for durable state and generated Remote registration. */
const inject = [
	"sessionController",
	"sessionQuery",
	"storageDomain",
	"typert"
];
/** Runtime validation for ThreadMap configuration. */
const Config = z.object({ strictCompatibility: z.boolean().default(true) });
/** Host Remote service backed by one versioned storage domain. */
let ThreadMapService = (() => {
	let _classSuper = TypertRemoteService;
	let _instanceExtraInitializers = [];
	let _enable_decorators;
	let _get_decorators;
	let _list_decorators;
	let _fork_decorators;
	return class ThreadMapService extends _classSuper {
		static {
			const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
			_enable_decorators = [Remote("enable")];
			_get_decorators = [Remote("get")];
			_list_decorators = [Remote("list")];
			_fork_decorators = [Remote("fork")];
			__esDecorate(this, null, _enable_decorators, {
				kind: "method",
				name: "enable",
				static: false,
				private: false,
				access: {
					has: (obj) => "enable" in obj,
					get: (obj) => obj.enable
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _get_decorators, {
				kind: "method",
				name: "get",
				static: false,
				private: false,
				access: {
					has: (obj) => "get" in obj,
					get: (obj) => obj.get
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _list_decorators, {
				kind: "method",
				name: "list",
				static: false,
				private: false,
				access: {
					has: (obj) => "list" in obj,
					get: (obj) => obj.list
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _fork_decorators, {
				kind: "method",
				name: "fork",
				static: false,
				private: false,
				access: {
					has: (obj) => "fork" in obj,
					get: (obj) => obj.fork
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			if (_metadata) Object.defineProperty(this, Symbol.metadata, {
				enumerable: true,
				configurable: true,
				writable: true,
				value: _metadata
			});
		}
		static inject = [
			"sessionController",
			"sessionQuery",
			"storageDomain",
			"typert"
		];
		domain = __runInitializers(this, _instanceExtraInitializers);
		repository;
		constructor(ctx) {
			super(ctx, "threadMap", { namespace: "threadMap" });
		}
		async [Service.init]() {
			this.domain = await this.ctx.storageDomain.open(threadMapDomainSpec);
			this.repository = new ThreadMapRepository(this.domain.table("maps"));
			this.ctx.effect(() => async () => {
				await this.domain?.close();
			}, "thread-map: domain");
		}
		/** Enable ThreadMap for one root Session. */
		enable(request) {
			return this.requireRepository().enable(request.rootSessionId);
		}
		/** Find the map containing one root or internal Session. */
		async get(request) {
			return this.requireRepository().getForSession(request.sessionId);
		}
		/** List every persisted ThreadMap. */
		async list() {
			return { maps: this.requireRepository().list() };
		}
		/** Fork one completed node and attach the resulting Session to its map. */
		async fork(request) {
			const env_1 = {
				stack: [],
				error: void 0,
				hasError: false
			};
			try {
				const repository = this.requireRepository();
				const current = repository.getForSession(request.parentSessionId);
				if (current === void 0) throw new Error(`ThreadMap parent Session "${request.parentSessionId}" is not enabled`);
				let childSessionId;
				const source = __addDisposableResource(env_1, await this.ctx.sessionQuery.observeSession(request.parentSessionId), false);
				const hasCompletedTurn = source.events.some((event) => event.type === "turn/end");
				if (shouldCreateFreshChild(request.parentSessionId, current.map.rootSessionId, hasCompletedTurn)) childSessionId = (await this.ctx.sessionController.create({
					...source.header.cwd === void 0 ? {} : { cwd: source.header.cwd },
					...source.header.agentPreset === void 0 ? {} : { agentPreset: source.header.agentPreset }
				})).sessionId;
				else childSessionId = (await this.ctx.sessionController.fork({
					sessionId: request.parentSessionId,
					...request.atSeq === void 0 ? {} : { atSeq: request.atSeq }
				})).sessionId;
				const snapshot = await repository.attach(request.parentSessionId, childSessionId, request.question, request.atSeq);
				return {
					childSessionId,
					snapshot
				};
			} catch (e_1) {
				env_1.error = e_1;
				env_1.hasError = true;
			} finally {
				__disposeResources(env_1);
			}
		}
		requireRepository() {
			if (this.repository === void 0) throw new Error("thread-map: repository is not ready");
			return this.repository;
		}
	};
})();
/** Mount the Host Remote service. */
function apply(ctx) {
	ctx.plugin(ThreadMapService);
}
//#endregion
export { Config, DSH_COMPAT_VERSION, ThreadMapId, ThreadMapMembershipConflictError, ThreadMapRepository, ThreadMapService, apply, inject, name, shouldCreateFreshChild, threadMapAggregateSchema, threadMapDomainSpec, threadMapMemberSchema, threadMapRecordSchema };
