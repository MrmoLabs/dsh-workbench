import { Service } from "@deepseek-ai/cordis";
import z from "@deepseek-ai/schemastery";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import { defineDomain, domainTable } from "@deepseek-ai/dsh-storage-domain";
import { z as z$1 } from "zod";
import { randomUUID } from "@deepseek-ai/dsh-util-crypto";
//#region lib/types/branches.js
/** Resolve a node to itself when visible, or to the closest visible ancestor. */
function visibleThreadMapAncestor(snapshot, sessionId) {
	const root = snapshot.map.rootSessionId;
	if (sessionId === root) return root;
	const members = new Map(snapshot.members.map((member) => [member.sessionId, member]));
	const seen = /* @__PURE__ */ new Set();
	let cursor = sessionId;
	let visible = sessionId;
	while (cursor !== root && !seen.has(cursor)) {
		seen.add(cursor);
		const member = members.get(cursor);
		if (member === void 0) return root;
		cursor = member.parentSessionId ?? root;
		if (member.deletedAt !== void 0) visible = cursor;
	}
	return cursor === root ? visible : root;
}
//#endregion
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
//#region lib/types/reply-preview.js
const pageSize = 64;
const previewLimit = 240;
const sentences = new Intl.Segmenter(void 0, { granularity: "sentence" });
function shortExcerpt(text) {
	const leading = text.slice(0, 241);
	let end = 0;
	let count = 0;
	for (const { index, segment } of sentences.segment(leading)) {
		end = index + segment.trimEnd().length;
		if (++count === 2) break;
	}
	const excerpt = leading.slice(0, Math.min(end, previewLimit)).replace(/[\uD800-\uDBFF]$/u, "").trimEnd();
	return text.slice(excerpt.length).trim() === "" ? excerpt : `${excerpt}…`;
}
/** Read backward from the branch tip and stop at the latest completed reply with visible text. */
async function readLatestReplyPreview(source, signal) {
	const start = source.inheritedEventCount;
	let completedTurn;
	for (let end = source.cursor + 1; end > start;) {
		signal.throwIfAborted();
		const from = Math.max(start, end - pageSize);
		const events = source.data === void 0 ? source.events.slice(from, end) : await source.data.readEvents(from, end);
		signal.throwIfAborted();
		for (let i = events.length - 1; i >= 0; i--) {
			const event = events[i];
			if (event.type === "turn/end") {
				const { turn, reason } = event.data;
				completedTurn = reason.kind === "completed" || reason.kind === "max-tokens" ? turn : void 0;
			} else if (event.type === "assistant/message" && event.data.turn === completedTurn && !event.data.interrupted) {
				const text = event.data.message.content.flatMap((block) => block.type === "text" && block.text.trim() !== "" ? [block.text.trim()] : []).join("\n");
				if (text !== "") return shortExcerpt(text);
			}
		}
		end = from;
	}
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
	rootByMap = /* @__PURE__ */ new Map();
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
			this.rootByMap.set(id, rootSessionId);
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
	hasSession(sessionId) {
		return this.mapBySession.has(sessionId);
	}
	/** Read all maps in stable identity order. */
	list() {
		return [...this.maps.entries()].sort(([left], [right]) => String(left).localeCompare(String(right))).map(([, aggregate]) => aggregate);
	}
	/** The roots and sessions are already indexed when the repository opens. */
	membershipIndex() {
		return { entries: Array.from(this.mapBySession, ([sessionId, mapId]) => ({
			sessionId,
			rootSessionId: this.rootByMap.get(mapId)
		})) };
	}
	/** Attach a newly forked Session below an existing node. */
	attach(parentSessionId, childSessionId, question, turnEndSeq) {
		return this.fork(parentSessionId, question, turnEndSeq, async () => ({
			parentSessionId,
			childSessionId
		})).then(({ snapshot }) => snapshot);
	}
	/** Keep native Session creation and branch deletion in the same mutation queue. */
	fork(sourceSessionId, question, turnEndSeq, createChild) {
		return this.enqueue(async () => {
			const current = this.getForSession(sourceSessionId);
			if (current === void 0) throw new Error(`ThreadMap parent Session "${sourceSessionId}" is not enabled`);
			if (visibleThreadMapAncestor(current, sourceSessionId) !== sourceSessionId) throw new Error("ThreadMap cannot create a branch from a deleted node");
			const { parentSessionId, childSessionId } = await createChild(current);
			if (this.mapBySession.has(childSessionId)) throw new ThreadMapMembershipConflictError(childSessionId);
			const mapId = current.map.id;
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
			return {
				childSessionId,
				snapshot: next
			};
		});
	}
	/** Mark the branch root so that independently deleted descendants stay in the trash. */
	deleteBranch(sessionId, revision) {
		return this.setBranchDeleted(sessionId, revision);
	}
	restoreBranch(sessionId) {
		return this.setBranchDeleted(sessionId);
	}
	setBranchDeleted(sessionId, deleteAtRevision) {
		return this.enqueue(async () => {
			const current = this.getForSession(sessionId);
			const member = current?.members.find((entry) => entry.sessionId === sessionId);
			if (current === void 0 || member === void 0) throw new Error("ThreadMap branch actions require a non-root node");
			const deleting = deleteAtRevision !== void 0;
			if (deleting === (member.deletedAt !== void 0)) return current;
			if (deleting && current.revision !== deleteAtRevision) throw new Error("The ThreadMap changed before the branch was deleted");
			const parent = member.parentSessionId ?? current.map.rootSessionId;
			if (visibleThreadMapAncestor(current, parent) !== parent) throw new Error("ThreadMap branch actions require a visible parent");
			const deletedAt = deleting ? this.now() : void 0;
			const next = {
				...current,
				members: current.members.map((entry) => entry === member ? {
					...entry,
					deletedAt
				} : entry),
				revision: current.revision + 1
			};
			await this.maps.put(current.map.id, next);
			return next;
		});
	}
	rebuildMembershipIndex() {
		for (const [, aggregate] of this.maps.entries()) {
			this.rootByMap.set(aggregate.map.id, aggregate.map.rootSessionId);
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
			_enable_decorators = [Remote("enable")];
			_get_decorators = [Remote("get")];
			_readGraph_decorators = [Remote({ mode: "stream" })];
			_readReplyPreview_decorators = [Remote({ mode: "stream" })];
			_list_decorators = [Remote("list")];
			_membershipIndex_decorators = [Remote("membershipIndex")];
			_deleteBranch_decorators = [Remote("deleteBranch")];
			_restoreBranch_decorators = [Remote("restoreBranch")];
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
			__esDecorate(this, null, _readGraph_decorators, {
				kind: "method",
				name: "readGraph",
				static: false,
				private: false,
				access: {
					has: (obj) => "readGraph" in obj,
					get: (obj) => obj.readGraph
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _readReplyPreview_decorators, {
				kind: "method",
				name: "readReplyPreview",
				static: false,
				private: false,
				access: {
					has: (obj) => "readReplyPreview" in obj,
					get: (obj) => obj.readReplyPreview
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
			__esDecorate(this, null, _membershipIndex_decorators, {
				kind: "method",
				name: "membershipIndex",
				static: false,
				private: false,
				access: {
					has: (obj) => "membershipIndex" in obj,
					get: (obj) => obj.membershipIndex
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _deleteBranch_decorators, {
				kind: "method",
				name: "deleteBranch",
				static: false,
				private: false,
				access: {
					has: (obj) => "deleteBranch" in obj,
					get: (obj) => obj.deleteBranch
				},
				metadata: _metadata
			}, null, _instanceExtraInitializers);
			__esDecorate(this, null, _restoreBranch_decorators, {
				kind: "method",
				name: "restoreBranch",
				static: false,
				private: false,
				access: {
					has: (obj) => "restoreBranch" in obj,
					get: (obj) => obj.restoreBranch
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
		async get(request, signal) {
			signal?.throwIfAborted();
			return this.requireRepository().getForSession(request.sessionId);
		}
		/** Load the visible graph over DSH's cancellable stream carrier. */
		async *readGraph(request, signal) {
			signal.throwIfAborted();
			const snapshot = await this.get(request, signal);
			signal.throwIfAborted();
			yield snapshot === void 0 ? {} : { snapshot };
		}
		/** Preview one graph member's own latest assistant reply on demand. */
		async *readReplyPreview(request, signal) {
			const env_1 = {
				stack: [],
				error: void 0,
				hasError: false
			};
			try {
				signal.throwIfAborted();
				const snapshot = this.requireRepository().getForSession(request.sessionId);
				if (snapshot === void 0 || visibleThreadMapAncestor(snapshot, request.sessionId) !== request.sessionId) {
					yield {};
					return;
				}
				const excerpt = await readLatestReplyPreview(__addDisposableResource(env_1, await this.ctx.sessionQuery.observeSession(request.sessionId, {
					signal,
					projectionMode: "none"
				}), false), signal);
				signal.throwIfAborted();
				yield excerpt === void 0 ? {} : { excerpt };
			} catch (e_1) {
				env_1.error = e_1;
				env_1.hasError = true;
			} finally {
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
			return this.requireRepository().fork(request.parentSessionId, request.question, request.atSeq, (current) => this.createBranchSession(request, current));
		}
		async createBranchSession({ atSeq, parentSessionId }, current) {
			const env_2 = {
				stack: [],
				error: void 0,
				hasError: false
			};
			try {
				if (atSeq !== void 0) {
					const parents = new Map(current.members.map((member) => [member.sessionId, member.parentSessionId]));
					while (true) {
						const env_3 = {
							stack: [],
							error: void 0,
							hasError: false
						};
						try {
							const candidate = __addDisposableResource(env_3, await this.ctx.sessionQuery.observeSession(parentSessionId), false);
							if (candidate.events[atSeq]?.type !== "turn/end") throw new Error("ThreadMap requires a completed turn for the selected answer");
							const ancestor = parents.get(parentSessionId);
							if (atSeq >= candidate.inheritedEventCount || ancestor === void 0) break;
							parentSessionId = ancestor;
						} catch (e_2) {
							env_3.error = e_2;
							env_3.hasError = true;
						} finally {
							__disposeResources(env_3);
						}
					}
				}
				const source = __addDisposableResource(env_2, await this.ctx.sessionQuery.observeSession(parentSessionId), false);
				const hasCompletedTurn = source.events.some((event) => event.type === "turn/end");
				if (shouldCreateFreshChild(parentSessionId, current.map.rootSessionId, hasCompletedTurn)) {
					const created = await this.ctx.sessionController.create({
						...source.header.cwd === void 0 ? {} : { cwd: source.header.cwd },
						...source.header.agentPreset === void 0 ? {} : { agentPreset: source.header.agentPreset }
					});
					return {
						parentSessionId,
						childSessionId: created.sessionId
					};
				}
				const forked = await this.ctx.sessionController.fork({
					sessionId: parentSessionId,
					...atSeq === void 0 ? {} : { atSeq }
				});
				return {
					parentSessionId,
					childSessionId: forked.sessionId
				};
			} catch (e_3) {
				env_2.error = e_3;
				env_2.hasError = true;
			} finally {
				__disposeResources(env_2);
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
