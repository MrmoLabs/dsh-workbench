window.__ModuleLoader__.load({
	id: "dsh-threadmap",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		//#region \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		//#endregion
		let react = require("react");
		react = __toESM(react, 1);
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/core.js
		var _a$1;
		function $constructor(name, initializer, params) {
			function init(inst, def) {
				if (!inst._zod) Object.defineProperty(inst, "_zod", {
					value: {
						def,
						constr: _,
						traits: /* @__PURE__ */ new Set()
					},
					enumerable: false
				});
				if (inst._zod.traits.has(name)) return;
				inst._zod.traits.add(name);
				initializer(inst, def);
				const proto = _.prototype;
				const keys = Object.keys(proto);
				for (let i = 0; i < keys.length; i++) {
					const k = keys[i];
					if (!(k in inst)) inst[k] = proto[k].bind(inst);
				}
			}
			const Parent = params?.Parent ?? Object;
			class Definition extends Parent {}
			Object.defineProperty(Definition, "name", { value: name });
			function _(def) {
				var _a;
				const inst = params?.Parent ? new Definition() : this;
				init(inst, def);
				(_a = inst._zod).deferred ?? (_a.deferred = []);
				for (const fn of inst._zod.deferred) fn();
				return inst;
			}
			Object.defineProperty(_, "init", { value: init });
			Object.defineProperty(_, Symbol.hasInstance, { value: (inst) => {
				if (params?.Parent && inst instanceof params.Parent) return true;
				return inst?._zod?.traits?.has(name);
			} });
			Object.defineProperty(_, "name", { value: name });
			return _;
		}
		var $ZodAsyncError = class extends Error {
			constructor() {
				super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
			}
		};
		var $ZodEncodeError = class extends Error {
			constructor(name) {
				super(`Encountered unidirectional transform during encode: ${name}`);
				this.name = "ZodEncodeError";
			}
		};
		(_a$1 = globalThis).__zod_globalConfig ?? (_a$1.__zod_globalConfig = {});
		const globalConfig = globalThis.__zod_globalConfig;
		function config(newConfig) {
			if (newConfig) Object.assign(globalConfig, newConfig);
			return globalConfig;
		}
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/util.js
		function getEnumValues(entries) {
			const numericValues = Object.values(entries).filter((v) => typeof v === "number");
			return Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
		}
		function jsonStringifyReplacer(_, value) {
			if (typeof value === "bigint") return value.toString();
			return value;
		}
		function cached(getter) {
			return { get value() {
				{
					const value = getter();
					Object.defineProperty(this, "value", { value });
					return value;
				}
				throw new Error("cached value already set");
			} };
		}
		function nullish(input) {
			return input === null || input === void 0;
		}
		function cleanRegex(source) {
			const start = source.startsWith("^") ? 1 : 0;
			const end = source.endsWith("$") ? source.length - 1 : source.length;
			return source.slice(start, end);
		}
		function floatSafeRemainder(val, step) {
			const ratio = val / step;
			const roundedRatio = Math.round(ratio);
			const tolerance = Number.EPSILON * Math.max(Math.abs(ratio), 1);
			if (Math.abs(ratio - roundedRatio) < tolerance) return 0;
			return ratio - roundedRatio;
		}
		const EVALUATING = /* @__PURE__*/ Symbol("evaluating");
		function defineLazy(object, key, getter) {
			let value = void 0;
			Object.defineProperty(object, key, {
				get() {
					if (value === EVALUATING) return;
					if (value === void 0) {
						value = EVALUATING;
						value = getter();
					}
					return value;
				},
				set(v) {
					Object.defineProperty(object, key, { value: v });
				},
				configurable: true
			});
		}
		function assignProp(target, prop, value) {
			Object.defineProperty(target, prop, {
				value,
				writable: true,
				enumerable: true,
				configurable: true
			});
		}
		function mergeDefs(...defs) {
			const mergedDescriptors = {};
			for (const def of defs) Object.assign(mergedDescriptors, Object.getOwnPropertyDescriptors(def));
			return Object.defineProperties({}, mergedDescriptors);
		}
		function esc(str) {
			return JSON.stringify(str);
		}
		function slugify(input) {
			return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
		}
		const captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
		function isObject(data) {
			return typeof data === "object" && data !== null && !Array.isArray(data);
		}
		const allowsEval = /* @__PURE__*/ cached(() => {
			if (globalConfig.jitless) return false;
			if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) return false;
			try {
				new Function("");
				return true;
			} catch (_) {
				return false;
			}
		});
		function isPlainObject(o) {
			if (isObject(o) === false) return false;
			const ctor = o.constructor;
			if (ctor === void 0) return true;
			if (typeof ctor !== "function") return true;
			const prot = ctor.prototype;
			if (isObject(prot) === false) return false;
			if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) return false;
			return true;
		}
		function shallowClone(o) {
			if (isPlainObject(o)) return { ...o };
			if (Array.isArray(o)) return [...o];
			if (o instanceof Map) return new Map(o);
			if (o instanceof Set) return new Set(o);
			return o;
		}
		const propertyKeyTypes = /* @__PURE__*/ new Set([
			"string",
			"number",
			"symbol"
		]);
		function escapeRegex(str) {
			return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		}
		function clone(inst, def, params) {
			const cl = new inst._zod.constr(def ?? inst._zod.def);
			if (!def || params?.parent) cl._zod.parent = inst;
			return cl;
		}
		function normalizeParams(_params) {
			const params = _params;
			if (!params) return {};
			if (typeof params === "string") return { error: () => params };
			if (params?.message !== void 0) {
				if (params?.error !== void 0) throw new Error("Cannot specify both `message` and `error` params");
				params.error = params.message;
			}
			delete params.message;
			if (typeof params.error === "string") return {
				...params,
				error: () => params.error
			};
			return params;
		}
		function optionalKeys(shape) {
			return Object.keys(shape).filter((k) => {
				return shape[k]._zod.optin === "optional" && shape[k]._zod.optout === "optional";
			});
		}
		const NUMBER_FORMAT_RANGES = {
			safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
			int32: [-2147483648, 2147483647],
			uint32: [0, 4294967295],
			float32: [-34028234663852886e22, 34028234663852886e22],
			float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
		};
		function pick(schema, mask) {
			const currDef = schema._zod.def;
			const checks = currDef.checks;
			if (checks && checks.length > 0) throw new Error(".pick() cannot be used on object schemas containing refinements");
			return clone(schema, mergeDefs(schema._zod.def, {
				get shape() {
					const newShape = {};
					for (const key in mask) {
						if (!(key in currDef.shape)) throw new Error(`Unrecognized key: "${key}"`);
						if (!mask[key]) continue;
						newShape[key] = currDef.shape[key];
					}
					assignProp(this, "shape", newShape);
					return newShape;
				},
				checks: []
			}));
		}
		function omit(schema, mask) {
			const currDef = schema._zod.def;
			const checks = currDef.checks;
			if (checks && checks.length > 0) throw new Error(".omit() cannot be used on object schemas containing refinements");
			return clone(schema, mergeDefs(schema._zod.def, {
				get shape() {
					const newShape = { ...schema._zod.def.shape };
					for (const key in mask) {
						if (!(key in currDef.shape)) throw new Error(`Unrecognized key: "${key}"`);
						if (!mask[key]) continue;
						delete newShape[key];
					}
					assignProp(this, "shape", newShape);
					return newShape;
				},
				checks: []
			}));
		}
		function extend(schema, shape) {
			if (!isPlainObject(shape)) throw new Error("Invalid input to extend: expected a plain object");
			const checks = schema._zod.def.checks;
			if (checks && checks.length > 0) {
				const existingShape = schema._zod.def.shape;
				for (const key in shape) if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
			}
			return clone(schema, mergeDefs(schema._zod.def, { get shape() {
				const _shape = {
					...schema._zod.def.shape,
					...shape
				};
				assignProp(this, "shape", _shape);
				return _shape;
			} }));
		}
		function safeExtend(schema, shape) {
			if (!isPlainObject(shape)) throw new Error("Invalid input to safeExtend: expected a plain object");
			return clone(schema, mergeDefs(schema._zod.def, { get shape() {
				const _shape = {
					...schema._zod.def.shape,
					...shape
				};
				assignProp(this, "shape", _shape);
				return _shape;
			} }));
		}
		function merge(a, b) {
			if (a._zod.def.checks?.length) throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
			return clone(a, mergeDefs(a._zod.def, {
				get shape() {
					const _shape = {
						...a._zod.def.shape,
						...b._zod.def.shape
					};
					assignProp(this, "shape", _shape);
					return _shape;
				},
				get catchall() {
					return b._zod.def.catchall;
				},
				checks: b._zod.def.checks ?? []
			}));
		}
		function partial(Class, schema, mask) {
			const checks = schema._zod.def.checks;
			if (checks && checks.length > 0) throw new Error(".partial() cannot be used on object schemas containing refinements");
			return clone(schema, mergeDefs(schema._zod.def, {
				get shape() {
					const oldShape = schema._zod.def.shape;
					const shape = { ...oldShape };
					if (mask) for (const key in mask) {
						if (!(key in oldShape)) throw new Error(`Unrecognized key: "${key}"`);
						if (!mask[key]) continue;
						shape[key] = Class ? new Class({
							type: "optional",
							innerType: oldShape[key]
						}) : oldShape[key];
					}
					else for (const key in oldShape) shape[key] = Class ? new Class({
						type: "optional",
						innerType: oldShape[key]
					}) : oldShape[key];
					assignProp(this, "shape", shape);
					return shape;
				},
				checks: []
			}));
		}
		function required(Class, schema, mask) {
			return clone(schema, mergeDefs(schema._zod.def, { get shape() {
				const oldShape = schema._zod.def.shape;
				const shape = { ...oldShape };
				if (mask) for (const key in mask) {
					if (!(key in shape)) throw new Error(`Unrecognized key: "${key}"`);
					if (!mask[key]) continue;
					shape[key] = new Class({
						type: "nonoptional",
						innerType: oldShape[key]
					});
				}
				else for (const key in oldShape) shape[key] = new Class({
					type: "nonoptional",
					innerType: oldShape[key]
				});
				assignProp(this, "shape", shape);
				return shape;
			} }));
		}
		function aborted(x, startIndex = 0) {
			if (x.aborted === true) return true;
			for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue !== true) return true;
			return false;
		}
		function explicitlyAborted(x, startIndex = 0) {
			if (x.aborted === true) return true;
			for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue === false) return true;
			return false;
		}
		function prefixIssues(path, issues) {
			return issues.map((iss) => {
				var _a;
				(_a = iss).path ?? (_a.path = []);
				iss.path.unshift(path);
				return iss;
			});
		}
		function unwrapMessage(message) {
			return typeof message === "string" ? message : message?.message;
		}
		function finalizeIssue(iss, ctx, config) {
			const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
			const { inst: _inst, continue: _continue, input: _input, ...rest } = iss;
			rest.path ?? (rest.path = []);
			rest.message = message;
			if (ctx?.reportInput) rest.input = _input;
			return rest;
		}
		function getLengthableOrigin(input) {
			if (Array.isArray(input)) return "array";
			if (typeof input === "string") return "string";
			return "unknown";
		}
		function issue(...args) {
			const [iss, input, inst] = args;
			if (typeof iss === "string") return {
				message: iss,
				code: "custom",
				input,
				inst
			};
			return { ...iss };
		}
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/errors.js
		const initializer$1 = (inst, def) => {
			inst.name = "$ZodError";
			Object.defineProperty(inst, "_zod", {
				value: inst._zod,
				enumerable: false
			});
			Object.defineProperty(inst, "issues", {
				value: def,
				enumerable: false
			});
			inst.message = JSON.stringify(def, jsonStringifyReplacer, 2);
			Object.defineProperty(inst, "toString", {
				value: () => inst.message,
				enumerable: false
			});
		};
		const $ZodError = $constructor("$ZodError", initializer$1);
		const $ZodRealError = $constructor("$ZodError", initializer$1, { Parent: Error });
		function flattenError(error, mapper = (issue) => issue.message) {
			const fieldErrors = {};
			const formErrors = [];
			for (const sub of error.issues) if (sub.path.length > 0) {
				fieldErrors[sub.path[0]] = fieldErrors[sub.path[0]] || [];
				fieldErrors[sub.path[0]].push(mapper(sub));
			} else formErrors.push(mapper(sub));
			return {
				formErrors,
				fieldErrors
			};
		}
		function formatError(error, mapper = (issue) => issue.message) {
			const fieldErrors = { _errors: [] };
			const processError = (error, path = []) => {
				for (const issue of error.issues) if (issue.code === "invalid_union" && issue.errors.length) issue.errors.map((issues) => processError({ issues }, [...path, ...issue.path]));
				else if (issue.code === "invalid_key") processError({ issues: issue.issues }, [...path, ...issue.path]);
				else if (issue.code === "invalid_element") processError({ issues: issue.issues }, [...path, ...issue.path]);
				else {
					const fullpath = [...path, ...issue.path];
					if (fullpath.length === 0) fieldErrors._errors.push(mapper(issue));
					else {
						let curr = fieldErrors;
						let i = 0;
						while (i < fullpath.length) {
							const el = fullpath[i];
							if (!(i === fullpath.length - 1)) curr[el] = curr[el] || { _errors: [] };
							else {
								curr[el] = curr[el] || { _errors: [] };
								curr[el]._errors.push(mapper(issue));
							}
							curr = curr[el];
							i++;
						}
					}
				}
			};
			processError(error);
			return fieldErrors;
		}
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/parse.js
		const _parse = (_Err) => (schema, value, _ctx, _params) => {
			const ctx = _ctx ? {
				..._ctx,
				async: false
			} : { async: false };
			const result = schema._zod.run({
				value,
				issues: []
			}, ctx);
			if (result instanceof Promise) throw new $ZodAsyncError();
			if (result.issues.length) {
				const e = new ((_params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
				captureStackTrace(e, _params?.callee);
				throw e;
			}
			return result.value;
		};
		const _parseAsync = (_Err) => async (schema, value, _ctx, params) => {
			const ctx = _ctx ? {
				..._ctx,
				async: true
			} : { async: true };
			let result = schema._zod.run({
				value,
				issues: []
			}, ctx);
			if (result instanceof Promise) result = await result;
			if (result.issues.length) {
				const e = new ((params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
				captureStackTrace(e, params?.callee);
				throw e;
			}
			return result.value;
		};
		const _safeParse = (_Err) => (schema, value, _ctx) => {
			const ctx = _ctx ? {
				..._ctx,
				async: false
			} : { async: false };
			const result = schema._zod.run({
				value,
				issues: []
			}, ctx);
			if (result instanceof Promise) throw new $ZodAsyncError();
			return result.issues.length ? {
				success: false,
				error: new (_Err ?? $ZodError)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
			} : {
				success: true,
				data: result.value
			};
		};
		const safeParse$1 = /* @__PURE__*/ _safeParse($ZodRealError);
		const _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
			const ctx = _ctx ? {
				..._ctx,
				async: true
			} : { async: true };
			let result = schema._zod.run({
				value,
				issues: []
			}, ctx);
			if (result instanceof Promise) result = await result;
			return result.issues.length ? {
				success: false,
				error: new _Err(result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
			} : {
				success: true,
				data: result.value
			};
		};
		const safeParseAsync$1 = /* @__PURE__*/ _safeParseAsync($ZodRealError);
		const _encode = (_Err) => (schema, value, _ctx) => {
			const ctx = _ctx ? {
				..._ctx,
				direction: "backward"
			} : { direction: "backward" };
			return _parse(_Err)(schema, value, ctx);
		};
		const _decode = (_Err) => (schema, value, _ctx) => {
			return _parse(_Err)(schema, value, _ctx);
		};
		const _encodeAsync = (_Err) => async (schema, value, _ctx) => {
			const ctx = _ctx ? {
				..._ctx,
				direction: "backward"
			} : { direction: "backward" };
			return _parseAsync(_Err)(schema, value, ctx);
		};
		const _decodeAsync = (_Err) => async (schema, value, _ctx) => {
			return _parseAsync(_Err)(schema, value, _ctx);
		};
		const _safeEncode = (_Err) => (schema, value, _ctx) => {
			const ctx = _ctx ? {
				..._ctx,
				direction: "backward"
			} : { direction: "backward" };
			return _safeParse(_Err)(schema, value, ctx);
		};
		const _safeDecode = (_Err) => (schema, value, _ctx) => {
			return _safeParse(_Err)(schema, value, _ctx);
		};
		const _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
			const ctx = _ctx ? {
				..._ctx,
				direction: "backward"
			} : { direction: "backward" };
			return _safeParseAsync(_Err)(schema, value, ctx);
		};
		const _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
			return _safeParseAsync(_Err)(schema, value, _ctx);
		};
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/regexes.js
		/**
		* @deprecated CUID v1 is deprecated by its authors due to information leakage
		* (timestamps embedded in the id). Use {@link cuid2} instead.
		* See https://github.com/paralleldrive/cuid.
		*/
		const cuid = /^[cC][0-9a-z]{6,}$/;
		const cuid2 = /^[0-9a-z]+$/;
		const ulid = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/;
		const xid = /^[0-9a-vA-V]{20}$/;
		const ksuid = /^[A-Za-z0-9]{27}$/;
		const nanoid = /^[a-zA-Z0-9_-]{21}$/;
		/** ISO 8601-1 duration regex. Does not support the 8601-2 extensions like negative durations or fractional/negative components. */
		const duration$1 = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
		/** A regex for any UUID-like identifier: 8-4-4-4-12 hex pattern */
		const guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
		/** Returns a regex for validating an RFC 9562/4122 UUID.
		*
		* @param version Optionally specify a version 1-8. If no version is specified, all versions are supported. */
		const uuid = (version) => {
			if (!version) return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
			return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
		};
		/** Practical email validation */
		const email = /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
		const _emoji$1 = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
		function emoji() {
			return new RegExp(_emoji$1, "u");
		}
		const ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
		const ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
		const cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
		const cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
		const base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
		const base64url = /^[A-Za-z0-9_-]*$/;
		const httpProtocol = /^https?$/;
		const e164 = /^\+[1-9]\d{6,14}$/;
		const dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
		const date$1 = /*@__PURE__*/ new RegExp(`^${dateSource}$`);
		function timeSource(args) {
			const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
			return typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
		}
		function time$1(args) {
			return new RegExp(`^${timeSource(args)}$`);
		}
		function datetime$1(args) {
			const time = timeSource({ precision: args.precision });
			const opts = ["Z"];
			if (args.local) opts.push("");
			if (args.offset) opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
			const timeRegex = `${time}(?:${opts.join("|")})`;
			return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
		}
		const string$1 = (params) => {
			const regex = params ? `[\\s\\S]{${params?.minimum ?? 0},${params?.maximum ?? ""}}` : `[\\s\\S]*`;
			return new RegExp(`^${regex}$`);
		};
		const integer = /^-?\d+$/;
		const number$1 = /^-?\d+(?:\.\d+)?$/;
		const boolean$1 = /^(?:true|false)$/i;
		const _undefined$2 = /^undefined$/i;
		const lowercase = /^[^A-Z]*$/;
		const uppercase = /^[^a-z]*$/;
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/checks.js
		const $ZodCheck = /*@__PURE__*/ $constructor("$ZodCheck", (inst, def) => {
			var _a;
			inst._zod ?? (inst._zod = {});
			inst._zod.def = def;
			(_a = inst._zod).onattach ?? (_a.onattach = []);
		});
		const numericOriginMap = {
			number: "number",
			bigint: "bigint",
			object: "date"
		};
		const $ZodCheckLessThan = /*@__PURE__*/ $constructor("$ZodCheckLessThan", (inst, def) => {
			$ZodCheck.init(inst, def);
			const origin = numericOriginMap[typeof def.value];
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				const curr = (def.inclusive ? bag.maximum : bag.exclusiveMaximum) ?? Number.POSITIVE_INFINITY;
				if (def.value < curr) if (def.inclusive) bag.maximum = def.value;
				else bag.exclusiveMaximum = def.value;
			});
			inst._zod.check = (payload) => {
				if (def.inclusive ? payload.value <= def.value : payload.value < def.value) return;
				payload.issues.push({
					origin,
					code: "too_big",
					maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
					input: payload.value,
					inclusive: def.inclusive,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckGreaterThan = /*@__PURE__*/ $constructor("$ZodCheckGreaterThan", (inst, def) => {
			$ZodCheck.init(inst, def);
			const origin = numericOriginMap[typeof def.value];
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				const curr = (def.inclusive ? bag.minimum : bag.exclusiveMinimum) ?? Number.NEGATIVE_INFINITY;
				if (def.value > curr) if (def.inclusive) bag.minimum = def.value;
				else bag.exclusiveMinimum = def.value;
			});
			inst._zod.check = (payload) => {
				if (def.inclusive ? payload.value >= def.value : payload.value > def.value) return;
				payload.issues.push({
					origin,
					code: "too_small",
					minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
					input: payload.value,
					inclusive: def.inclusive,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckMultipleOf = /*@__PURE__*/ $constructor("$ZodCheckMultipleOf", (inst, def) => {
			$ZodCheck.init(inst, def);
			inst._zod.onattach.push((inst) => {
				var _a;
				(_a = inst._zod.bag).multipleOf ?? (_a.multipleOf = def.value);
			});
			inst._zod.check = (payload) => {
				if (typeof payload.value !== typeof def.value) throw new Error("Cannot mix number and bigint in multiple_of check.");
				if (typeof payload.value === "bigint" ? payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0) return;
				payload.issues.push({
					origin: typeof payload.value,
					code: "not_multiple_of",
					divisor: def.value,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckNumberFormat = /*@__PURE__*/ $constructor("$ZodCheckNumberFormat", (inst, def) => {
			$ZodCheck.init(inst, def);
			def.format = def.format || "float64";
			const isInt = def.format?.includes("int");
			const origin = isInt ? "int" : "number";
			const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				bag.format = def.format;
				bag.minimum = minimum;
				bag.maximum = maximum;
				if (isInt) bag.pattern = integer;
			});
			inst._zod.check = (payload) => {
				const input = payload.value;
				if (isInt) {
					if (!Number.isInteger(input)) {
						payload.issues.push({
							expected: origin,
							format: def.format,
							code: "invalid_type",
							continue: false,
							input,
							inst
						});
						return;
					}
					if (!Number.isSafeInteger(input)) {
						if (input > 0) payload.issues.push({
							input,
							code: "too_big",
							maximum: Number.MAX_SAFE_INTEGER,
							note: "Integers must be within the safe integer range.",
							inst,
							origin,
							inclusive: true,
							continue: !def.abort
						});
						else payload.issues.push({
							input,
							code: "too_small",
							minimum: Number.MIN_SAFE_INTEGER,
							note: "Integers must be within the safe integer range.",
							inst,
							origin,
							inclusive: true,
							continue: !def.abort
						});
						return;
					}
				}
				if (input < minimum) payload.issues.push({
					origin: "number",
					input,
					code: "too_small",
					minimum,
					inclusive: true,
					inst,
					continue: !def.abort
				});
				if (input > maximum) payload.issues.push({
					origin: "number",
					input,
					code: "too_big",
					maximum,
					inclusive: true,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckMaxLength = /*@__PURE__*/ $constructor("$ZodCheckMaxLength", (inst, def) => {
			var _a;
			$ZodCheck.init(inst, def);
			(_a = inst._zod.def).when ?? (_a.when = (payload) => {
				const val = payload.value;
				return !nullish(val) && val.length !== void 0;
			});
			inst._zod.onattach.push((inst) => {
				const curr = inst._zod.bag.maximum ?? Number.POSITIVE_INFINITY;
				if (def.maximum < curr) inst._zod.bag.maximum = def.maximum;
			});
			inst._zod.check = (payload) => {
				const input = payload.value;
				if (input.length <= def.maximum) return;
				const origin = getLengthableOrigin(input);
				payload.issues.push({
					origin,
					code: "too_big",
					maximum: def.maximum,
					inclusive: true,
					input,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckMinLength = /*@__PURE__*/ $constructor("$ZodCheckMinLength", (inst, def) => {
			var _a;
			$ZodCheck.init(inst, def);
			(_a = inst._zod.def).when ?? (_a.when = (payload) => {
				const val = payload.value;
				return !nullish(val) && val.length !== void 0;
			});
			inst._zod.onattach.push((inst) => {
				const curr = inst._zod.bag.minimum ?? Number.NEGATIVE_INFINITY;
				if (def.minimum > curr) inst._zod.bag.minimum = def.minimum;
			});
			inst._zod.check = (payload) => {
				const input = payload.value;
				if (input.length >= def.minimum) return;
				const origin = getLengthableOrigin(input);
				payload.issues.push({
					origin,
					code: "too_small",
					minimum: def.minimum,
					inclusive: true,
					input,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckLengthEquals = /*@__PURE__*/ $constructor("$ZodCheckLengthEquals", (inst, def) => {
			var _a;
			$ZodCheck.init(inst, def);
			(_a = inst._zod.def).when ?? (_a.when = (payload) => {
				const val = payload.value;
				return !nullish(val) && val.length !== void 0;
			});
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				bag.minimum = def.length;
				bag.maximum = def.length;
				bag.length = def.length;
			});
			inst._zod.check = (payload) => {
				const input = payload.value;
				const length = input.length;
				if (length === def.length) return;
				const origin = getLengthableOrigin(input);
				const tooBig = length > def.length;
				payload.issues.push({
					origin,
					...tooBig ? {
						code: "too_big",
						maximum: def.length
					} : {
						code: "too_small",
						minimum: def.length
					},
					inclusive: true,
					exact: true,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckStringFormat = /*@__PURE__*/ $constructor("$ZodCheckStringFormat", (inst, def) => {
			var _a, _b;
			$ZodCheck.init(inst, def);
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				bag.format = def.format;
				if (def.pattern) {
					bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
					bag.patterns.add(def.pattern);
				}
			});
			if (def.pattern) (_a = inst._zod).check ?? (_a.check = (payload) => {
				def.pattern.lastIndex = 0;
				if (def.pattern.test(payload.value)) return;
				payload.issues.push({
					origin: "string",
					code: "invalid_format",
					format: def.format,
					input: payload.value,
					...def.pattern ? { pattern: def.pattern.toString() } : {},
					inst,
					continue: !def.abort
				});
			});
			else (_b = inst._zod).check ?? (_b.check = () => {});
		});
		const $ZodCheckRegex = /*@__PURE__*/ $constructor("$ZodCheckRegex", (inst, def) => {
			$ZodCheckStringFormat.init(inst, def);
			inst._zod.check = (payload) => {
				def.pattern.lastIndex = 0;
				if (def.pattern.test(payload.value)) return;
				payload.issues.push({
					origin: "string",
					code: "invalid_format",
					format: "regex",
					input: payload.value,
					pattern: def.pattern.toString(),
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckLowerCase = /*@__PURE__*/ $constructor("$ZodCheckLowerCase", (inst, def) => {
			def.pattern ?? (def.pattern = lowercase);
			$ZodCheckStringFormat.init(inst, def);
		});
		const $ZodCheckUpperCase = /*@__PURE__*/ $constructor("$ZodCheckUpperCase", (inst, def) => {
			def.pattern ?? (def.pattern = uppercase);
			$ZodCheckStringFormat.init(inst, def);
		});
		const $ZodCheckIncludes = /*@__PURE__*/ $constructor("$ZodCheckIncludes", (inst, def) => {
			$ZodCheck.init(inst, def);
			const escapedRegex = escapeRegex(def.includes);
			const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position}}${escapedRegex}` : escapedRegex);
			def.pattern = pattern;
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
				bag.patterns.add(pattern);
			});
			inst._zod.check = (payload) => {
				if (payload.value.includes(def.includes, def.position)) return;
				payload.issues.push({
					origin: "string",
					code: "invalid_format",
					format: "includes",
					includes: def.includes,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckStartsWith = /*@__PURE__*/ $constructor("$ZodCheckStartsWith", (inst, def) => {
			$ZodCheck.init(inst, def);
			const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
			def.pattern ?? (def.pattern = pattern);
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
				bag.patterns.add(pattern);
			});
			inst._zod.check = (payload) => {
				if (payload.value.startsWith(def.prefix)) return;
				payload.issues.push({
					origin: "string",
					code: "invalid_format",
					format: "starts_with",
					prefix: def.prefix,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckEndsWith = /*@__PURE__*/ $constructor("$ZodCheckEndsWith", (inst, def) => {
			$ZodCheck.init(inst, def);
			const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
			def.pattern ?? (def.pattern = pattern);
			inst._zod.onattach.push((inst) => {
				const bag = inst._zod.bag;
				bag.patterns ?? (bag.patterns = /* @__PURE__ */ new Set());
				bag.patterns.add(pattern);
			});
			inst._zod.check = (payload) => {
				if (payload.value.endsWith(def.suffix)) return;
				payload.issues.push({
					origin: "string",
					code: "invalid_format",
					format: "ends_with",
					suffix: def.suffix,
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodCheckOverwrite = /*@__PURE__*/ $constructor("$ZodCheckOverwrite", (inst, def) => {
			$ZodCheck.init(inst, def);
			inst._zod.check = (payload) => {
				payload.value = def.tx(payload.value);
			};
		});
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/doc.js
		var Doc = class {
			constructor(args = []) {
				this.content = [];
				this.indent = 0;
				if (this) this.args = args;
			}
			indented(fn) {
				this.indent += 1;
				fn(this);
				this.indent -= 1;
			}
			write(arg) {
				if (typeof arg === "function") {
					arg(this, { execution: "sync" });
					arg(this, { execution: "async" });
					return;
				}
				const lines = arg.split("\n").filter((x) => x);
				const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
				const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
				for (const line of dedented) this.content.push(line);
			}
			compile() {
				const F = Function;
				const args = this?.args;
				const lines = [...(this?.content ?? [``]).map((x) => `  ${x}`)];
				return new F(...args, lines.join("\n"));
			}
		};
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/versions.js
		const version = {
			major: 4,
			minor: 4,
			patch: 3
		};
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/schemas.js
		const $ZodType = /*@__PURE__*/ $constructor("$ZodType", (inst, def) => {
			var _a;
			inst ?? (inst = {});
			inst._zod.def = def;
			inst._zod.bag = inst._zod.bag || {};
			inst._zod.version = version;
			const checks = [...inst._zod.def.checks ?? []];
			if (inst._zod.traits.has("$ZodCheck")) checks.unshift(inst);
			for (const ch of checks) for (const fn of ch._zod.onattach) fn(inst);
			if (checks.length === 0) {
				(_a = inst._zod).deferred ?? (_a.deferred = []);
				inst._zod.deferred?.push(() => {
					inst._zod.run = inst._zod.parse;
				});
			} else {
				const runChecks = (payload, checks, ctx) => {
					let isAborted = aborted(payload);
					let asyncResult;
					for (const ch of checks) {
						if (ch._zod.def.when) {
							if (explicitlyAborted(payload)) continue;
							if (!ch._zod.def.when(payload)) continue;
						} else if (isAborted) continue;
						const currLen = payload.issues.length;
						const _ = ch._zod.check(payload);
						if (_ instanceof Promise && ctx?.async === false) throw new $ZodAsyncError();
						if (asyncResult || _ instanceof Promise) asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
							await _;
							if (payload.issues.length === currLen) return;
							if (!isAborted) isAborted = aborted(payload, currLen);
						});
						else {
							if (payload.issues.length === currLen) continue;
							if (!isAborted) isAborted = aborted(payload, currLen);
						}
					}
					if (asyncResult) return asyncResult.then(() => {
						return payload;
					});
					return payload;
				};
				const handleCanaryResult = (canary, payload, ctx) => {
					if (aborted(canary)) {
						canary.aborted = true;
						return canary;
					}
					const checkResult = runChecks(payload, checks, ctx);
					if (checkResult instanceof Promise) {
						if (ctx.async === false) throw new $ZodAsyncError();
						return checkResult.then((checkResult) => inst._zod.parse(checkResult, ctx));
					}
					return inst._zod.parse(checkResult, ctx);
				};
				inst._zod.run = (payload, ctx) => {
					if (ctx.skipChecks) return inst._zod.parse(payload, ctx);
					if (ctx.direction === "backward") {
						const canary = inst._zod.parse({
							value: payload.value,
							issues: []
						}, {
							...ctx,
							skipChecks: true
						});
						if (canary instanceof Promise) return canary.then((canary) => {
							return handleCanaryResult(canary, payload, ctx);
						});
						return handleCanaryResult(canary, payload, ctx);
					}
					const result = inst._zod.parse(payload, ctx);
					if (result instanceof Promise) {
						if (ctx.async === false) throw new $ZodAsyncError();
						return result.then((result) => runChecks(result, checks, ctx));
					}
					return runChecks(result, checks, ctx);
				};
			}
			defineLazy(inst, "~standard", () => ({
				validate: (value) => {
					try {
						const r = safeParse$1(inst, value);
						return r.success ? { value: r.data } : { issues: r.error?.issues };
					} catch (_) {
						return safeParseAsync$1(inst, value).then((r) => r.success ? { value: r.data } : { issues: r.error?.issues });
					}
				},
				vendor: "zod",
				version: 1
			}));
		});
		const $ZodString = /*@__PURE__*/ $constructor("$ZodString", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.pattern = [...inst?._zod.bag?.patterns ?? []].pop() ?? string$1(inst._zod.bag);
			inst._zod.parse = (payload, _) => {
				if (def.coerce) try {
					payload.value = String(payload.value);
				} catch (_) {}
				if (typeof payload.value === "string") return payload;
				payload.issues.push({
					expected: "string",
					code: "invalid_type",
					input: payload.value,
					inst
				});
				return payload;
			};
		});
		const $ZodStringFormat = /*@__PURE__*/ $constructor("$ZodStringFormat", (inst, def) => {
			$ZodCheckStringFormat.init(inst, def);
			$ZodString.init(inst, def);
		});
		const $ZodGUID = /*@__PURE__*/ $constructor("$ZodGUID", (inst, def) => {
			def.pattern ?? (def.pattern = guid);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodUUID = /*@__PURE__*/ $constructor("$ZodUUID", (inst, def) => {
			if (def.version) {
				const v = {
					v1: 1,
					v2: 2,
					v3: 3,
					v4: 4,
					v5: 5,
					v6: 6,
					v7: 7,
					v8: 8
				}[def.version];
				if (v === void 0) throw new Error(`Invalid UUID version: "${def.version}"`);
				def.pattern ?? (def.pattern = uuid(v));
			} else def.pattern ?? (def.pattern = uuid());
			$ZodStringFormat.init(inst, def);
		});
		const $ZodEmail = /*@__PURE__*/ $constructor("$ZodEmail", (inst, def) => {
			def.pattern ?? (def.pattern = email);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodURL = /*@__PURE__*/ $constructor("$ZodURL", (inst, def) => {
			$ZodStringFormat.init(inst, def);
			inst._zod.check = (payload) => {
				try {
					const trimmed = payload.value.trim();
					if (!def.normalize && def.protocol?.source === httpProtocol.source) {
						if (!/^https?:\/\//i.test(trimmed)) {
							payload.issues.push({
								code: "invalid_format",
								format: "url",
								note: "Invalid URL format",
								input: payload.value,
								inst,
								continue: !def.abort
							});
							return;
						}
					}
					const url = new URL(trimmed);
					if (def.hostname) {
						def.hostname.lastIndex = 0;
						if (!def.hostname.test(url.hostname)) payload.issues.push({
							code: "invalid_format",
							format: "url",
							note: "Invalid hostname",
							pattern: def.hostname.source,
							input: payload.value,
							inst,
							continue: !def.abort
						});
					}
					if (def.protocol) {
						def.protocol.lastIndex = 0;
						if (!def.protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol)) payload.issues.push({
							code: "invalid_format",
							format: "url",
							note: "Invalid protocol",
							pattern: def.protocol.source,
							input: payload.value,
							inst,
							continue: !def.abort
						});
					}
					if (def.normalize) payload.value = url.href;
					else payload.value = trimmed;
					return;
				} catch (_) {
					payload.issues.push({
						code: "invalid_format",
						format: "url",
						input: payload.value,
						inst,
						continue: !def.abort
					});
				}
			};
		});
		const $ZodEmoji = /*@__PURE__*/ $constructor("$ZodEmoji", (inst, def) => {
			def.pattern ?? (def.pattern = emoji());
			$ZodStringFormat.init(inst, def);
		});
		const $ZodNanoID = /*@__PURE__*/ $constructor("$ZodNanoID", (inst, def) => {
			def.pattern ?? (def.pattern = nanoid);
			$ZodStringFormat.init(inst, def);
		});
		/**
		* @deprecated CUID v1 is deprecated by its authors due to information leakage
		* (timestamps embedded in the id). Use {@link $ZodCUID2} instead.
		* See https://github.com/paralleldrive/cuid.
		*/
		const $ZodCUID = /*@__PURE__*/ $constructor("$ZodCUID", (inst, def) => {
			def.pattern ?? (def.pattern = cuid);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodCUID2 = /*@__PURE__*/ $constructor("$ZodCUID2", (inst, def) => {
			def.pattern ?? (def.pattern = cuid2);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodULID = /*@__PURE__*/ $constructor("$ZodULID", (inst, def) => {
			def.pattern ?? (def.pattern = ulid);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodXID = /*@__PURE__*/ $constructor("$ZodXID", (inst, def) => {
			def.pattern ?? (def.pattern = xid);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodKSUID = /*@__PURE__*/ $constructor("$ZodKSUID", (inst, def) => {
			def.pattern ?? (def.pattern = ksuid);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodISODateTime = /*@__PURE__*/ $constructor("$ZodISODateTime", (inst, def) => {
			def.pattern ?? (def.pattern = datetime$1(def));
			$ZodStringFormat.init(inst, def);
		});
		const $ZodISODate = /*@__PURE__*/ $constructor("$ZodISODate", (inst, def) => {
			def.pattern ?? (def.pattern = date$1);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodISOTime = /*@__PURE__*/ $constructor("$ZodISOTime", (inst, def) => {
			def.pattern ?? (def.pattern = time$1(def));
			$ZodStringFormat.init(inst, def);
		});
		const $ZodISODuration = /*@__PURE__*/ $constructor("$ZodISODuration", (inst, def) => {
			def.pattern ?? (def.pattern = duration$1);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodIPv4 = /*@__PURE__*/ $constructor("$ZodIPv4", (inst, def) => {
			def.pattern ?? (def.pattern = ipv4);
			$ZodStringFormat.init(inst, def);
			inst._zod.bag.format = `ipv4`;
		});
		const $ZodIPv6 = /*@__PURE__*/ $constructor("$ZodIPv6", (inst, def) => {
			def.pattern ?? (def.pattern = ipv6);
			$ZodStringFormat.init(inst, def);
			inst._zod.bag.format = `ipv6`;
			inst._zod.check = (payload) => {
				try {
					new URL(`http://[${payload.value}]`);
				} catch {
					payload.issues.push({
						code: "invalid_format",
						format: "ipv6",
						input: payload.value,
						inst,
						continue: !def.abort
					});
				}
			};
		});
		const $ZodCIDRv4 = /*@__PURE__*/ $constructor("$ZodCIDRv4", (inst, def) => {
			def.pattern ?? (def.pattern = cidrv4);
			$ZodStringFormat.init(inst, def);
		});
		const $ZodCIDRv6 = /*@__PURE__*/ $constructor("$ZodCIDRv6", (inst, def) => {
			def.pattern ?? (def.pattern = cidrv6);
			$ZodStringFormat.init(inst, def);
			inst._zod.check = (payload) => {
				const parts = payload.value.split("/");
				try {
					if (parts.length !== 2) throw new Error();
					const [address, prefix] = parts;
					if (!prefix) throw new Error();
					const prefixNum = Number(prefix);
					if (`${prefixNum}` !== prefix) throw new Error();
					if (prefixNum < 0 || prefixNum > 128) throw new Error();
					new URL(`http://[${address}]`);
				} catch {
					payload.issues.push({
						code: "invalid_format",
						format: "cidrv6",
						input: payload.value,
						inst,
						continue: !def.abort
					});
				}
			};
		});
		function isValidBase64(data) {
			if (data === "") return true;
			if (/\s/.test(data)) return false;
			if (data.length % 4 !== 0) return false;
			try {
				atob(data);
				return true;
			} catch {
				return false;
			}
		}
		const $ZodBase64 = /*@__PURE__*/ $constructor("$ZodBase64", (inst, def) => {
			def.pattern ?? (def.pattern = base64);
			$ZodStringFormat.init(inst, def);
			inst._zod.bag.contentEncoding = "base64";
			inst._zod.check = (payload) => {
				if (isValidBase64(payload.value)) return;
				payload.issues.push({
					code: "invalid_format",
					format: "base64",
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		function isValidBase64URL(data) {
			if (!base64url.test(data)) return false;
			const base64 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
			return isValidBase64(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
		}
		const $ZodBase64URL = /*@__PURE__*/ $constructor("$ZodBase64URL", (inst, def) => {
			def.pattern ?? (def.pattern = base64url);
			$ZodStringFormat.init(inst, def);
			inst._zod.bag.contentEncoding = "base64url";
			inst._zod.check = (payload) => {
				if (isValidBase64URL(payload.value)) return;
				payload.issues.push({
					code: "invalid_format",
					format: "base64url",
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodE164 = /*@__PURE__*/ $constructor("$ZodE164", (inst, def) => {
			def.pattern ?? (def.pattern = e164);
			$ZodStringFormat.init(inst, def);
		});
		function isValidJWT(token, algorithm = null) {
			try {
				const tokensParts = token.split(".");
				if (tokensParts.length !== 3) return false;
				const [header] = tokensParts;
				if (!header) return false;
				const parsedHeader = JSON.parse(atob(header));
				if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT") return false;
				if (!parsedHeader.alg) return false;
				if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm)) return false;
				return true;
			} catch {
				return false;
			}
		}
		const $ZodJWT = /*@__PURE__*/ $constructor("$ZodJWT", (inst, def) => {
			$ZodStringFormat.init(inst, def);
			inst._zod.check = (payload) => {
				if (isValidJWT(payload.value, def.alg)) return;
				payload.issues.push({
					code: "invalid_format",
					format: "jwt",
					input: payload.value,
					inst,
					continue: !def.abort
				});
			};
		});
		const $ZodNumber = /*@__PURE__*/ $constructor("$ZodNumber", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.pattern = inst._zod.bag.pattern ?? number$1;
			inst._zod.parse = (payload, _ctx) => {
				if (def.coerce) try {
					payload.value = Number(payload.value);
				} catch (_) {}
				const input = payload.value;
				if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) return payload;
				const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? "Infinity" : void 0 : void 0;
				payload.issues.push({
					expected: "number",
					code: "invalid_type",
					input,
					inst,
					...received ? { received } : {}
				});
				return payload;
			};
		});
		const $ZodNumberFormat = /*@__PURE__*/ $constructor("$ZodNumberFormat", (inst, def) => {
			$ZodCheckNumberFormat.init(inst, def);
			$ZodNumber.init(inst, def);
		});
		const $ZodBoolean = /*@__PURE__*/ $constructor("$ZodBoolean", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.pattern = boolean$1;
			inst._zod.parse = (payload, _ctx) => {
				if (def.coerce) try {
					payload.value = Boolean(payload.value);
				} catch (_) {}
				const input = payload.value;
				if (typeof input === "boolean") return payload;
				payload.issues.push({
					expected: "boolean",
					code: "invalid_type",
					input,
					inst
				});
				return payload;
			};
		});
		const $ZodUndefined = /*@__PURE__*/ $constructor("$ZodUndefined", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.pattern = _undefined$2;
			inst._zod.values = new Set([void 0]);
			inst._zod.parse = (payload, _ctx) => {
				const input = payload.value;
				if (typeof input === "undefined") return payload;
				payload.issues.push({
					expected: "undefined",
					code: "invalid_type",
					input,
					inst
				});
				return payload;
			};
		});
		const $ZodUnknown = /*@__PURE__*/ $constructor("$ZodUnknown", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.parse = (payload) => payload;
		});
		const $ZodNever = /*@__PURE__*/ $constructor("$ZodNever", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.parse = (payload, _ctx) => {
				payload.issues.push({
					expected: "never",
					code: "invalid_type",
					input: payload.value,
					inst
				});
				return payload;
			};
		});
		function handleArrayResult(result, final, index) {
			if (result.issues.length) final.issues.push(...prefixIssues(index, result.issues));
			final.value[index] = result.value;
		}
		const $ZodArray = /*@__PURE__*/ $constructor("$ZodArray", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.parse = (payload, ctx) => {
				const input = payload.value;
				if (!Array.isArray(input)) {
					payload.issues.push({
						expected: "array",
						code: "invalid_type",
						input,
						inst
					});
					return payload;
				}
				payload.value = Array(input.length);
				const proms = [];
				for (let i = 0; i < input.length; i++) {
					const item = input[i];
					const result = def.element._zod.run({
						value: item,
						issues: []
					}, ctx);
					if (result instanceof Promise) proms.push(result.then((result) => handleArrayResult(result, payload, i)));
					else handleArrayResult(result, payload, i);
				}
				if (proms.length) return Promise.all(proms).then(() => payload);
				return payload;
			};
		});
		function handlePropertyResult(result, final, key, input, isOptionalIn, isOptionalOut) {
			const isPresent = key in input;
			if (result.issues.length) {
				if (isOptionalIn && isOptionalOut && !isPresent) return;
				final.issues.push(...prefixIssues(key, result.issues));
			}
			if (!isPresent && !isOptionalIn) {
				if (!result.issues.length) final.issues.push({
					code: "invalid_type",
					expected: "nonoptional",
					input: void 0,
					path: [key]
				});
				return;
			}
			if (result.value === void 0) {
				if (isPresent) final.value[key] = void 0;
			} else final.value[key] = result.value;
		}
		function normalizeDef(def) {
			const keys = Object.keys(def.shape);
			for (const k of keys) if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) throw new Error(`Invalid element at key "${k}": expected a Zod schema`);
			const okeys = optionalKeys(def.shape);
			return {
				...def,
				keys,
				keySet: new Set(keys),
				numKeys: keys.length,
				optionalKeys: new Set(okeys)
			};
		}
		function handleCatchall(proms, input, payload, ctx, def, inst) {
			const unrecognized = [];
			const keySet = def.keySet;
			const _catchall = def.catchall._zod;
			const t = _catchall.def.type;
			const isOptionalIn = _catchall.optin === "optional";
			const isOptionalOut = _catchall.optout === "optional";
			for (const key in input) {
				if (key === "__proto__") continue;
				if (keySet.has(key)) continue;
				if (t === "never") {
					unrecognized.push(key);
					continue;
				}
				const r = _catchall.run({
					value: input[key],
					issues: []
				}, ctx);
				if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut)));
				else handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut);
			}
			if (unrecognized.length) payload.issues.push({
				code: "unrecognized_keys",
				keys: unrecognized,
				input,
				inst
			});
			if (!proms.length) return payload;
			return Promise.all(proms).then(() => {
				return payload;
			});
		}
		const $ZodObject = /*@__PURE__*/ $constructor("$ZodObject", (inst, def) => {
			$ZodType.init(inst, def);
			if (!Object.getOwnPropertyDescriptor(def, "shape")?.get) {
				const sh = def.shape;
				Object.defineProperty(def, "shape", { get: () => {
					const newSh = { ...sh };
					Object.defineProperty(def, "shape", { value: newSh });
					return newSh;
				} });
			}
			const _normalized = cached(() => normalizeDef(def));
			defineLazy(inst._zod, "propValues", () => {
				const shape = def.shape;
				const propValues = {};
				for (const key in shape) {
					const field = shape[key]._zod;
					if (field.values) {
						propValues[key] ?? (propValues[key] = /* @__PURE__ */ new Set());
						for (const v of field.values) propValues[key].add(v);
					}
				}
				return propValues;
			});
			const isObject$1 = isObject;
			const catchall = def.catchall;
			let value;
			inst._zod.parse = (payload, ctx) => {
				value ?? (value = _normalized.value);
				const input = payload.value;
				if (!isObject$1(input)) {
					payload.issues.push({
						expected: "object",
						code: "invalid_type",
						input,
						inst
					});
					return payload;
				}
				payload.value = {};
				const proms = [];
				const shape = value.shape;
				for (const key of value.keys) {
					const el = shape[key];
					const isOptionalIn = el._zod.optin === "optional";
					const isOptionalOut = el._zod.optout === "optional";
					const r = el._zod.run({
						value: input[key],
						issues: []
					}, ctx);
					if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut)));
					else handlePropertyResult(r, payload, key, input, isOptionalIn, isOptionalOut);
				}
				if (!catchall) return proms.length ? Promise.all(proms).then(() => payload) : payload;
				return handleCatchall(proms, input, payload, ctx, _normalized.value, inst);
			};
		});
		const $ZodObjectJIT = /*@__PURE__*/ $constructor("$ZodObjectJIT", (inst, def) => {
			$ZodObject.init(inst, def);
			const superParse = inst._zod.parse;
			const _normalized = cached(() => normalizeDef(def));
			const generateFastpass = (shape) => {
				const doc = new Doc([
					"shape",
					"payload",
					"ctx"
				]);
				const normalized = _normalized.value;
				const parseStr = (key) => {
					const k = esc(key);
					return `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
				};
				doc.write(`const input = payload.value;`);
				const ids = Object.create(null);
				let counter = 0;
				for (const key of normalized.keys) ids[key] = `key_${counter++}`;
				doc.write(`const newResult = {};`);
				for (const key of normalized.keys) {
					const id = ids[key];
					const k = esc(key);
					const schema = shape[key];
					const isOptionalIn = schema?._zod?.optin === "optional";
					const isOptionalOut = schema?._zod?.optout === "optional";
					doc.write(`const ${id} = ${parseStr(key)};`);
					if (isOptionalIn && isOptionalOut) doc.write(`
        if (${id}.issues.length) {
          if (${k} in input) {
            payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
              ...iss,
              path: iss.path ? [${k}, ...iss.path] : [${k}]
            })));
          }
        }
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
					else if (!isOptionalIn) doc.write(`
        const ${id}_present = ${k} in input;
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
        }

        if (${id}_present) {
          if (${id}.value === undefined) {
            newResult[${k}] = undefined;
          } else {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
					else doc.write(`
        if (${id}.issues.length) {
          payload.issues = payload.issues.concat(${id}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${k}, ...iss.path] : [${k}]
          })));
        }
        
        if (${id}.value === undefined) {
          if (${k} in input) {
            newResult[${k}] = undefined;
          }
        } else {
          newResult[${k}] = ${id}.value;
        }
        
      `);
				}
				doc.write(`payload.value = newResult;`);
				doc.write(`return payload;`);
				const fn = doc.compile();
				return (payload, ctx) => fn(shape, payload, ctx);
			};
			let fastpass;
			const isObject$2 = isObject;
			const jit = !globalConfig.jitless;
			const fastEnabled = jit && allowsEval.value;
			const catchall = def.catchall;
			let value;
			inst._zod.parse = (payload, ctx) => {
				value ?? (value = _normalized.value);
				const input = payload.value;
				if (!isObject$2(input)) {
					payload.issues.push({
						expected: "object",
						code: "invalid_type",
						input,
						inst
					});
					return payload;
				}
				if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
					if (!fastpass) fastpass = generateFastpass(def.shape);
					payload = fastpass(payload, ctx);
					if (!catchall) return payload;
					return handleCatchall([], input, payload, ctx, value, inst);
				}
				return superParse(payload, ctx);
			};
		});
		function handleUnionResults(results, final, inst, ctx) {
			for (const result of results) if (result.issues.length === 0) {
				final.value = result.value;
				return final;
			}
			const nonaborted = results.filter((r) => !aborted(r));
			if (nonaborted.length === 1) {
				final.value = nonaborted[0].value;
				return nonaborted[0];
			}
			final.issues.push({
				code: "invalid_union",
				input: final.value,
				inst,
				errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
			});
			return final;
		}
		const $ZodUnion = /*@__PURE__*/ $constructor("$ZodUnion", (inst, def) => {
			$ZodType.init(inst, def);
			defineLazy(inst._zod, "optin", () => def.options.some((o) => o._zod.optin === "optional") ? "optional" : void 0);
			defineLazy(inst._zod, "optout", () => def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
			defineLazy(inst._zod, "values", () => {
				if (def.options.every((o) => o._zod.values)) return new Set(def.options.flatMap((option) => Array.from(option._zod.values)));
			});
			defineLazy(inst._zod, "pattern", () => {
				if (def.options.every((o) => o._zod.pattern)) {
					const patterns = def.options.map((o) => o._zod.pattern);
					return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
				}
			});
			const first = def.options.length === 1 ? def.options[0]._zod.run : null;
			inst._zod.parse = (payload, ctx) => {
				if (first) return first(payload, ctx);
				let async = false;
				const results = [];
				for (const option of def.options) {
					const result = option._zod.run({
						value: payload.value,
						issues: []
					}, ctx);
					if (result instanceof Promise) {
						results.push(result);
						async = true;
					} else {
						if (result.issues.length === 0) return result;
						results.push(result);
					}
				}
				if (!async) return handleUnionResults(results, payload, inst, ctx);
				return Promise.all(results).then((results) => {
					return handleUnionResults(results, payload, inst, ctx);
				});
			};
		});
		const $ZodIntersection = /*@__PURE__*/ $constructor("$ZodIntersection", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.parse = (payload, ctx) => {
				const input = payload.value;
				const left = def.left._zod.run({
					value: input,
					issues: []
				}, ctx);
				const right = def.right._zod.run({
					value: input,
					issues: []
				}, ctx);
				if (left instanceof Promise || right instanceof Promise) return Promise.all([left, right]).then(([left, right]) => {
					return handleIntersectionResults(payload, left, right);
				});
				return handleIntersectionResults(payload, left, right);
			};
		});
		function mergeValues(a, b) {
			if (a === b) return {
				valid: true,
				data: a
			};
			if (a instanceof Date && b instanceof Date && +a === +b) return {
				valid: true,
				data: a
			};
			if (isPlainObject(a) && isPlainObject(b)) {
				const bKeys = Object.keys(b);
				const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
				const newObj = {
					...a,
					...b
				};
				for (const key of sharedKeys) {
					const sharedValue = mergeValues(a[key], b[key]);
					if (!sharedValue.valid) return {
						valid: false,
						mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
					};
					newObj[key] = sharedValue.data;
				}
				return {
					valid: true,
					data: newObj
				};
			}
			if (Array.isArray(a) && Array.isArray(b)) {
				if (a.length !== b.length) return {
					valid: false,
					mergeErrorPath: []
				};
				const newArray = [];
				for (let index = 0; index < a.length; index++) {
					const itemA = a[index];
					const itemB = b[index];
					const sharedValue = mergeValues(itemA, itemB);
					if (!sharedValue.valid) return {
						valid: false,
						mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
					};
					newArray.push(sharedValue.data);
				}
				return {
					valid: true,
					data: newArray
				};
			}
			return {
				valid: false,
				mergeErrorPath: []
			};
		}
		function handleIntersectionResults(result, left, right) {
			const unrecKeys = /* @__PURE__ */ new Map();
			let unrecIssue;
			for (const iss of left.issues) if (iss.code === "unrecognized_keys") {
				unrecIssue ?? (unrecIssue = iss);
				for (const k of iss.keys) {
					if (!unrecKeys.has(k)) unrecKeys.set(k, {});
					unrecKeys.get(k).l = true;
				}
			} else result.issues.push(iss);
			for (const iss of right.issues) if (iss.code === "unrecognized_keys") for (const k of iss.keys) {
				if (!unrecKeys.has(k)) unrecKeys.set(k, {});
				unrecKeys.get(k).r = true;
			}
			else result.issues.push(iss);
			const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
			if (bothKeys.length && unrecIssue) result.issues.push({
				...unrecIssue,
				keys: bothKeys
			});
			if (aborted(result)) return result;
			const merged = mergeValues(left.value, right.value);
			if (!merged.valid) throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
			result.value = merged.data;
			return result;
		}
		const $ZodEnum = /*@__PURE__*/ $constructor("$ZodEnum", (inst, def) => {
			$ZodType.init(inst, def);
			const values = getEnumValues(def.entries);
			const valuesSet = new Set(values);
			inst._zod.values = valuesSet;
			inst._zod.pattern = new RegExp(`^(${values.filter((k) => propertyKeyTypes.has(typeof k)).map((o) => typeof o === "string" ? escapeRegex(o) : o.toString()).join("|")})$`);
			inst._zod.parse = (payload, _ctx) => {
				const input = payload.value;
				if (valuesSet.has(input)) return payload;
				payload.issues.push({
					code: "invalid_value",
					values,
					input,
					inst
				});
				return payload;
			};
		});
		const $ZodTransform = /*@__PURE__*/ $constructor("$ZodTransform", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.optin = "optional";
			inst._zod.parse = (payload, ctx) => {
				if (ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
				const _out = def.transform(payload.value, payload);
				if (ctx.async) return (_out instanceof Promise ? _out : Promise.resolve(_out)).then((output) => {
					payload.value = output;
					payload.fallback = true;
					return payload;
				});
				if (_out instanceof Promise) throw new $ZodAsyncError();
				payload.value = _out;
				payload.fallback = true;
				return payload;
			};
		});
		function handleOptionalResult(result, input) {
			if (input === void 0 && (result.issues.length || result.fallback)) return {
				issues: [],
				value: void 0
			};
			return result;
		}
		const $ZodOptional = /*@__PURE__*/ $constructor("$ZodOptional", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.optin = "optional";
			inst._zod.optout = "optional";
			defineLazy(inst._zod, "values", () => {
				return def.innerType._zod.values ? new Set([...def.innerType._zod.values, void 0]) : void 0;
			});
			defineLazy(inst._zod, "pattern", () => {
				const pattern = def.innerType._zod.pattern;
				return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
			});
			inst._zod.parse = (payload, ctx) => {
				if (def.innerType._zod.optin === "optional") {
					const input = payload.value;
					const result = def.innerType._zod.run(payload, ctx);
					if (result instanceof Promise) return result.then((r) => handleOptionalResult(r, input));
					return handleOptionalResult(result, input);
				}
				if (payload.value === void 0) return payload;
				return def.innerType._zod.run(payload, ctx);
			};
		});
		const $ZodExactOptional = /*@__PURE__*/ $constructor("$ZodExactOptional", (inst, def) => {
			$ZodOptional.init(inst, def);
			defineLazy(inst._zod, "values", () => def.innerType._zod.values);
			defineLazy(inst._zod, "pattern", () => def.innerType._zod.pattern);
			inst._zod.parse = (payload, ctx) => {
				return def.innerType._zod.run(payload, ctx);
			};
		});
		const $ZodNullable = /*@__PURE__*/ $constructor("$ZodNullable", (inst, def) => {
			$ZodType.init(inst, def);
			defineLazy(inst._zod, "optin", () => def.innerType._zod.optin);
			defineLazy(inst._zod, "optout", () => def.innerType._zod.optout);
			defineLazy(inst._zod, "pattern", () => {
				const pattern = def.innerType._zod.pattern;
				return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
			});
			defineLazy(inst._zod, "values", () => {
				return def.innerType._zod.values ? new Set([...def.innerType._zod.values, null]) : void 0;
			});
			inst._zod.parse = (payload, ctx) => {
				if (payload.value === null) return payload;
				return def.innerType._zod.run(payload, ctx);
			};
		});
		const $ZodDefault = /*@__PURE__*/ $constructor("$ZodDefault", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.optin = "optional";
			defineLazy(inst._zod, "values", () => def.innerType._zod.values);
			inst._zod.parse = (payload, ctx) => {
				if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
				if (payload.value === void 0) {
					payload.value = def.defaultValue;
					/**
					* $ZodDefault returns the default value immediately in forward direction.
					* It doesn't pass the default value into the validator ("prefault"). There's no reason to pass the default value through validation. The validity of the default is enforced by TypeScript statically. Otherwise, it's the responsibility of the user to ensure the default is valid. In the case of pipes with divergent in/out types, you can specify the default on the `in` schema of your ZodPipe to set a "prefault" for the pipe.   */
					return payload;
				}
				const result = def.innerType._zod.run(payload, ctx);
				if (result instanceof Promise) return result.then((result) => handleDefaultResult(result, def));
				return handleDefaultResult(result, def);
			};
		});
		function handleDefaultResult(payload, def) {
			if (payload.value === void 0) payload.value = def.defaultValue;
			return payload;
		}
		const $ZodPrefault = /*@__PURE__*/ $constructor("$ZodPrefault", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.optin = "optional";
			defineLazy(inst._zod, "values", () => def.innerType._zod.values);
			inst._zod.parse = (payload, ctx) => {
				if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
				if (payload.value === void 0) payload.value = def.defaultValue;
				return def.innerType._zod.run(payload, ctx);
			};
		});
		const $ZodNonOptional = /*@__PURE__*/ $constructor("$ZodNonOptional", (inst, def) => {
			$ZodType.init(inst, def);
			defineLazy(inst._zod, "values", () => {
				const v = def.innerType._zod.values;
				return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
			});
			inst._zod.parse = (payload, ctx) => {
				const result = def.innerType._zod.run(payload, ctx);
				if (result instanceof Promise) return result.then((result) => handleNonOptionalResult(result, inst));
				return handleNonOptionalResult(result, inst);
			};
		});
		function handleNonOptionalResult(payload, inst) {
			if (!payload.issues.length && payload.value === void 0) payload.issues.push({
				code: "invalid_type",
				expected: "nonoptional",
				input: payload.value,
				inst
			});
			return payload;
		}
		const $ZodCatch = /*@__PURE__*/ $constructor("$ZodCatch", (inst, def) => {
			$ZodType.init(inst, def);
			inst._zod.optin = "optional";
			defineLazy(inst._zod, "optout", () => def.innerType._zod.optout);
			defineLazy(inst._zod, "values", () => def.innerType._zod.values);
			inst._zod.parse = (payload, ctx) => {
				if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
				const result = def.innerType._zod.run(payload, ctx);
				if (result instanceof Promise) return result.then((result) => {
					payload.value = result.value;
					if (result.issues.length) {
						payload.value = def.catchValue({
							...payload,
							error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
							input: payload.value
						});
						payload.issues = [];
						payload.fallback = true;
					}
					return payload;
				});
				payload.value = result.value;
				if (result.issues.length) {
					payload.value = def.catchValue({
						...payload,
						error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
						input: payload.value
					});
					payload.issues = [];
					payload.fallback = true;
				}
				return payload;
			};
		});
		const $ZodPipe = /*@__PURE__*/ $constructor("$ZodPipe", (inst, def) => {
			$ZodType.init(inst, def);
			defineLazy(inst._zod, "values", () => def.in._zod.values);
			defineLazy(inst._zod, "optin", () => def.in._zod.optin);
			defineLazy(inst._zod, "optout", () => def.out._zod.optout);
			defineLazy(inst._zod, "propValues", () => def.in._zod.propValues);
			inst._zod.parse = (payload, ctx) => {
				if (ctx.direction === "backward") {
					const right = def.out._zod.run(payload, ctx);
					if (right instanceof Promise) return right.then((right) => handlePipeResult(right, def.in, ctx));
					return handlePipeResult(right, def.in, ctx);
				}
				const left = def.in._zod.run(payload, ctx);
				if (left instanceof Promise) return left.then((left) => handlePipeResult(left, def.out, ctx));
				return handlePipeResult(left, def.out, ctx);
			};
		});
		function handlePipeResult(left, next, ctx) {
			if (left.issues.length) {
				left.aborted = true;
				return left;
			}
			return next._zod.run({
				value: left.value,
				issues: left.issues,
				fallback: left.fallback
			}, ctx);
		}
		const $ZodReadonly = /*@__PURE__*/ $constructor("$ZodReadonly", (inst, def) => {
			$ZodType.init(inst, def);
			defineLazy(inst._zod, "propValues", () => def.innerType._zod.propValues);
			defineLazy(inst._zod, "values", () => def.innerType._zod.values);
			defineLazy(inst._zod, "optin", () => def.innerType?._zod?.optin);
			defineLazy(inst._zod, "optout", () => def.innerType?._zod?.optout);
			inst._zod.parse = (payload, ctx) => {
				if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
				const result = def.innerType._zod.run(payload, ctx);
				if (result instanceof Promise) return result.then(handleReadonlyResult);
				return handleReadonlyResult(result);
			};
		});
		function handleReadonlyResult(payload) {
			payload.value = Object.freeze(payload.value);
			return payload;
		}
		const $ZodCustom = /*@__PURE__*/ $constructor("$ZodCustom", (inst, def) => {
			$ZodCheck.init(inst, def);
			$ZodType.init(inst, def);
			inst._zod.parse = (payload, _) => {
				return payload;
			};
			inst._zod.check = (payload) => {
				const input = payload.value;
				const r = def.fn(input);
				if (r instanceof Promise) return r.then((r) => handleRefineResult(r, payload, input, inst));
				handleRefineResult(r, payload, input, inst);
			};
		});
		function handleRefineResult(result, payload, input, inst) {
			if (!result) {
				const _iss = {
					code: "custom",
					input,
					inst,
					path: [...inst._zod.def.path ?? []],
					continue: !inst._zod.def.abort
				};
				if (inst._zod.def.params) _iss.params = inst._zod.def.params;
				payload.issues.push(issue(_iss));
			}
		}
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/registries.js
		var _a;
		var $ZodRegistry = class {
			constructor() {
				this._map = /* @__PURE__ */ new WeakMap();
				this._idmap = /* @__PURE__ */ new Map();
			}
			add(schema, ..._meta) {
				const meta = _meta[0];
				this._map.set(schema, meta);
				if (meta && typeof meta === "object" && "id" in meta) this._idmap.set(meta.id, schema);
				return this;
			}
			clear() {
				this._map = /* @__PURE__ */ new WeakMap();
				this._idmap = /* @__PURE__ */ new Map();
				return this;
			}
			remove(schema) {
				const meta = this._map.get(schema);
				if (meta && typeof meta === "object" && "id" in meta) this._idmap.delete(meta.id);
				this._map.delete(schema);
				return this;
			}
			get(schema) {
				const p = schema._zod.parent;
				if (p) {
					const pm = { ...this.get(p) ?? {} };
					delete pm.id;
					const f = {
						...pm,
						...this._map.get(schema)
					};
					return Object.keys(f).length ? f : void 0;
				}
				return this._map.get(schema);
			}
			has(schema) {
				return this._map.has(schema);
			}
		};
		function registry() {
			return new $ZodRegistry();
		}
		(_a = globalThis).__zod_globalRegistry ?? (_a.__zod_globalRegistry = registry());
		const globalRegistry = globalThis.__zod_globalRegistry;
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/api.js
		// @__NO_SIDE_EFFECTS__
		function _string(Class, params) {
			return new Class({
				type: "string",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _email(Class, params) {
			return new Class({
				type: "string",
				format: "email",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _guid(Class, params) {
			return new Class({
				type: "string",
				format: "guid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _uuid(Class, params) {
			return new Class({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _uuidv4(Class, params) {
			return new Class({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: false,
				version: "v4",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _uuidv6(Class, params) {
			return new Class({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: false,
				version: "v6",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _uuidv7(Class, params) {
			return new Class({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: false,
				version: "v7",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _url(Class, params) {
			return new Class({
				type: "string",
				format: "url",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _emoji(Class, params) {
			return new Class({
				type: "string",
				format: "emoji",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _nanoid(Class, params) {
			return new Class({
				type: "string",
				format: "nanoid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		/**
		* @deprecated CUID v1 is deprecated by its authors due to information leakage
		* (timestamps embedded in the id). Use {@link _cuid2} instead.
		* See https://github.com/paralleldrive/cuid.
		*/
		// @__NO_SIDE_EFFECTS__
		function _cuid(Class, params) {
			return new Class({
				type: "string",
				format: "cuid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _cuid2(Class, params) {
			return new Class({
				type: "string",
				format: "cuid2",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _ulid(Class, params) {
			return new Class({
				type: "string",
				format: "ulid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _xid(Class, params) {
			return new Class({
				type: "string",
				format: "xid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _ksuid(Class, params) {
			return new Class({
				type: "string",
				format: "ksuid",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _ipv4(Class, params) {
			return new Class({
				type: "string",
				format: "ipv4",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _ipv6(Class, params) {
			return new Class({
				type: "string",
				format: "ipv6",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _cidrv4(Class, params) {
			return new Class({
				type: "string",
				format: "cidrv4",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _cidrv6(Class, params) {
			return new Class({
				type: "string",
				format: "cidrv6",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _base64(Class, params) {
			return new Class({
				type: "string",
				format: "base64",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _base64url(Class, params) {
			return new Class({
				type: "string",
				format: "base64url",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _e164(Class, params) {
			return new Class({
				type: "string",
				format: "e164",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _jwt(Class, params) {
			return new Class({
				type: "string",
				format: "jwt",
				check: "string_format",
				abort: false,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _isoDateTime(Class, params) {
			return new Class({
				type: "string",
				format: "datetime",
				check: "string_format",
				offset: false,
				local: false,
				precision: null,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _isoDate(Class, params) {
			return new Class({
				type: "string",
				format: "date",
				check: "string_format",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _isoTime(Class, params) {
			return new Class({
				type: "string",
				format: "time",
				check: "string_format",
				precision: null,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _isoDuration(Class, params) {
			return new Class({
				type: "string",
				format: "duration",
				check: "string_format",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _number(Class, params) {
			return new Class({
				type: "number",
				checks: [],
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _int(Class, params) {
			return new Class({
				type: "number",
				check: "number_format",
				abort: false,
				format: "safeint",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _boolean(Class, params) {
			return new Class({
				type: "boolean",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _undefined$1(Class, params) {
			return new Class({
				type: "undefined",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _unknown(Class) {
			return new Class({ type: "unknown" });
		}
		// @__NO_SIDE_EFFECTS__
		function _never(Class, params) {
			return new Class({
				type: "never",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _lt(value, params) {
			return new $ZodCheckLessThan({
				check: "less_than",
				...normalizeParams(params),
				value,
				inclusive: false
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _lte(value, params) {
			return new $ZodCheckLessThan({
				check: "less_than",
				...normalizeParams(params),
				value,
				inclusive: true
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _gt(value, params) {
			return new $ZodCheckGreaterThan({
				check: "greater_than",
				...normalizeParams(params),
				value,
				inclusive: false
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _gte(value, params) {
			return new $ZodCheckGreaterThan({
				check: "greater_than",
				...normalizeParams(params),
				value,
				inclusive: true
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _multipleOf(value, params) {
			return new $ZodCheckMultipleOf({
				check: "multiple_of",
				...normalizeParams(params),
				value
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _maxLength(maximum, params) {
			return new $ZodCheckMaxLength({
				check: "max_length",
				...normalizeParams(params),
				maximum
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _minLength(minimum, params) {
			return new $ZodCheckMinLength({
				check: "min_length",
				...normalizeParams(params),
				minimum
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _length(length, params) {
			return new $ZodCheckLengthEquals({
				check: "length_equals",
				...normalizeParams(params),
				length
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _regex(pattern, params) {
			return new $ZodCheckRegex({
				check: "string_format",
				format: "regex",
				...normalizeParams(params),
				pattern
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _lowercase(params) {
			return new $ZodCheckLowerCase({
				check: "string_format",
				format: "lowercase",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _uppercase(params) {
			return new $ZodCheckUpperCase({
				check: "string_format",
				format: "uppercase",
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _includes(includes, params) {
			return new $ZodCheckIncludes({
				check: "string_format",
				format: "includes",
				...normalizeParams(params),
				includes
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _startsWith(prefix, params) {
			return new $ZodCheckStartsWith({
				check: "string_format",
				format: "starts_with",
				...normalizeParams(params),
				prefix
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _endsWith(suffix, params) {
			return new $ZodCheckEndsWith({
				check: "string_format",
				format: "ends_with",
				...normalizeParams(params),
				suffix
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _overwrite(tx) {
			return new $ZodCheckOverwrite({
				check: "overwrite",
				tx
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _normalize(form) {
			return /* @__PURE__ */ _overwrite((input) => input.normalize(form));
		}
		// @__NO_SIDE_EFFECTS__
		function _trim() {
			return /* @__PURE__ */ _overwrite((input) => input.trim());
		}
		// @__NO_SIDE_EFFECTS__
		function _toLowerCase() {
			return /* @__PURE__ */ _overwrite((input) => input.toLowerCase());
		}
		// @__NO_SIDE_EFFECTS__
		function _toUpperCase() {
			return /* @__PURE__ */ _overwrite((input) => input.toUpperCase());
		}
		// @__NO_SIDE_EFFECTS__
		function _slugify() {
			return /* @__PURE__ */ _overwrite((input) => slugify(input));
		}
		// @__NO_SIDE_EFFECTS__
		function _array(Class, element, params) {
			return new Class({
				type: "array",
				element,
				...normalizeParams(params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _refine(Class, fn, _params) {
			return new Class({
				type: "custom",
				check: "custom",
				fn,
				...normalizeParams(_params)
			});
		}
		// @__NO_SIDE_EFFECTS__
		function _superRefine(fn, params) {
			const ch = /* @__PURE__ */ _check((payload) => {
				payload.addIssue = (issue$2) => {
					if (typeof issue$2 === "string") payload.issues.push(issue(issue$2, payload.value, ch._zod.def));
					else {
						const _issue = issue$2;
						if (_issue.fatal) _issue.continue = false;
						_issue.code ?? (_issue.code = "custom");
						_issue.input ?? (_issue.input = payload.value);
						_issue.inst ?? (_issue.inst = ch);
						_issue.continue ?? (_issue.continue = !ch._zod.def.abort);
						payload.issues.push(issue(_issue));
					}
				};
				return fn(payload.value, payload);
			}, params);
			return ch;
		}
		// @__NO_SIDE_EFFECTS__
		function _check(fn, params) {
			const ch = new $ZodCheck({
				check: "custom",
				...normalizeParams(params)
			});
			ch._zod.check = fn;
			return ch;
		}
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/to-json-schema.js
		function initializeContext(params) {
			let target = params?.target ?? "draft-2020-12";
			if (target === "draft-4") target = "draft-04";
			if (target === "draft-7") target = "draft-07";
			return {
				processors: params.processors ?? {},
				metadataRegistry: params?.metadata ?? globalRegistry,
				target,
				unrepresentable: params?.unrepresentable ?? "throw",
				override: params?.override ?? (() => {}),
				io: params?.io ?? "output",
				counter: 0,
				seen: /* @__PURE__ */ new Map(),
				cycles: params?.cycles ?? "ref",
				reused: params?.reused ?? "inline",
				external: params?.external ?? void 0
			};
		}
		function process(schema, ctx, _params = {
			path: [],
			schemaPath: []
		}) {
			var _a;
			const def = schema._zod.def;
			const seen = ctx.seen.get(schema);
			if (seen) {
				seen.count++;
				if (_params.schemaPath.includes(schema)) seen.cycle = _params.path;
				return seen.schema;
			}
			const result = {
				schema: {},
				count: 1,
				cycle: void 0,
				path: _params.path
			};
			ctx.seen.set(schema, result);
			const overrideSchema = schema._zod.toJSONSchema?.();
			if (overrideSchema) result.schema = overrideSchema;
			else {
				const params = {
					..._params,
					schemaPath: [..._params.schemaPath, schema],
					path: _params.path
				};
				if (schema._zod.processJSONSchema) schema._zod.processJSONSchema(ctx, result.schema, params);
				else {
					const _json = result.schema;
					const processor = ctx.processors[def.type];
					if (!processor) throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
					processor(schema, ctx, _json, params);
				}
				const parent = schema._zod.parent;
				if (parent) {
					if (!result.ref) result.ref = parent;
					process(parent, ctx, params);
					ctx.seen.get(parent).isParent = true;
				}
			}
			const meta = ctx.metadataRegistry.get(schema);
			if (meta) Object.assign(result.schema, meta);
			if (ctx.io === "input" && isTransforming(schema)) {
				delete result.schema.examples;
				delete result.schema.default;
			}
			if (ctx.io === "input" && "_prefault" in result.schema) (_a = result.schema).default ?? (_a.default = result.schema._prefault);
			delete result.schema._prefault;
			return ctx.seen.get(schema).schema;
		}
		function extractDefs(ctx, schema) {
			const root = ctx.seen.get(schema);
			if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
			const idToSchema = /* @__PURE__ */ new Map();
			for (const entry of ctx.seen.entries()) {
				const id = ctx.metadataRegistry.get(entry[0])?.id;
				if (id) {
					const existing = idToSchema.get(id);
					if (existing && existing !== entry[0]) throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
					idToSchema.set(id, entry[0]);
				}
			}
			const makeURI = (entry) => {
				const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
				if (ctx.external) {
					const externalId = ctx.external.registry.get(entry[0])?.id;
					const uriGenerator = ctx.external.uri ?? ((id) => id);
					if (externalId) return { ref: uriGenerator(externalId) };
					const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
					entry[1].defId = id;
					return {
						defId: id,
						ref: `${uriGenerator("__shared")}#/${defsSegment}/${id}`
					};
				}
				if (entry[1] === root) return { ref: "#" };
				const defUriPrefix = `#/${defsSegment}/`;
				const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
				return {
					defId,
					ref: defUriPrefix + defId
				};
			};
			const extractToDef = (entry) => {
				if (entry[1].schema.$ref) return;
				const seen = entry[1];
				const { ref, defId } = makeURI(entry);
				seen.def = { ...seen.schema };
				if (defId) seen.defId = defId;
				const schema = seen.schema;
				for (const key in schema) delete schema[key];
				schema.$ref = ref;
			};
			if (ctx.cycles === "throw") for (const entry of ctx.seen.entries()) {
				const seen = entry[1];
				if (seen.cycle) throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
			}
			for (const entry of ctx.seen.entries()) {
				const seen = entry[1];
				if (schema === entry[0]) {
					extractToDef(entry);
					continue;
				}
				if (ctx.external) {
					const ext = ctx.external.registry.get(entry[0])?.id;
					if (schema !== entry[0] && ext) {
						extractToDef(entry);
						continue;
					}
				}
				if (ctx.metadataRegistry.get(entry[0])?.id) {
					extractToDef(entry);
					continue;
				}
				if (seen.cycle) {
					extractToDef(entry);
					continue;
				}
				if (seen.count > 1) {
					if (ctx.reused === "ref") {
						extractToDef(entry);
						continue;
					}
				}
			}
		}
		function finalize(ctx, schema) {
			const root = ctx.seen.get(schema);
			if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
			const flattenRef = (zodSchema) => {
				const seen = ctx.seen.get(zodSchema);
				if (seen.ref === null) return;
				const schema = seen.def ?? seen.schema;
				const _cached = { ...schema };
				const ref = seen.ref;
				seen.ref = null;
				if (ref) {
					flattenRef(ref);
					const refSeen = ctx.seen.get(ref);
					const refSchema = refSeen.schema;
					if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
						schema.allOf = schema.allOf ?? [];
						schema.allOf.push(refSchema);
					} else Object.assign(schema, refSchema);
					Object.assign(schema, _cached);
					if (zodSchema._zod.parent === ref) for (const key in schema) {
						if (key === "$ref" || key === "allOf") continue;
						if (!(key in _cached)) delete schema[key];
					}
					if (refSchema.$ref && refSeen.def) for (const key in schema) {
						if (key === "$ref" || key === "allOf") continue;
						if (key in refSeen.def && JSON.stringify(schema[key]) === JSON.stringify(refSeen.def[key])) delete schema[key];
					}
				}
				const parent = zodSchema._zod.parent;
				if (parent && parent !== ref) {
					flattenRef(parent);
					const parentSeen = ctx.seen.get(parent);
					if (parentSeen?.schema.$ref) {
						schema.$ref = parentSeen.schema.$ref;
						if (parentSeen.def) for (const key in schema) {
							if (key === "$ref" || key === "allOf") continue;
							if (key in parentSeen.def && JSON.stringify(schema[key]) === JSON.stringify(parentSeen.def[key])) delete schema[key];
						}
					}
				}
				ctx.override({
					zodSchema,
					jsonSchema: schema,
					path: seen.path ?? []
				});
			};
			for (const entry of [...ctx.seen.entries()].reverse()) flattenRef(entry[0]);
			const result = {};
			if (ctx.target === "draft-2020-12") result.$schema = "https://json-schema.org/draft/2020-12/schema";
			else if (ctx.target === "draft-07") result.$schema = "http://json-schema.org/draft-07/schema#";
			else if (ctx.target === "draft-04") result.$schema = "http://json-schema.org/draft-04/schema#";
			else if (ctx.target === "openapi-3.0") {}
			if (ctx.external?.uri) {
				const id = ctx.external.registry.get(schema)?.id;
				if (!id) throw new Error("Schema is missing an `id` property");
				result.$id = ctx.external.uri(id);
			}
			Object.assign(result, root.def ?? root.schema);
			const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
			if (rootMetaId !== void 0 && result.id === rootMetaId) delete result.id;
			const defs = ctx.external?.defs ?? {};
			for (const entry of ctx.seen.entries()) {
				const seen = entry[1];
				if (seen.def && seen.defId) {
					if (seen.def.id === seen.defId) delete seen.def.id;
					defs[seen.defId] = seen.def;
				}
			}
			if (ctx.external) {} else if (Object.keys(defs).length > 0) if (ctx.target === "draft-2020-12") result.$defs = defs;
			else result.definitions = defs;
			try {
				const finalized = JSON.parse(JSON.stringify(result));
				Object.defineProperty(finalized, "~standard", {
					value: {
						...schema["~standard"],
						jsonSchema: {
							input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
							output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
						}
					},
					enumerable: false,
					writable: false
				});
				return finalized;
			} catch (_err) {
				throw new Error("Error converting schema to JSON.");
			}
		}
		function isTransforming(_schema, _ctx) {
			const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
			if (ctx.seen.has(_schema)) return false;
			ctx.seen.add(_schema);
			const def = _schema._zod.def;
			if (def.type === "transform") return true;
			if (def.type === "array") return isTransforming(def.element, ctx);
			if (def.type === "set") return isTransforming(def.valueType, ctx);
			if (def.type === "lazy") return isTransforming(def.getter(), ctx);
			if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault") return isTransforming(def.innerType, ctx);
			if (def.type === "intersection") return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
			if (def.type === "record" || def.type === "map") return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
			if (def.type === "pipe") {
				if (_schema._zod.traits.has("$ZodCodec")) return true;
				return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
			}
			if (def.type === "object") {
				for (const key in def.shape) if (isTransforming(def.shape[key], ctx)) return true;
				return false;
			}
			if (def.type === "union") {
				for (const option of def.options) if (isTransforming(option, ctx)) return true;
				return false;
			}
			if (def.type === "tuple") {
				for (const item of def.items) if (isTransforming(item, ctx)) return true;
				if (def.rest && isTransforming(def.rest, ctx)) return true;
				return false;
			}
			return false;
		}
		/**
		* Creates a toJSONSchema method for a schema instance.
		* This encapsulates the logic of initializing context, processing, extracting defs, and finalizing.
		*/
		const createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
			const ctx = initializeContext({
				...params,
				processors
			});
			process(schema, ctx);
			extractDefs(ctx, schema);
			return finalize(ctx, schema);
		};
		const createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
			const { libraryOptions, target } = params ?? {};
			const ctx = initializeContext({
				...libraryOptions ?? {},
				target,
				io,
				processors
			});
			process(schema, ctx);
			extractDefs(ctx, schema);
			return finalize(ctx, schema);
		};
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/core/json-schema-processors.js
		const formatMap = {
			guid: "uuid",
			url: "uri",
			datetime: "date-time",
			json_string: "json-string",
			regex: ""
		};
		const stringProcessor = (schema, ctx, _json, _params) => {
			const json = _json;
			json.type = "string";
			const { minimum, maximum, format, patterns, contentEncoding } = schema._zod.bag;
			if (typeof minimum === "number") json.minLength = minimum;
			if (typeof maximum === "number") json.maxLength = maximum;
			if (format) {
				json.format = formatMap[format] ?? format;
				if (json.format === "") delete json.format;
				if (format === "time") delete json.format;
			}
			if (contentEncoding) json.contentEncoding = contentEncoding;
			if (patterns && patterns.size > 0) {
				const regexes = [...patterns];
				if (regexes.length === 1) json.pattern = regexes[0].source;
				else if (regexes.length > 1) json.allOf = [...regexes.map((regex) => ({
					...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
					pattern: regex.source
				}))];
			}
		};
		const numberProcessor = (schema, ctx, _json, _params) => {
			const json = _json;
			const { minimum, maximum, format, multipleOf, exclusiveMaximum, exclusiveMinimum } = schema._zod.bag;
			if (typeof format === "string" && format.includes("int")) json.type = "integer";
			else json.type = "number";
			const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
			const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
			const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
			if (exMin) if (legacy) {
				json.minimum = exclusiveMinimum;
				json.exclusiveMinimum = true;
			} else json.exclusiveMinimum = exclusiveMinimum;
			else if (typeof minimum === "number") json.minimum = minimum;
			if (exMax) if (legacy) {
				json.maximum = exclusiveMaximum;
				json.exclusiveMaximum = true;
			} else json.exclusiveMaximum = exclusiveMaximum;
			else if (typeof maximum === "number") json.maximum = maximum;
			if (typeof multipleOf === "number") json.multipleOf = multipleOf;
		};
		const booleanProcessor = (_schema, _ctx, json, _params) => {
			json.type = "boolean";
		};
		const undefinedProcessor = (_schema, ctx, _json, _params) => {
			if (ctx.unrepresentable === "throw") throw new Error("Undefined cannot be represented in JSON Schema");
		};
		const neverProcessor = (_schema, _ctx, json, _params) => {
			json.not = {};
		};
		const enumProcessor = (schema, _ctx, json, _params) => {
			const def = schema._zod.def;
			const values = getEnumValues(def.entries);
			if (values.every((v) => typeof v === "number")) json.type = "number";
			if (values.every((v) => typeof v === "string")) json.type = "string";
			json.enum = values;
		};
		const customProcessor = (_schema, ctx, _json, _params) => {
			if (ctx.unrepresentable === "throw") throw new Error("Custom types cannot be represented in JSON Schema");
		};
		const transformProcessor = (_schema, ctx, _json, _params) => {
			if (ctx.unrepresentable === "throw") throw new Error("Transforms cannot be represented in JSON Schema");
		};
		const arrayProcessor = (schema, ctx, _json, params) => {
			const json = _json;
			const def = schema._zod.def;
			const { minimum, maximum } = schema._zod.bag;
			if (typeof minimum === "number") json.minItems = minimum;
			if (typeof maximum === "number") json.maxItems = maximum;
			json.type = "array";
			json.items = process(def.element, ctx, {
				...params,
				path: [...params.path, "items"]
			});
		};
		const objectProcessor = (schema, ctx, _json, params) => {
			const json = _json;
			const def = schema._zod.def;
			json.type = "object";
			json.properties = {};
			const shape = def.shape;
			for (const key in shape) json.properties[key] = process(shape[key], ctx, {
				...params,
				path: [
					...params.path,
					"properties",
					key
				]
			});
			const allKeys = new Set(Object.keys(shape));
			const requiredKeys = new Set([...allKeys].filter((key) => {
				const v = def.shape[key]._zod;
				if (ctx.io === "input") return v.optin === void 0;
				else return v.optout === void 0;
			}));
			if (requiredKeys.size > 0) json.required = Array.from(requiredKeys);
			if (def.catchall?._zod.def.type === "never") json.additionalProperties = false;
			else if (!def.catchall) {
				if (ctx.io === "output") json.additionalProperties = false;
			} else if (def.catchall) json.additionalProperties = process(def.catchall, ctx, {
				...params,
				path: [...params.path, "additionalProperties"]
			});
		};
		const unionProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			const isExclusive = def.inclusive === false;
			const options = def.options.map((x, i) => process(x, ctx, {
				...params,
				path: [
					...params.path,
					isExclusive ? "oneOf" : "anyOf",
					i
				]
			}));
			if (isExclusive) json.oneOf = options;
			else json.anyOf = options;
		};
		const intersectionProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			const a = process(def.left, ctx, {
				...params,
				path: [
					...params.path,
					"allOf",
					0
				]
			});
			const b = process(def.right, ctx, {
				...params,
				path: [
					...params.path,
					"allOf",
					1
				]
			});
			const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
			json.allOf = [...isSimpleIntersection(a) ? a.allOf : [a], ...isSimpleIntersection(b) ? b.allOf : [b]];
		};
		const nullableProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			const inner = process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			if (ctx.target === "openapi-3.0") {
				seen.ref = def.innerType;
				json.nullable = true;
			} else json.anyOf = [inner, { type: "null" }];
		};
		const nonoptionalProcessor = (schema, ctx, _json, params) => {
			const def = schema._zod.def;
			process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = def.innerType;
		};
		const defaultProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = def.innerType;
			json.default = JSON.parse(JSON.stringify(def.defaultValue));
		};
		const prefaultProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = def.innerType;
			if (ctx.io === "input") json._prefault = JSON.parse(JSON.stringify(def.defaultValue));
		};
		const catchProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = def.innerType;
			let catchValue;
			try {
				catchValue = def.catchValue(void 0);
			} catch {
				throw new Error("Dynamic catch values are not supported in JSON Schema");
			}
			json.default = catchValue;
		};
		const pipeProcessor = (schema, ctx, _json, params) => {
			const def = schema._zod.def;
			const inIsTransform = def.in._zod.traits.has("$ZodTransform");
			const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
			process(innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = innerType;
		};
		const readonlyProcessor = (schema, ctx, json, params) => {
			const def = schema._zod.def;
			process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = def.innerType;
			json.readOnly = true;
		};
		const optionalProcessor = (schema, ctx, _json, params) => {
			const def = schema._zod.def;
			process(def.innerType, ctx, params);
			const seen = ctx.seen.get(schema);
			seen.ref = def.innerType;
		};
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/iso.js
		const ZodISODateTime = /*@__PURE__*/ $constructor("ZodISODateTime", (inst, def) => {
			$ZodISODateTime.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		function datetime(params) {
			return /* @__PURE__ */ _isoDateTime(ZodISODateTime, params);
		}
		const ZodISODate = /*@__PURE__*/ $constructor("ZodISODate", (inst, def) => {
			$ZodISODate.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		function date(params) {
			return /* @__PURE__ */ _isoDate(ZodISODate, params);
		}
		const ZodISOTime = /*@__PURE__*/ $constructor("ZodISOTime", (inst, def) => {
			$ZodISOTime.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		function time(params) {
			return /* @__PURE__ */ _isoTime(ZodISOTime, params);
		}
		const ZodISODuration = /*@__PURE__*/ $constructor("ZodISODuration", (inst, def) => {
			$ZodISODuration.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		function duration(params) {
			return /* @__PURE__ */ _isoDuration(ZodISODuration, params);
		}
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/errors.js
		const initializer = (inst, issues) => {
			$ZodError.init(inst, issues);
			inst.name = "ZodError";
			Object.defineProperties(inst, {
				format: { value: (mapper) => formatError(inst, mapper) },
				flatten: { value: (mapper) => flattenError(inst, mapper) },
				addIssue: { value: (issue) => {
					inst.issues.push(issue);
					inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
				} },
				addIssues: { value: (issues) => {
					inst.issues.push(...issues);
					inst.message = JSON.stringify(inst.issues, jsonStringifyReplacer, 2);
				} },
				isEmpty: { get() {
					return inst.issues.length === 0;
				} }
			});
		};
		const ZodRealError = /*@__PURE__*/ $constructor("ZodError", initializer, { Parent: Error });
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/parse.js
		const parse = /* @__PURE__ */ _parse(ZodRealError);
		const parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
		const safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
		const safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
		const encode = /* @__PURE__ */ _encode(ZodRealError);
		const decode = /* @__PURE__ */ _decode(ZodRealError);
		const encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
		const decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
		const safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
		const safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
		const safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
		const safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);
		//#endregion
		//#region ../../node_modules/.pnpm/zod@4.4.3/node_modules/zod/v4/classic/schemas.js
		const _installedGroups = /* @__PURE__ */ new WeakMap();
		function _installLazyMethods(inst, group, methods) {
			const proto = Object.getPrototypeOf(inst);
			let installed = _installedGroups.get(proto);
			if (!installed) {
				installed = /* @__PURE__ */ new Set();
				_installedGroups.set(proto, installed);
			}
			if (installed.has(group)) return;
			installed.add(group);
			for (const key in methods) {
				const fn = methods[key];
				Object.defineProperty(proto, key, {
					configurable: true,
					enumerable: false,
					get() {
						const bound = fn.bind(this);
						Object.defineProperty(this, key, {
							configurable: true,
							writable: true,
							enumerable: true,
							value: bound
						});
						return bound;
					},
					set(v) {
						Object.defineProperty(this, key, {
							configurable: true,
							writable: true,
							enumerable: true,
							value: v
						});
					}
				});
			}
		}
		const ZodType = /*@__PURE__*/ $constructor("ZodType", (inst, def) => {
			$ZodType.init(inst, def);
			Object.assign(inst["~standard"], { jsonSchema: {
				input: createStandardJSONSchemaMethod(inst, "input"),
				output: createStandardJSONSchemaMethod(inst, "output")
			} });
			inst.toJSONSchema = createToJSONSchemaMethod(inst, {});
			inst.def = def;
			inst.type = def.type;
			Object.defineProperty(inst, "_def", { value: def });
			inst.parse = (data, params) => parse(inst, data, params, { callee: inst.parse });
			inst.safeParse = (data, params) => safeParse(inst, data, params);
			inst.parseAsync = async (data, params) => parseAsync(inst, data, params, { callee: inst.parseAsync });
			inst.safeParseAsync = async (data, params) => safeParseAsync(inst, data, params);
			inst.spa = inst.safeParseAsync;
			inst.encode = (data, params) => encode(inst, data, params);
			inst.decode = (data, params) => decode(inst, data, params);
			inst.encodeAsync = async (data, params) => encodeAsync(inst, data, params);
			inst.decodeAsync = async (data, params) => decodeAsync(inst, data, params);
			inst.safeEncode = (data, params) => safeEncode(inst, data, params);
			inst.safeDecode = (data, params) => safeDecode(inst, data, params);
			inst.safeEncodeAsync = async (data, params) => safeEncodeAsync(inst, data, params);
			inst.safeDecodeAsync = async (data, params) => safeDecodeAsync(inst, data, params);
			_installLazyMethods(inst, "ZodType", {
				check(...chks) {
					const def = this.def;
					return this.clone(mergeDefs(def, { checks: [...def.checks ?? [], ...chks.map((ch) => typeof ch === "function" ? { _zod: {
						check: ch,
						def: { check: "custom" },
						onattach: []
					} } : ch)] }), { parent: true });
				},
				with(...chks) {
					return this.check(...chks);
				},
				clone(def, params) {
					return clone(this, def, params);
				},
				brand() {
					return this;
				},
				register(reg, meta) {
					reg.add(this, meta);
					return this;
				},
				refine(check, params) {
					return this.check(refine(check, params));
				},
				superRefine(refinement, params) {
					return this.check(superRefine(refinement, params));
				},
				overwrite(fn) {
					return this.check(/* @__PURE__ */ _overwrite(fn));
				},
				optional() {
					return optional(this);
				},
				exactOptional() {
					return exactOptional(this);
				},
				nullable() {
					return nullable(this);
				},
				nullish() {
					return optional(nullable(this));
				},
				nonoptional(params) {
					return nonoptional(this, params);
				},
				array() {
					return array(this);
				},
				or(arg) {
					return union([this, arg]);
				},
				and(arg) {
					return intersection(this, arg);
				},
				transform(tx) {
					return pipe(this, transform(tx));
				},
				default(d) {
					return _default(this, d);
				},
				prefault(d) {
					return prefault(this, d);
				},
				catch(params) {
					return _catch(this, params);
				},
				pipe(target) {
					return pipe(this, target);
				},
				readonly() {
					return readonly(this);
				},
				describe(description) {
					const cl = this.clone();
					globalRegistry.add(cl, { description });
					return cl;
				},
				meta(...args) {
					if (args.length === 0) return globalRegistry.get(this);
					const cl = this.clone();
					globalRegistry.add(cl, args[0]);
					return cl;
				},
				isOptional() {
					return this.safeParse(void 0).success;
				},
				isNullable() {
					return this.safeParse(null).success;
				},
				apply(fn) {
					return fn(this);
				}
			});
			Object.defineProperty(inst, "description", {
				get() {
					return globalRegistry.get(inst)?.description;
				},
				configurable: true
			});
			return inst;
		});
		/** @internal */
		const _ZodString = /*@__PURE__*/ $constructor("_ZodString", (inst, def) => {
			$ZodString.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
			const bag = inst._zod.bag;
			inst.format = bag.format ?? null;
			inst.minLength = bag.minimum ?? null;
			inst.maxLength = bag.maximum ?? null;
			_installLazyMethods(inst, "_ZodString", {
				regex(...args) {
					return this.check(/* @__PURE__ */ _regex(...args));
				},
				includes(...args) {
					return this.check(/* @__PURE__ */ _includes(...args));
				},
				startsWith(...args) {
					return this.check(/* @__PURE__ */ _startsWith(...args));
				},
				endsWith(...args) {
					return this.check(/* @__PURE__ */ _endsWith(...args));
				},
				min(...args) {
					return this.check(/* @__PURE__ */ _minLength(...args));
				},
				max(...args) {
					return this.check(/* @__PURE__ */ _maxLength(...args));
				},
				length(...args) {
					return this.check(/* @__PURE__ */ _length(...args));
				},
				nonempty(...args) {
					return this.check(/* @__PURE__ */ _minLength(1, ...args));
				},
				lowercase(params) {
					return this.check(/* @__PURE__ */ _lowercase(params));
				},
				uppercase(params) {
					return this.check(/* @__PURE__ */ _uppercase(params));
				},
				trim() {
					return this.check(/* @__PURE__ */ _trim());
				},
				normalize(...args) {
					return this.check(/* @__PURE__ */ _normalize(...args));
				},
				toLowerCase() {
					return this.check(/* @__PURE__ */ _toLowerCase());
				},
				toUpperCase() {
					return this.check(/* @__PURE__ */ _toUpperCase());
				},
				slugify() {
					return this.check(/* @__PURE__ */ _slugify());
				}
			});
		});
		const ZodString = /*@__PURE__*/ $constructor("ZodString", (inst, def) => {
			$ZodString.init(inst, def);
			_ZodString.init(inst, def);
			inst.email = (params) => inst.check(/* @__PURE__ */ _email(ZodEmail, params));
			inst.url = (params) => inst.check(/* @__PURE__ */ _url(ZodURL, params));
			inst.jwt = (params) => inst.check(/* @__PURE__ */ _jwt(ZodJWT, params));
			inst.emoji = (params) => inst.check(/* @__PURE__ */ _emoji(ZodEmoji, params));
			inst.guid = (params) => inst.check(/* @__PURE__ */ _guid(ZodGUID, params));
			inst.uuid = (params) => inst.check(/* @__PURE__ */ _uuid(ZodUUID, params));
			inst.uuidv4 = (params) => inst.check(/* @__PURE__ */ _uuidv4(ZodUUID, params));
			inst.uuidv6 = (params) => inst.check(/* @__PURE__ */ _uuidv6(ZodUUID, params));
			inst.uuidv7 = (params) => inst.check(/* @__PURE__ */ _uuidv7(ZodUUID, params));
			inst.nanoid = (params) => inst.check(/* @__PURE__ */ _nanoid(ZodNanoID, params));
			inst.guid = (params) => inst.check(/* @__PURE__ */ _guid(ZodGUID, params));
			inst.cuid = (params) => inst.check(/* @__PURE__ */ _cuid(ZodCUID, params));
			inst.cuid2 = (params) => inst.check(/* @__PURE__ */ _cuid2(ZodCUID2, params));
			inst.ulid = (params) => inst.check(/* @__PURE__ */ _ulid(ZodULID, params));
			inst.base64 = (params) => inst.check(/* @__PURE__ */ _base64(ZodBase64, params));
			inst.base64url = (params) => inst.check(/* @__PURE__ */ _base64url(ZodBase64URL, params));
			inst.xid = (params) => inst.check(/* @__PURE__ */ _xid(ZodXID, params));
			inst.ksuid = (params) => inst.check(/* @__PURE__ */ _ksuid(ZodKSUID, params));
			inst.ipv4 = (params) => inst.check(/* @__PURE__ */ _ipv4(ZodIPv4, params));
			inst.ipv6 = (params) => inst.check(/* @__PURE__ */ _ipv6(ZodIPv6, params));
			inst.cidrv4 = (params) => inst.check(/* @__PURE__ */ _cidrv4(ZodCIDRv4, params));
			inst.cidrv6 = (params) => inst.check(/* @__PURE__ */ _cidrv6(ZodCIDRv6, params));
			inst.e164 = (params) => inst.check(/* @__PURE__ */ _e164(ZodE164, params));
			inst.datetime = (params) => inst.check(datetime(params));
			inst.date = (params) => inst.check(date(params));
			inst.time = (params) => inst.check(time(params));
			inst.duration = (params) => inst.check(duration(params));
		});
		function string(params) {
			return /* @__PURE__ */ _string(ZodString, params);
		}
		const ZodStringFormat = /*@__PURE__*/ $constructor("ZodStringFormat", (inst, def) => {
			$ZodStringFormat.init(inst, def);
			_ZodString.init(inst, def);
		});
		const ZodEmail = /*@__PURE__*/ $constructor("ZodEmail", (inst, def) => {
			$ZodEmail.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodGUID = /*@__PURE__*/ $constructor("ZodGUID", (inst, def) => {
			$ZodGUID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodUUID = /*@__PURE__*/ $constructor("ZodUUID", (inst, def) => {
			$ZodUUID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodURL = /*@__PURE__*/ $constructor("ZodURL", (inst, def) => {
			$ZodURL.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodEmoji = /*@__PURE__*/ $constructor("ZodEmoji", (inst, def) => {
			$ZodEmoji.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodNanoID = /*@__PURE__*/ $constructor("ZodNanoID", (inst, def) => {
			$ZodNanoID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		/**
		* @deprecated CUID v1 is deprecated by its authors due to information leakage
		* (timestamps embedded in the id). Use {@link ZodCUID2} instead.
		* See https://github.com/paralleldrive/cuid.
		*/
		const ZodCUID = /*@__PURE__*/ $constructor("ZodCUID", (inst, def) => {
			$ZodCUID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodCUID2 = /*@__PURE__*/ $constructor("ZodCUID2", (inst, def) => {
			$ZodCUID2.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodULID = /*@__PURE__*/ $constructor("ZodULID", (inst, def) => {
			$ZodULID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodXID = /*@__PURE__*/ $constructor("ZodXID", (inst, def) => {
			$ZodXID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodKSUID = /*@__PURE__*/ $constructor("ZodKSUID", (inst, def) => {
			$ZodKSUID.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodIPv4 = /*@__PURE__*/ $constructor("ZodIPv4", (inst, def) => {
			$ZodIPv4.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodIPv6 = /*@__PURE__*/ $constructor("ZodIPv6", (inst, def) => {
			$ZodIPv6.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodCIDRv4 = /*@__PURE__*/ $constructor("ZodCIDRv4", (inst, def) => {
			$ZodCIDRv4.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodCIDRv6 = /*@__PURE__*/ $constructor("ZodCIDRv6", (inst, def) => {
			$ZodCIDRv6.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodBase64 = /*@__PURE__*/ $constructor("ZodBase64", (inst, def) => {
			$ZodBase64.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodBase64URL = /*@__PURE__*/ $constructor("ZodBase64URL", (inst, def) => {
			$ZodBase64URL.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodE164 = /*@__PURE__*/ $constructor("ZodE164", (inst, def) => {
			$ZodE164.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodJWT = /*@__PURE__*/ $constructor("ZodJWT", (inst, def) => {
			$ZodJWT.init(inst, def);
			ZodStringFormat.init(inst, def);
		});
		const ZodNumber = /*@__PURE__*/ $constructor("ZodNumber", (inst, def) => {
			$ZodNumber.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
			_installLazyMethods(inst, "ZodNumber", {
				gt(value, params) {
					return this.check(/* @__PURE__ */ _gt(value, params));
				},
				gte(value, params) {
					return this.check(/* @__PURE__ */ _gte(value, params));
				},
				min(value, params) {
					return this.check(/* @__PURE__ */ _gte(value, params));
				},
				lt(value, params) {
					return this.check(/* @__PURE__ */ _lt(value, params));
				},
				lte(value, params) {
					return this.check(/* @__PURE__ */ _lte(value, params));
				},
				max(value, params) {
					return this.check(/* @__PURE__ */ _lte(value, params));
				},
				int(params) {
					return this.check(int(params));
				},
				safe(params) {
					return this.check(int(params));
				},
				positive(params) {
					return this.check(/* @__PURE__ */ _gt(0, params));
				},
				nonnegative(params) {
					return this.check(/* @__PURE__ */ _gte(0, params));
				},
				negative(params) {
					return this.check(/* @__PURE__ */ _lt(0, params));
				},
				nonpositive(params) {
					return this.check(/* @__PURE__ */ _lte(0, params));
				},
				multipleOf(value, params) {
					return this.check(/* @__PURE__ */ _multipleOf(value, params));
				},
				step(value, params) {
					return this.check(/* @__PURE__ */ _multipleOf(value, params));
				},
				finite() {
					return this;
				}
			});
			const bag = inst._zod.bag;
			inst.minValue = Math.max(bag.minimum ?? Number.NEGATIVE_INFINITY, bag.exclusiveMinimum ?? Number.NEGATIVE_INFINITY) ?? null;
			inst.maxValue = Math.min(bag.maximum ?? Number.POSITIVE_INFINITY, bag.exclusiveMaximum ?? Number.POSITIVE_INFINITY) ?? null;
			inst.isInt = (bag.format ?? "").includes("int") || Number.isSafeInteger(bag.multipleOf ?? .5);
			inst.isFinite = true;
			inst.format = bag.format ?? null;
		});
		function number(params) {
			return /* @__PURE__ */ _number(ZodNumber, params);
		}
		const ZodNumberFormat = /*@__PURE__*/ $constructor("ZodNumberFormat", (inst, def) => {
			$ZodNumberFormat.init(inst, def);
			ZodNumber.init(inst, def);
		});
		function int(params) {
			return /* @__PURE__ */ _int(ZodNumberFormat, params);
		}
		const ZodBoolean = /*@__PURE__*/ $constructor("ZodBoolean", (inst, def) => {
			$ZodBoolean.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
		});
		function boolean(params) {
			return /* @__PURE__ */ _boolean(ZodBoolean, params);
		}
		const ZodUndefined = /*@__PURE__*/ $constructor("ZodUndefined", (inst, def) => {
			$ZodUndefined.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => undefinedProcessor(inst, ctx, json, params);
		});
		function _undefined(params) {
			return /* @__PURE__ */ _undefined$1(ZodUndefined, params);
		}
		const ZodUnknown = /*@__PURE__*/ $constructor("ZodUnknown", (inst, def) => {
			$ZodUnknown.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => void 0;
		});
		function unknown() {
			return /* @__PURE__ */ _unknown(ZodUnknown);
		}
		const ZodNever = /*@__PURE__*/ $constructor("ZodNever", (inst, def) => {
			$ZodNever.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
		});
		function never(params) {
			return /* @__PURE__ */ _never(ZodNever, params);
		}
		const ZodArray = /*@__PURE__*/ $constructor("ZodArray", (inst, def) => {
			$ZodArray.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
			inst.element = def.element;
			_installLazyMethods(inst, "ZodArray", {
				min(n, params) {
					return this.check(/* @__PURE__ */ _minLength(n, params));
				},
				nonempty(params) {
					return this.check(/* @__PURE__ */ _minLength(1, params));
				},
				max(n, params) {
					return this.check(/* @__PURE__ */ _maxLength(n, params));
				},
				length(n, params) {
					return this.check(/* @__PURE__ */ _length(n, params));
				},
				unwrap() {
					return this.element;
				}
			});
		});
		function array(element, params) {
			return /* @__PURE__ */ _array(ZodArray, element, params);
		}
		const ZodObject = /*@__PURE__*/ $constructor("ZodObject", (inst, def) => {
			$ZodObjectJIT.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
			defineLazy(inst, "shape", () => {
				return def.shape;
			});
			_installLazyMethods(inst, "ZodObject", {
				keyof() {
					return _enum(Object.keys(this._zod.def.shape));
				},
				catchall(catchall) {
					return this.clone({
						...this._zod.def,
						catchall
					});
				},
				passthrough() {
					return this.clone({
						...this._zod.def,
						catchall: unknown()
					});
				},
				loose() {
					return this.clone({
						...this._zod.def,
						catchall: unknown()
					});
				},
				strict() {
					return this.clone({
						...this._zod.def,
						catchall: never()
					});
				},
				strip() {
					return this.clone({
						...this._zod.def,
						catchall: void 0
					});
				},
				extend(incoming) {
					return extend(this, incoming);
				},
				safeExtend(incoming) {
					return safeExtend(this, incoming);
				},
				merge(other) {
					return merge(this, other);
				},
				pick(mask) {
					return pick(this, mask);
				},
				omit(mask) {
					return omit(this, mask);
				},
				partial(...args) {
					return partial(ZodOptional, this, args[0]);
				},
				required(...args) {
					return required(ZodNonOptional, this, args[0]);
				}
			});
		});
		function object(shape, params) {
			return new ZodObject({
				type: "object",
				shape: shape ?? {},
				...normalizeParams(params)
			});
		}
		const ZodUnion = /*@__PURE__*/ $constructor("ZodUnion", (inst, def) => {
			$ZodUnion.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
			inst.options = def.options;
		});
		function union(options, params) {
			return new ZodUnion({
				type: "union",
				options,
				...normalizeParams(params)
			});
		}
		const ZodIntersection = /*@__PURE__*/ $constructor("ZodIntersection", (inst, def) => {
			$ZodIntersection.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
		});
		function intersection(left, right) {
			return new ZodIntersection({
				type: "intersection",
				left,
				right
			});
		}
		const ZodEnum = /*@__PURE__*/ $constructor("ZodEnum", (inst, def) => {
			$ZodEnum.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
			inst.enum = def.entries;
			inst.options = Object.values(def.entries);
			const keys = new Set(Object.keys(def.entries));
			inst.extract = (values, params) => {
				const newEntries = {};
				for (const value of values) if (keys.has(value)) newEntries[value] = def.entries[value];
				else throw new Error(`Key ${value} not found in enum`);
				return new ZodEnum({
					...def,
					checks: [],
					...normalizeParams(params),
					entries: newEntries
				});
			};
			inst.exclude = (values, params) => {
				const newEntries = { ...def.entries };
				for (const value of values) if (keys.has(value)) delete newEntries[value];
				else throw new Error(`Key ${value} not found in enum`);
				return new ZodEnum({
					...def,
					checks: [],
					...normalizeParams(params),
					entries: newEntries
				});
			};
		});
		function _enum(values, params) {
			return new ZodEnum({
				type: "enum",
				entries: Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values,
				...normalizeParams(params)
			});
		}
		const ZodTransform = /*@__PURE__*/ $constructor("ZodTransform", (inst, def) => {
			$ZodTransform.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
			inst._zod.parse = (payload, _ctx) => {
				if (_ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
				payload.addIssue = (issue$1) => {
					if (typeof issue$1 === "string") payload.issues.push(issue(issue$1, payload.value, def));
					else {
						const _issue = issue$1;
						if (_issue.fatal) _issue.continue = false;
						_issue.code ?? (_issue.code = "custom");
						_issue.input ?? (_issue.input = payload.value);
						_issue.inst ?? (_issue.inst = inst);
						payload.issues.push(issue(_issue));
					}
				};
				const output = def.transform(payload.value, payload);
				if (output instanceof Promise) return output.then((output) => {
					payload.value = output;
					payload.fallback = true;
					return payload;
				});
				payload.value = output;
				payload.fallback = true;
				return payload;
			};
		});
		function transform(fn) {
			return new ZodTransform({
				type: "transform",
				transform: fn
			});
		}
		const ZodOptional = /*@__PURE__*/ $constructor("ZodOptional", (inst, def) => {
			$ZodOptional.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
		});
		function optional(innerType) {
			return new ZodOptional({
				type: "optional",
				innerType
			});
		}
		const ZodExactOptional = /*@__PURE__*/ $constructor("ZodExactOptional", (inst, def) => {
			$ZodExactOptional.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
		});
		function exactOptional(innerType) {
			return new ZodExactOptional({
				type: "optional",
				innerType
			});
		}
		const ZodNullable = /*@__PURE__*/ $constructor("ZodNullable", (inst, def) => {
			$ZodNullable.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
		});
		function nullable(innerType) {
			return new ZodNullable({
				type: "nullable",
				innerType
			});
		}
		const ZodDefault = /*@__PURE__*/ $constructor("ZodDefault", (inst, def) => {
			$ZodDefault.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
			inst.removeDefault = inst.unwrap;
		});
		function _default(innerType, defaultValue) {
			return new ZodDefault({
				type: "default",
				innerType,
				get defaultValue() {
					return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
				}
			});
		}
		const ZodPrefault = /*@__PURE__*/ $constructor("ZodPrefault", (inst, def) => {
			$ZodPrefault.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
		});
		function prefault(innerType, defaultValue) {
			return new ZodPrefault({
				type: "prefault",
				innerType,
				get defaultValue() {
					return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
				}
			});
		}
		const ZodNonOptional = /*@__PURE__*/ $constructor("ZodNonOptional", (inst, def) => {
			$ZodNonOptional.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
		});
		function nonoptional(innerType, params) {
			return new ZodNonOptional({
				type: "nonoptional",
				innerType,
				...normalizeParams(params)
			});
		}
		const ZodCatch = /*@__PURE__*/ $constructor("ZodCatch", (inst, def) => {
			$ZodCatch.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
			inst.removeCatch = inst.unwrap;
		});
		function _catch(innerType, catchValue) {
			return new ZodCatch({
				type: "catch",
				innerType,
				catchValue: typeof catchValue === "function" ? catchValue : () => catchValue
			});
		}
		const ZodPipe = /*@__PURE__*/ $constructor("ZodPipe", (inst, def) => {
			$ZodPipe.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
			inst.in = def.in;
			inst.out = def.out;
		});
		function pipe(in_, out) {
			return new ZodPipe({
				type: "pipe",
				in: in_,
				out
			});
		}
		const ZodReadonly = /*@__PURE__*/ $constructor("ZodReadonly", (inst, def) => {
			$ZodReadonly.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
			inst.unwrap = () => inst._zod.def.innerType;
		});
		function readonly(innerType) {
			return new ZodReadonly({
				type: "readonly",
				innerType
			});
		}
		const ZodCustom = /*@__PURE__*/ $constructor("ZodCustom", (inst, def) => {
			$ZodCustom.init(inst, def);
			ZodType.init(inst, def);
			inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
		});
		function refine(fn, _params = {}) {
			return /* @__PURE__ */ _refine(ZodCustom, fn, _params);
		}
		function superRefine(fn, params) {
			return /* @__PURE__ */ _superRefine(fn, params);
		}
		//#endregion
		//#region lib/typert.remote-client.js
		const dsh_threadmap_threadMap_deleteBranch_parameter_0$schema = object({
			"sessionId": intersection(string(), unknown()).readonly(),
			"revision": number().readonly()
		});
		const dsh_threadmap_threadMap_deleteBranch_result$schema = object({
			"map": object({
				"id": intersection(string(), unknown()),
				"rootSessionId": intersection(string(), unknown()),
				"createdAt": string(),
				"deletedAt": union([_undefined(), string()]).optional()
			}).readonly(),
			"members": array(object({
				"mapId": intersection(string(), unknown()),
				"sessionId": intersection(string(), unknown()),
				"question": string(),
				"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
				"turnEndSeq": union([_undefined(), number()]).optional(),
				"deletedAt": union([_undefined(), string()]).optional()
			})).readonly(),
			"revision": number().readonly()
		});
		const dsh_threadmap_threadMap_enable_parameter_0$schema = object({ "rootSessionId": intersection(string(), unknown()).readonly() });
		const dsh_threadmap_threadMap_enable_result$schema = object({
			"snapshot": object({
				"map": object({
					"id": intersection(string(), unknown()),
					"rootSessionId": intersection(string(), unknown()),
					"createdAt": string(),
					"deletedAt": union([_undefined(), string()]).optional()
				}).readonly(),
				"members": array(object({
					"mapId": intersection(string(), unknown()),
					"sessionId": intersection(string(), unknown()),
					"question": string(),
					"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
					"turnEndSeq": union([_undefined(), number()]).optional(),
					"deletedAt": union([_undefined(), string()]).optional()
				})).readonly(),
				"revision": number().readonly()
			}).readonly(),
			"created": boolean().readonly()
		});
		const dsh_threadmap_threadMap_fork_parameter_0$schema = object({
			"parentSessionId": intersection(string(), unknown()).readonly(),
			"question": string().readonly(),
			"atSeq": number().readonly().optional()
		});
		const dsh_threadmap_threadMap_fork_result$schema = object({
			"childSessionId": intersection(string(), unknown()).readonly(),
			"snapshot": object({
				"map": object({
					"id": intersection(string(), unknown()),
					"rootSessionId": intersection(string(), unknown()),
					"createdAt": string(),
					"deletedAt": union([_undefined(), string()]).optional()
				}).readonly(),
				"members": array(object({
					"mapId": intersection(string(), unknown()),
					"sessionId": intersection(string(), unknown()),
					"question": string(),
					"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
					"turnEndSeq": union([_undefined(), number()]).optional(),
					"deletedAt": union([_undefined(), string()]).optional()
				})).readonly(),
				"revision": number().readonly()
			}).readonly()
		});
		const dsh_threadmap_threadMap_get_parameter_0$schema = object({ "sessionId": intersection(string(), unknown()).readonly() });
		const dsh_threadmap_threadMap_get_result$schema = union([_undefined(), object({
			"map": object({
				"id": intersection(string(), unknown()),
				"rootSessionId": intersection(string(), unknown()),
				"createdAt": string(),
				"deletedAt": union([_undefined(), string()]).optional()
			}).readonly(),
			"members": array(object({
				"mapId": intersection(string(), unknown()),
				"sessionId": intersection(string(), unknown()),
				"question": string(),
				"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
				"turnEndSeq": union([_undefined(), number()]).optional(),
				"deletedAt": union([_undefined(), string()]).optional()
			})).readonly(),
			"revision": number().readonly()
		})]);
		const dsh_threadmap_threadMap_list_result$schema = object({ "maps": array(object({
			"map": object({
				"id": intersection(string(), unknown()),
				"rootSessionId": intersection(string(), unknown()),
				"createdAt": string(),
				"deletedAt": union([_undefined(), string()]).optional()
			}).readonly(),
			"members": array(object({
				"mapId": intersection(string(), unknown()),
				"sessionId": intersection(string(), unknown()),
				"question": string(),
				"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
				"turnEndSeq": union([_undefined(), number()]).optional(),
				"deletedAt": union([_undefined(), string()]).optional()
			})).readonly(),
			"revision": number().readonly()
		})).readonly() });
		const dsh_threadmap_threadMap_membershipIndex_result$schema = object({ "entries": array(object({
			"sessionId": intersection(string(), unknown()).readonly(),
			"rootSessionId": intersection(string(), unknown()).readonly()
		})).readonly() });
		const dsh_threadmap_threadMap_readGraph_parameter_0$schema = object({ "sessionId": intersection(string(), unknown()).readonly() });
		const dsh_threadmap_threadMap_readGraph_result$schema = object({ "snapshot": object({
			"map": object({
				"id": intersection(string(), unknown()),
				"rootSessionId": intersection(string(), unknown()),
				"createdAt": string(),
				"deletedAt": union([_undefined(), string()]).optional()
			}).readonly(),
			"members": array(object({
				"mapId": intersection(string(), unknown()),
				"sessionId": intersection(string(), unknown()),
				"question": string(),
				"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
				"turnEndSeq": union([_undefined(), number()]).optional(),
				"deletedAt": union([_undefined(), string()]).optional()
			})).readonly(),
			"revision": number().readonly()
		}).optional() });
		const dsh_threadmap_threadMap_readReplyPreview_parameter_0$schema = object({ "sessionId": intersection(string(), unknown()).readonly() });
		const dsh_threadmap_threadMap_readReplyPreview_result$schema = object({ "excerpt": string().optional() });
		const dsh_threadmap_threadMap_restoreBranch_parameter_0$schema = object({ "sessionId": intersection(string(), unknown()).readonly() });
		const dsh_threadmap_threadMap_restoreBranch_result$schema = object({
			"map": object({
				"id": intersection(string(), unknown()),
				"rootSessionId": intersection(string(), unknown()),
				"createdAt": string(),
				"deletedAt": union([_undefined(), string()]).optional()
			}).readonly(),
			"members": array(object({
				"mapId": intersection(string(), unknown()),
				"sessionId": intersection(string(), unknown()),
				"question": string(),
				"parentSessionId": union([_undefined(), intersection(string(), unknown())]).optional(),
				"turnEndSeq": union([_undefined(), number()]).optional(),
				"deletedAt": union([_undefined(), string()]).optional()
			})).readonly(),
			"revision": number().readonly()
		});
		const TYPERT_REMOTE = {
			package: "dsh-threadmap",
			descriptors: [
				{
					id: "dsh-threadmap#threadMap/deleteBranch",
					service: "threadMap",
					namespace: "threadMap",
					method: "deleteBranch",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapDeleteBranchRequest",
							schema: dsh_threadmap_threadMap_deleteBranch_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_deleteBranch_parameter_0$schema
						}
					}],
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap/types#ThreadMapSnapshot",
						schema: dsh_threadmap_threadMap_deleteBranch_result$schema,
						create: () => dsh_threadmap_threadMap_deleteBranch_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 129,
						"column": 3
					}
				},
				{
					id: "dsh-threadmap#threadMap/enable",
					service: "threadMap",
					namespace: "threadMap",
					method: "enable",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapEnableRequest",
							schema: dsh_threadmap_threadMap_enable_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_enable_parameter_0$schema
						}
					}],
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap/types#ThreadMapEnableValue",
						schema: dsh_threadmap_threadMap_enable_result$schema,
						create: () => dsh_threadmap_threadMap_enable_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 81,
						"column": 3
					}
				},
				{
					id: "dsh-threadmap#threadMap/fork",
					service: "threadMap",
					namespace: "threadMap",
					method: "fork",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapForkRequest",
							schema: dsh_threadmap_threadMap_fork_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_fork_parameter_0$schema
						}
					}],
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap/types#ThreadMapForkValue",
						schema: dsh_threadmap_threadMap_fork_result$schema,
						create: () => dsh_threadmap_threadMap_fork_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 140,
						"column": 3
					}
				},
				{
					id: "dsh-threadmap#threadMap/get",
					service: "threadMap",
					namespace: "threadMap",
					method: "get",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapGetRequest",
							schema: dsh_threadmap_threadMap_get_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_get_parameter_0$schema
						}
					}],
					cancellation: { parameter: "signal" },
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap#threadMap/get:result",
						schema: dsh_threadmap_threadMap_get_result$schema,
						create: () => dsh_threadmap_threadMap_get_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 87,
						"column": 9
					}
				},
				{
					id: "dsh-threadmap#threadMap/list",
					service: "threadMap",
					namespace: "threadMap",
					method: "list",
					invocation: { kind: "direct" },
					parameters: [],
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap/types#ThreadMapListValue",
						schema: dsh_threadmap_threadMap_list_result$schema,
						create: () => dsh_threadmap_threadMap_list_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 118,
						"column": 9
					}
				},
				{
					id: "dsh-threadmap#threadMap/membershipIndex",
					service: "threadMap",
					namespace: "threadMap",
					method: "membershipIndex",
					invocation: { kind: "direct" },
					parameters: [],
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap/types#ThreadMapIndexValue",
						schema: dsh_threadmap_threadMap_membershipIndex_result$schema,
						create: () => dsh_threadmap_threadMap_membershipIndex_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 124,
						"column": 9
					}
				},
				{
					id: "dsh-threadmap#threadMap/readGraph",
					service: "threadMap",
					namespace: "threadMap",
					method: "readGraph",
					mode: "stream",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapGetRequest",
							schema: dsh_threadmap_threadMap_readGraph_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_readGraph_parameter_0$schema
						}
					}],
					cancellation: { parameter: "signal" },
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap#threadMap/readGraph:result",
						schema: dsh_threadmap_threadMap_readGraph_result$schema,
						create: () => dsh_threadmap_threadMap_readGraph_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 94,
						"column": 10
					}
				},
				{
					id: "dsh-threadmap#threadMap/readReplyPreview",
					service: "threadMap",
					namespace: "threadMap",
					method: "readReplyPreview",
					mode: "stream",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapGetRequest",
							schema: dsh_threadmap_threadMap_readReplyPreview_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_readReplyPreview_parameter_0$schema
						}
					}],
					cancellation: { parameter: "signal" },
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap#threadMap/readReplyPreview:result",
						schema: dsh_threadmap_threadMap_readReplyPreview_result$schema,
						create: () => dsh_threadmap_threadMap_readReplyPreview_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 103,
						"column": 10
					}
				},
				{
					id: "dsh-threadmap#threadMap/restoreBranch",
					service: "threadMap",
					namespace: "threadMap",
					method: "restoreBranch",
					invocation: { kind: "direct" },
					parameters: [{
						name: "request",
						wire: "request",
						source: "json",
						codec: {
							mode: "strict",
							typeSymbol: "dsh-threadmap/types#ThreadMapGetRequest",
							schema: dsh_threadmap_threadMap_restoreBranch_parameter_0$schema,
							create: () => dsh_threadmap_threadMap_restoreBranch_parameter_0$schema
						}
					}],
					result: {
						mode: "strict",
						typeSymbol: "dsh-threadmap/types#ThreadMapSnapshot",
						schema: dsh_threadmap_threadMap_restoreBranch_result$schema,
						create: () => dsh_threadmap_threadMap_restoreBranch_result$schema
					},
					sourceLocation: {
						"file": "packages/extensions/dsh-threadmap-build/src/index.ts",
						"line": 134,
						"column": 3
					}
				}
			]
		};
		//#endregion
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
		//#region lib/types/client/compat.js
		const REQUIRED_COMPAT_SERVICES = [
			"conversationSubmitTargets",
			"uiWorkspace",
			"workspaceSessionPresentation"
		];
		function missingCompatibilityServices(ctx) {
			return REQUIRED_COMPAT_SERVICES.filter((service) => ctx.get(service) === void 0);
		}
		//#endregion
		//#region lib/types/client/definition.js
		const THREAD_MAP_KIND = "threadmap";
		const THREAD_MAP_ID = "dsh-threadmap";
		function threadMapDefinition(t) {
			return {
				id: THREAD_MAP_ID,
				kind: THREAD_MAP_KIND,
				title: () => t("type.label"),
				guide: [{
					id: THREAD_MAP_ID,
					order: 20,
					title: () => t("guide.title"),
					description: () => t("guide.description")
				}]
			};
		}
		//#endregion
		//#region lib/types/client/locales.js
		const zh = {
			"type.label": "对话图谱",
			"guide.title": "ThreadMap 对话图谱",
			"guide.description": "从当前对话建立可分支、可回溯的一问一答树",
			"root.label": "基准对话",
			"current.label": "当前节点",
			"current.announcement": "当前节点：{question}",
			"summary.position": "{count} 个节点 · 当前第 {depth} 层",
			"view.label": "图谱布局",
			"view.focus": "聚焦路径",
			"view.tree": "完整画布",
			"view.compact": "缩略画布",
			"canvas.hint": "拖动空白处可平移画布。",
			"preview.loading": "正在读取回答…",
			"preview.empty": "此分支暂无回答",
			"preview.unavailable": "暂时无法读取回答",
			"zoom.label": "画布缩放",
			"zoom.out": "缩小画布",
			"zoom.in": "放大画布",
			"zoom.reset": "恢复 100% 缩放",
			"context.inheritance": "当前路径继承 {depth} 层历史；总 token 是路径累计，多步工具调用会重复携带当前上下文。",
			"branch.deleteCurrent": "删除当前节点",
			"branch.delete": "移到废纸篓",
			"branch.cancel": "取消",
			"branch.confirmNode": "将从图谱隐藏此节点。你可以从废纸篓恢复。",
			"branch.confirmSubtree": "将从图谱隐藏此节点及其子分支，共 {count} 个节点。你可以从废纸篓恢复。",
			"branch.trash": "废纸篓（{count}）",
			"branch.restore": "恢复",
			"branch.restoreLabel": "恢复“{question}”",
			"branch.updateFailed": "图谱更新失败。请确认最新的分支状态后重试。",
			"branch.deleted": "此节点已移到废纸篓，请先恢复再继续提问。",
			"branch.collapse": "折叠“{question}”的子分支",
			"branch.expand": "展开“{question}”的子分支",
			"branch.quote": "引用并分支",
			"branch.quote.plain": "引用文本",
			"branch.quote.source": "从第 {turn} 轮回答创建分支",
			"branch.quote.conflict": "草稿引用了多个分支起点，请只保留同一轮的分支引用。",
			"empty.title": "尚未启用 ThreadMap",
			"empty.description": "启用后，后续每次提问都会从当前节点创建一个新分支。",
			enable: "为当前对话启用",
			loading: "正在读取图谱…",
			unavailable: "ThreadMap 暂时不可用。",
			retry: "重试",
			export: "导出为普通 DSH 对话",
			exporting: "正在创建普通对话…",
			"export.failed": "导出失败，请重试"
		};
		const en = {
			"type.label": "ThreadMap",
			"guide.title": "ThreadMap",
			"guide.description": "Turn this conversation into a branchable, navigable question tree",
			"root.label": "Base conversation",
			"current.label": "Current node",
			"current.announcement": "Current node: {question}",
			"summary.position": "{count} nodes · Current depth {depth}",
			"view.label": "Map layout",
			"view.focus": "Focused path",
			"view.tree": "Full canvas",
			"view.compact": "Compact canvas",
			"canvas.hint": "Drag empty space to pan the canvas.",
			"preview.loading": "Loading reply…",
			"preview.empty": "No reply in this branch yet",
			"preview.unavailable": "Reply unavailable",
			"zoom.label": "Canvas zoom",
			"zoom.out": "Zoom out",
			"zoom.in": "Zoom in",
			"zoom.reset": "Reset zoom to 100%",
			"context.inheritance": "This path inherits {depth} history levels. Total tokens are cumulative, and multi-step tool runs resend the current context.",
			"branch.deleteCurrent": "Delete current node",
			"branch.delete": "Move to trash",
			"branch.cancel": "Cancel",
			"branch.confirmNode": "This node will be hidden from the map. You can restore it from the trash.",
			"branch.confirmSubtree": "This branch and its descendants ({count} nodes total) will be hidden. You can restore the branch from the trash.",
			"branch.trash": "Trash ({count})",
			"branch.restore": "Restore",
			"branch.restoreLabel": "Restore “{question}”",
			"branch.updateFailed": "Could not update the map. Check the latest branch state and try again.",
			"branch.deleted": "This node is in the trash. Restore it before continuing the conversation.",
			"branch.collapse": "Collapse children of “{question}”",
			"branch.expand": "Expand children of “{question}”",
			"branch.quote": "Quote and branch",
			"branch.quote.plain": "Quote text",
			"branch.quote.source": "Branch from the answer in turn {turn}",
			"branch.quote.conflict": "This draft has multiple branch points. Keep branch quotes from one turn.",
			"empty.title": "ThreadMap is not enabled",
			"empty.description": "Once enabled, each new question creates a child from the selected node.",
			enable: "Enable for this conversation",
			loading: "Loading map…",
			unavailable: "ThreadMap is temporarily unavailable.",
			retry: "Retry",
			export: "Export as a regular DSH conversation",
			exporting: "Creating regular conversation…",
			"export.failed": "Export failed. Try again"
		};
		//#endregion
		//#region lib/types/client/model.js
		/** Resolve the visible main Session across the alpha.1 and alpha.2 list contracts. */
		function selectedSessionId(list) {
			const compatible = list;
			if (compatible.current !== void 0) return compatible.current;
			return Object.values(compatible.byId).find((session) => (session.retainedBy?.mainView ?? 0) > 0)?.id;
		}
		function getThreadMapNavigationTarget(nodes, sessionId, direction) {
			const index = nodes.findIndex((node) => node.sessionId === sessionId);
			if (index < 0) return void 0;
			if (direction === "previous") return nodes[index - 1]?.sessionId;
			if (direction === "next") return nodes[index + 1]?.sessionId;
			if (direction === "parent") return nodes[index]?.parentSessionId;
			return nodes.find((node) => node.parentSessionId === sessionId)?.sessionId;
		}
		function filterCollapsedThreadMapNodes(nodes, collapsed) {
			if (collapsed.size === 0) return nodes;
			const hidden = /* @__PURE__ */ new Set();
			for (const node of nodes) if (node.parentSessionId !== void 0 && (collapsed.has(node.parentSessionId) || hidden.has(node.parentSessionId))) hidden.add(node.sessionId);
			return nodes.filter((node) => !hidden.has(node.sessionId));
		}
		function getThreadMapPath(snapshot, sessionId) {
			const parents = new Map(snapshot.members.map((member) => [member.sessionId, member.parentSessionId ?? snapshot.map.rootSessionId]));
			const path = [];
			const seen = /* @__PURE__ */ new Set();
			let cursor = sessionId;
			while (cursor !== void 0 && !seen.has(cursor)) {
				path.unshift(cursor);
				if (cursor === snapshot.map.rootSessionId) return path;
				seen.add(cursor);
				cursor = parents.get(cursor);
			}
			return [snapshot.map.rootSessionId];
		}
		function flattenThreadMap(snapshot) {
			const children = /* @__PURE__ */ new Map();
			for (const member of snapshot.members) {
				const parent = member.parentSessionId ?? snapshot.map.rootSessionId;
				const entries = children.get(parent) ?? [];
				entries.push(member);
				children.set(parent, entries);
			}
			const nodes = [{
				sessionId: snapshot.map.rootSessionId,
				depth: 0
			}];
			const visit = (parentSessionId, depth) => {
				for (const member of children.get(parentSessionId) ?? []) {
					if (member.deletedAt !== void 0) continue;
					nodes.push({
						sessionId: member.sessionId,
						parentSessionId,
						question: member.question,
						depth
					});
					visit(member.sessionId, depth + 1);
				}
			};
			visit(snapshot.map.rootSessionId, 1);
			return nodes;
		}
		/** Lay a pre-order ThreadMap out as a top-to-bottom bubble tree. */
		function layoutThreadMapCanvas(nodes, compact = false) {
			if (nodes.length === 0) return {
				nodes: [],
				width: 520,
				height: 320
			};
			const nodeWidth = compact ? 142 : 178;
			const nodeHeight = compact ? 50 : 66;
			const levelGap = compact ? 42 : 66;
			const laneGap = compact ? 18 : 30;
			const padding = compact ? 24 : 34;
			const byId = new Map(nodes.map((node) => [node.sessionId, node]));
			const children = /* @__PURE__ */ new Map();
			for (const node of nodes) {
				if (node.parentSessionId === void 0 || !byId.has(node.parentSessionId)) continue;
				const entries = children.get(node.parentSessionId) ?? [];
				entries.push(node);
				children.set(node.parentSessionId, entries);
			}
			let nextLane = 0;
			const placed = /* @__PURE__ */ new Map();
			const place = (node) => {
				const childNodes = (children.get(node.sessionId) ?? []).map(place);
				const x = childNodes.length === 0 ? padding + nextLane++ * (nodeWidth + laneGap) : (childNodes[0].x + childNodes.at(-1).x) / 2;
				const result = {
					...node,
					x,
					y: padding + node.depth * (nodeHeight + levelGap),
					width: nodeWidth,
					height: nodeHeight
				};
				placed.set(node.sessionId, result);
				return result;
			};
			for (const node of nodes) if (node.parentSessionId === void 0 || !byId.has(node.parentSessionId)) place(node);
			const result = nodes.map((node) => placed.get(node.sessionId)).filter(Boolean);
			return {
				nodes: result,
				width: Math.max(520, ...result.map((node) => node.x + node.width + padding)),
				height: Math.max(420, ...result.map((node) => node.y + node.height + padding))
			};
		}
		var ThreadMapClientModel = class {
			rootsBySession = /* @__PURE__ */ new Map();
			populatedRoots = /* @__PURE__ */ new Set();
			snapshotsByRoot = /* @__PURE__ */ new Map();
			canvasByMap = /* @__PURE__ */ new Map();
			listeners = /* @__PURE__ */ new Set();
			replace(snapshots) {
				this.rootsBySession.clear();
				this.populatedRoots.clear();
				this.snapshotsByRoot.clear();
				for (const snapshot of snapshots) this.index(snapshot);
				this.emit();
			}
			/** Merge the startup index without disturbing a graph opened while it was loading. */
			mergeMembershipIndex({ entries }) {
				let changed = false;
				for (const { sessionId, rootSessionId } of entries) {
					if (this.rootsBySession.has(sessionId)) continue;
					this.indexMembership(sessionId, rootSessionId);
					changed = true;
				}
				if (changed) this.emit();
			}
			update(snapshot) {
				const previous = this.snapshotsByRoot.get(snapshot.map.rootSessionId);
				if (previous?.map.id === snapshot.map.id && previous.revision >= snapshot.revision) return;
				this.index(snapshot);
				this.emit();
			}
			rootFor(sessionId) {
				return this.rootsBySession.get(sessionId);
			}
			get(sessionId) {
				const root = this.rootFor(sessionId);
				return root === void 0 ? void 0 : this.snapshotsByRoot.get(root);
			}
			getCanvasState(mapId, defaultViewMode) {
				const current = this.canvasByMap.get(mapId);
				if (current !== void 0) return current;
				const initial = {
					viewMode: defaultViewMode,
					collapsed: /* @__PURE__ */ new Set(),
					scrollLeft: 0,
					scrollTop: 0,
					zoom: 1,
					viewportInitialized: false
				};
				this.canvasByMap.set(mapId, initial);
				return initial;
			}
			setCanvasState(mapId, state) {
				this.canvasByMap.set(mapId, state);
			}
			project(list, keepBlankRoots = false) {
				if (this.populatedRoots.size === 0) return list;
				const ids = list.ids.filter((id) => (this.rootFor(id) ?? id) === id);
				let byId = Object.fromEntries(ids.map((id) => [id, list.byId[id]]));
				if (keepBlankRoots) for (const rootId of this.populatedRoots) {
					const root = byId[rootId];
					if (root?.blank === true) byId = {
						...byId,
						[rootId]: {
							...root,
							blank: false
						}
					};
				}
				const selected = selectedSessionId(list);
				const rootSessionId = selected === void 0 ? void 0 : this.rootFor(selected);
				const projected = {
					...list,
					ids,
					byId
				};
				if ("current" in list) return {
					...projected,
					current: rootSessionId ?? selected
				};
				if (rootSessionId === void 0) return projected;
				const root = byId[rootSessionId];
				if (root === void 0) return projected;
				byId = {
					...byId,
					[rootSessionId]: {
						...root,
						retainedBy: {
							...root.retainedBy,
							mainView: Math.max(1, root.retainedBy?.mainView ?? 0)
						}
					}
				};
				return {
					...projected,
					byId
				};
			}
			subscribe(listener) {
				this.listeners.add(listener);
				return () => {
					this.listeners.delete(listener);
				};
			}
			index(snapshot) {
				const root = snapshot.map.rootSessionId;
				this.snapshotsByRoot.set(root, snapshot);
				this.indexMembership(root, root);
				for (const member of snapshot.members) this.indexMembership(member.sessionId, root);
			}
			indexMembership(sessionId, root) {
				this.rootsBySession.set(sessionId, root);
				if (sessionId !== root) this.populatedRoots.add(root);
			}
			emit() {
				for (const listener of this.listeners) listener();
			}
		};
		//#endregion
		//#region lib/types/client/styles.js
		const styles = {
			root: {
				position: "relative",
				display: "flex",
				flexDirection: "column",
				height: "100%",
				minHeight: 0,
				color: "var(--dsw-alias-label-primary, var(--color-text, inherit))"
			},
			header: {
				position: "relative",
				zIndex: 3,
				display: "flex",
				flexDirection: "column",
				gap: 9,
				padding: "10px 12px",
				borderBottom: "0.5px solid var(--dsw-alias-border-l4, color-mix(in srgb, currentColor 18%, transparent))",
				background: "var(--dsw-alias-bg-base, Canvas)"
			},
			headerSummary: {
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: 12,
				minHeight: 28
			},
			headerTitle: {
				fontSize: 14,
				fontWeight: 650,
				lineHeight: 1.4
			},
			headerMeta: {
				padding: "2px 7px",
				color: "var(--dsw-alias-label-caption, currentColor)",
				fontSize: 12,
				lineHeight: 1.5,
				textAlign: "center",
				whiteSpace: "nowrap",
				background: "var(--dsw-alias-bg-layer-1, color-mix(in srgb, currentColor 6%, transparent))",
				borderRadius: 10
			},
			viewSwitch: {
				display: "flex",
				alignItems: "center",
				gap: 3,
				padding: 3,
				background: "var(--dsw-alias-bg-layer-1, color-mix(in srgb, currentColor 6%, transparent))",
				borderRadius: 9
			},
			viewButton: {
				flex: "1 1 0",
				minWidth: 0,
				minHeight: 30,
				padding: "4px 7px",
				overflow: "hidden",
				color: "var(--dsw-alias-label-secondary, inherit)",
				font: "inherit",
				fontSize: 12,
				lineHeight: 1.4,
				whiteSpace: "nowrap",
				textOverflow: "ellipsis",
				background: "transparent",
				border: 0,
				borderRadius: 7,
				cursor: "pointer"
			},
			activeViewButton: {
				color: "var(--dsw-alias-label-primary, inherit)",
				background: "var(--dsw-alias-bg-layer-2, color-mix(in srgb, currentColor 9%, transparent))"
			},
			zoomSwitch: {
				display: "grid",
				gridTemplateColumns: "36px minmax(58px, 1fr) 36px",
				alignItems: "center",
				alignSelf: "flex-end",
				overflow: "hidden",
				border: "0.5px solid var(--dsw-alias-border-l4, color-mix(in srgb, currentColor 18%, transparent))",
				borderRadius: 9
			},
			zoomButton: {
				minHeight: 30,
				padding: 0,
				color: "var(--dsw-alias-label-secondary, inherit)",
				font: "inherit",
				fontSize: 16,
				background: "var(--dsw-alias-bg-layer-1, transparent)",
				border: 0,
				cursor: "pointer"
			},
			zoomValue: {
				minHeight: 30,
				padding: "0 8px",
				color: "var(--dsw-alias-label-primary, inherit)",
				font: "inherit",
				fontSize: 11,
				fontVariantNumeric: "tabular-nums",
				background: "transparent",
				border: 0,
				borderLeft: "0.5px solid var(--dsw-alias-border-l4, color-mix(in srgb, currentColor 18%, transparent))",
				borderRight: "0.5px solid var(--dsw-alias-border-l4, color-mix(in srgb, currentColor 18%, transparent))",
				cursor: "pointer"
			},
			contextNotice: {
				padding: "7px 9px",
				color: "var(--dsw-alias-label-secondary, inherit)",
				fontSize: 11,
				lineHeight: 1.45,
				background: "color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 8%, transparent)",
				border: "0.5px solid color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 24%, transparent)",
				borderRadius: 8
			},
			body: {
				position: "relative",
				flex: "1 1 auto",
				minHeight: 0,
				overflow: "auto",
				overscrollBehavior: "contain",
				backgroundColor: "var(--dsw-alias-bg-layer-1, color-mix(in srgb, Canvas 96%, currentColor))"
			},
			canvas: {
				position: "relative",
				boxSizing: "border-box",
				transformOrigin: "top left",
				cursor: "grab",
				backgroundImage: "radial-gradient(circle, color-mix(in srgb, currentColor 16%, transparent) 1px, transparent 1.25px)",
				backgroundPosition: "0 0",
				backgroundSize: "20px 20px"
			},
			canvasSvg: {
				position: "absolute",
				inset: 0,
				overflow: "visible",
				pointerEvents: "none"
			},
			edge: {
				fill: "none",
				stroke: "var(--dsw-alias-border-l3, color-mix(in srgb, currentColor 30%, transparent))",
				strokeWidth: 1.5,
				vectorEffect: "non-scaling-stroke"
			},
			activeEdge: {
				stroke: "var(--dsw-alias-brand-primary, currentColor)",
				strokeWidth: 2.5
			},
			nodeShell: {
				position: "absolute",
				boxSizing: "border-box"
			},
			node: {
				position: "relative",
				display: "flex",
				alignItems: "center",
				boxSizing: "border-box",
				width: "100%",
				height: "100%",
				minHeight: 44,
				overflow: "hidden",
				color: "inherit",
				textAlign: "left",
				background: "var(--dsw-alias-bg-base, Canvas)",
				border: "1px solid var(--dsw-alias-border-l3, color-mix(in srgb, currentColor 26%, transparent))",
				borderRadius: 22,
				padding: "10px 14px 10px 16px",
				cursor: "pointer",
				boxShadow: "0 3px 12px color-mix(in srgb, currentColor 8%, transparent)"
			},
			nodeWithAction: { paddingBottom: 15 },
			compactNode: {
				borderRadius: 18,
				padding: "7px 11px 7px 13px"
			},
			nodeText: {
				display: "-webkit-box",
				overflow: "hidden",
				fontSize: 12,
				fontWeight: 500,
				lineHeight: 1.35,
				whiteSpace: "normal",
				overflowWrap: "anywhere",
				WebkitBoxOrient: "vertical",
				WebkitLineClamp: 3
			},
			compactNodeText: {
				fontSize: 11,
				WebkitLineClamp: 2
			},
			replyPreview: {
				position: "absolute",
				zIndex: 4,
				boxSizing: "border-box",
				padding: "9px 11px",
				borderRadius: 9,
				border: "1px solid var(--dsw-alias-border-l3, color-mix(in srgb, currentColor 26%, transparent))",
				color: "var(--dsw-alias-label-primary, CanvasText)",
				background: "var(--dsw-alias-bg-base, Canvas)",
				boxShadow: "0 4px 16px color-mix(in srgb, currentColor 12%, transparent)",
				fontSize: 12,
				lineHeight: 1.45,
				whiteSpace: "pre-wrap",
				overflowWrap: "anywhere",
				pointerEvents: "none"
			},
			pathNode: { borderColor: "color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 58%, var(--dsw-alias-border-l3, transparent))" },
			offPathNode: {
				opacity: .48,
				filter: "saturate(0.72)"
			},
			currentNode: {
				color: "var(--dsw-alias-label-primary, inherit)",
				background: "color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 12%, var(--dsw-alias-bg-base, Canvas))",
				borderColor: "var(--dsw-alias-brand-primary, currentColor)",
				boxShadow: "0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary, currentColor) 16%, transparent), 0 5px 16px color-mix(in srgb, currentColor 12%, transparent)"
			},
			rootNode: { borderStyle: "dashed" },
			depthBadge: {
				position: "absolute",
				top: -8,
				left: 16,
				zIndex: 2,
				minWidth: 24,
				padding: "1px 6px",
				color: "var(--dsw-alias-label-caption, inherit)",
				fontSize: 9,
				fontWeight: 700,
				lineHeight: "15px",
				textAlign: "center",
				background: "var(--dsw-alias-bg-base, Canvas)",
				border: "1px solid var(--dsw-alias-border-l3, color-mix(in srgb, currentColor 26%, transparent))",
				borderRadius: 9,
				pointerEvents: "none"
			},
			branchButton: {
				position: "absolute",
				left: "50%",
				bottom: -17,
				zIndex: 3,
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				width: 34,
				height: 34,
				marginLeft: -17,
				padding: 0,
				color: "var(--dsw-alias-label-secondary, inherit)",
				font: "inherit",
				fontSize: 17,
				lineHeight: 1,
				background: "var(--dsw-alias-bg-base, Canvas)",
				border: "1px solid var(--dsw-alias-border-l3, color-mix(in srgb, currentColor 26%, transparent))",
				borderRadius: "50%",
				cursor: "pointer",
				boxShadow: "0 2px 8px color-mix(in srgb, currentColor 9%, transparent)"
			},
			compactBranchButton: {
				width: 30,
				height: 30,
				bottom: -15,
				marginLeft: -15
			},
			branchActions: {
				display: "flex",
				flexWrap: "wrap",
				gap: 6
			},
			branchPanel: {
				display: "grid",
				gap: 7,
				padding: "8px 10px",
				fontSize: 12,
				lineHeight: 1.45,
				background: "var(--dsw-alias-bg-layer-1, color-mix(in srgb, currentColor 6%, transparent))",
				borderRadius: 8
			},
			branchQuestion: {
				display: "block",
				minWidth: 0,
				overflow: "hidden",
				textOverflow: "ellipsis",
				whiteSpace: "nowrap"
			},
			dangerButton: { color: "var(--dsw-alias-danger, #bd3e35)" },
			trashList: {
				display: "grid",
				gap: 6,
				maxHeight: 150,
				overflowY: "auto",
				margin: 0,
				padding: 0,
				listStyle: "none"
			},
			trashItem: {
				display: "grid",
				gridTemplateColumns: "minmax(0, 1fr) auto",
				gap: 8,
				alignItems: "center",
				padding: "3px 6px",
				fontSize: 12
			},
			status: {
				padding: "20px 14px",
				lineHeight: 1.6
			},
			button: {
				minHeight: 36,
				border: "0.5px solid var(--dsw-alias-border-l2, currentColor)",
				borderRadius: 9,
				background: "var(--dsw-alias-bg-layer-1, transparent)",
				color: "inherit",
				padding: "7px 10px",
				cursor: "pointer"
			},
			visuallyHidden: {
				position: "absolute",
				width: 1,
				height: 1,
				padding: 0,
				margin: -1,
				overflow: "hidden",
				clip: "rect(0, 0, 0, 0)",
				whiteSpace: "nowrap",
				border: 0
			}
		};
		//#endregion
		//#region lib/types/client/viewport.js
		const nodeMargin = 18;
		const edgeMargin = 2;
		function indexThreadMapCanvas(layout) {
			const nodesById = new Map(layout.nodes.map((node) => [node.sessionId, node]));
			const order = new Map(layout.nodes.map((node, position) => [node.sessionId, position]));
			const byY = /* @__PURE__ */ new Map();
			for (const node of layout.nodes) {
				let row = byY.get(node.y);
				if (row === void 0) {
					row = {
						y: node.y,
						height: node.height,
						nodes: [],
						edges: [],
						edgeBottom: node.y
					};
					byY.set(node.y, row);
				}
				row.nodes.push(node);
			}
			const rows = [...byY.values()].sort((left, right) => left.y - right.y);
			for (const row of rows) row.nodes.sort((left, right) => left.x - right.x);
			for (const to of layout.nodes) {
				const from = to.parentSessionId === void 0 ? void 0 : nodesById.get(to.parentSessionId);
				if (from === void 0) continue;
				const y1 = from.y + from.height;
				const y2 = to.y;
				const row = byY.get(from.y);
				row.edges.push({
					from,
					to,
					x1: from.x + from.width / 2,
					y1,
					x2: to.x + to.width / 2,
					y2,
					bend: Math.max(24, (y2 - y1) * .5)
				});
				row.edgeBottom = Math.max(row.edgeBottom, y2);
			}
			return {
				nodesById,
				order,
				rows
			};
		}
		function lowerBound(length, before) {
			let left = 0;
			let right = length;
			while (left < right) {
				const mid = Math.floor((left + right) / 2);
				if (before(mid)) left = mid + 1;
				else right = mid;
			}
			return left;
		}
		function edgeXAtY(edge, y) {
			if (y <= edge.y1) return edge.x1;
			if (y >= edge.y2) return edge.x2;
			let min = 0;
			let max = 1;
			for (let i = 0; i < 18; i++) {
				const t = (min + max) / 2;
				const inverse = 1 - t;
				if (edge.y1 + 3 * edge.bend * inverse * t * (inverse - t) + (edge.y2 - edge.y1) * t * t * (3 - 2 * t) < y) min = t;
				else max = t;
			}
			const t = (min + max) / 2;
			return edge.x1 + (edge.x2 - edge.x1) * t * t * (3 - 2 * t);
		}
		function edgeIntersects(edge, viewport) {
			const left = viewport.left - edgeMargin;
			const right = viewport.right + edgeMargin;
			if (Math.max(edge.x1, edge.x2) < left || Math.min(edge.x1, edge.x2) > right) return false;
			const top = viewport.top - edgeMargin;
			const bottom = viewport.bottom + edgeMargin;
			if (edge.y2 < top || edge.y1 > bottom) return false;
			const xAtTop = edgeXAtY(edge, top);
			const xAtBottom = edgeXAtY(edge, bottom);
			return Math.max(xAtTop, xAtBottom) >= left && Math.min(xAtTop, xAtBottom) <= right;
		}
		function threadMapViewportContent(index, viewport) {
			const nodes = [];
			const edges = [];
			if (viewport === void 0) return {
				nodes,
				edges
			};
			for (const row of index.rows) {
				if (row.y - nodeMargin > viewport.bottom) break;
				if (row.y + row.height + nodeMargin >= viewport.top) {
					const start = lowerBound(row.nodes.length, (position) => {
						const node = row.nodes[position];
						return node.x + node.width + nodeMargin < viewport.left;
					});
					for (let i = start; i < row.nodes.length; i++) {
						const node = row.nodes[i];
						if (node.x - nodeMargin > viewport.right) break;
						nodes.push(node);
					}
				}
				if (row.edgeBottom + edgeMargin >= viewport.top) {
					for (const edge of row.edges) if (edgeIntersects(edge, viewport)) edges.push(edge);
				}
			}
			nodes.sort((left, right) => index.order.get(left.sessionId) - index.order.get(right.sessionId));
			return {
				nodes,
				edges
			};
		}
		//#endregion
		//#region lib/types/client/ThreadMapPane.js
		const VIEW_MODE_STORAGE_KEY = "dsh-threadmap.view-mode";
		const MIN_ZOOM = .7;
		const MAX_ZOOM = 1.4;
		const ZOOM_STEP = .1;
		function readViewMode() {
			if (typeof window === "undefined") return "focus";
			try {
				const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
				return stored === "tree" || stored === "compact" ? stored : "focus";
			} catch {
				return "focus";
			}
		}
		function ThreadMapPane(props) {
			const { sessionId, useTabInfo } = props;
			if (!useTabInfo().tab.visible) return null;
			return (0, react_jsx_runtime.jsx)(ThreadMapPaneContent, {
				...props,
				sessionId
			}, sessionId);
		}
		function ThreadMapPaneContent({ sessionId, model, load, replyPreviews, enable, open, deleteBranch, restoreBranch, ExportAction, t }) {
			const initialSnapshot = model.get(sessionId);
			const subscribe = (0, react.useCallback)((listener) => model.subscribe(listener), [model]);
			const getSnapshot = (0, react.useCallback)(() => model.get(sessionId), [model, sessionId]);
			const snapshot = (0, react.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
			const [phase, setPhase] = (0, react.useState)(initialSnapshot === void 0 ? "loading" : "ready");
			const [loadAttempt, setLoadAttempt] = (0, react.useState)(0);
			(0, react.useEffect)(() => {
				if (loadAttempt === 0 && model.get(sessionId) !== void 0) {
					setPhase("ready");
					return;
				}
				const controller = new AbortController();
				const { signal } = controller;
				setPhase("loading");
				load(sessionId, signal).then(() => {
					if (signal.aborted) return;
					setPhase("ready");
				}, () => {
					if (!signal.aborted) setPhase(model.get(sessionId) === void 0 ? "error" : "ready");
				});
				return () => {
					controller.abort();
				};
			}, [
				load,
				loadAttempt,
				model,
				sessionId
			]);
			const onEnable = async () => {
				setPhase("loading");
				try {
					await enable(sessionId);
					setPhase("ready");
				} catch {
					setPhase("error");
				}
			};
			if (phase === "loading") return (0, react_jsx_runtime.jsx)("div", {
				style: styles.status,
				children: t("loading")
			});
			if (phase === "error") return (0, react_jsx_runtime.jsxs)("div", {
				style: styles.status,
				children: [(0, react_jsx_runtime.jsx)("p", { children: t("unavailable") }), (0, react_jsx_runtime.jsx)("button", {
					style: styles.button,
					onClick: () => {
						setLoadAttempt((attempt) => attempt + 1);
					},
					children: t("retry")
				})]
			});
			if (snapshot === void 0) return (0, react_jsx_runtime.jsxs)("div", {
				style: styles.status,
				children: [
					(0, react_jsx_runtime.jsx)("strong", { children: t("empty.title") }),
					(0, react_jsx_runtime.jsx)("p", { children: t("empty.description") }),
					(0, react_jsx_runtime.jsx)("button", {
						style: styles.button,
						onClick: () => {
							onEnable();
						},
						children: t("enable")
					})
				]
			});
			return (0, react_jsx_runtime.jsx)(ThreadMapCanvas, {
				sessionId,
				snapshot,
				model,
				load,
				open,
				deleteBranch,
				restoreBranch,
				replyPreviews,
				ExportAction,
				t
			}, snapshot.map.id);
		}
		function ThreadMapCanvas({ sessionId, snapshot, model, load, open, deleteBranch, restoreBranch, replyPreviews, ExportAction, t }) {
			const mapId = snapshot.map.id;
			const nodes = (0, react.useMemo)(() => flattenThreadMap(snapshot), [snapshot]);
			const activeSessionId = (0, react.useMemo)(() => visibleThreadMapAncestor(snapshot, sessionId), [sessionId, snapshot]);
			const activePath = (0, react.useMemo)(() => new Set(getThreadMapPath(snapshot, activeSessionId)), [activeSessionId, snapshot]);
			const [deleteTarget, setDeleteTarget] = (0, react.useState)();
			const [trashOpen, setTrashOpen] = (0, react.useState)(false);
			const [mutatingBranch, setMutatingBranch] = (0, react.useState)(false);
			const [branchError, setBranchError] = (0, react.useState)(false);
			const cancelDeleteRef = (0, react.useRef)(null);
			const trashId = (0, react.useId)();
			const targetIndex = nodes.findIndex((node) => node.sessionId === deleteTarget);
			const targetNode = nodes[targetIndex];
			let deleteCount = 0;
			if (targetNode !== void 0) {
				let end = targetIndex + 1;
				while (end < nodes.length && nodes[end].depth > targetNode.depth) end++;
				deleteCount = end - targetIndex;
			}
			const deletedBranches = (0, react.useMemo)(() => {
				const visibleIds = new Set(nodes.map((node) => node.sessionId));
				return snapshot.members.filter((member) => member.deletedAt !== void 0 && visibleIds.has(member.parentSessionId ?? snapshot.map.rootSessionId));
			}, [nodes, snapshot]);
			(0, react.useEffect)(() => {
				if (deleteTarget !== void 0) cancelDeleteRef.current?.focus();
			}, [deleteTarget]);
			const [canvasState, setCanvasState] = (0, react.useState)(() => {
				const saved = model.getCanvasState(mapId, readViewMode());
				return {
					...saved,
					collapsed: new Set([...saved.collapsed].filter((id) => !activePath.has(id)))
				};
			});
			const [viewport, setViewport] = (0, react.useState)();
			const [previewTarget, setPreviewTarget] = (0, react.useState)();
			const previewId = (0, react.useId)();
			const nodeRefs = (0, react.useRef)(/* @__PURE__ */ new Map());
			const pendingFocus = (0, react.useRef)(void 0);
			const lastZoom = (0, react.useRef)(canvasState.zoom);
			const bodyRef = (0, react.useRef)(null);
			const frame = (0, react.useRef)(void 0);
			const dragRef = (0, react.useRef)(null);
			const visibleNodes = (0, react.useMemo)(() => filterCollapsedThreadMapNodes(nodes, canvasState.collapsed), [nodes, canvasState.collapsed]);
			const compact = canvasState.viewMode === "compact";
			const canvasLayout = (0, react.useMemo)(() => layoutThreadMapCanvas(visibleNodes, compact), [visibleNodes, compact]);
			const canvasIndex = (0, react.useMemo)(() => indexThreadMapCanvas(canvasLayout), [canvasLayout]);
			const drawn = (0, react.useMemo)(() => threadMapViewportContent(canvasIndex, viewport), [canvasIndex, viewport]);
			const activePreview = previewTarget !== void 0 && drawn.nodes.some((node) => node.sessionId === previewTarget.sessionId) ? previewTarget : void 0;
			const currentNode = nodes.find((node) => node.sessionId === sessionId);
			const canDeleteCurrent = currentNode !== void 0 && currentNode.depth > 0;
			const activeLabel = currentNode?.question ?? t("root.label");
			const parents = (0, react.useMemo)(() => new Set(nodes.map((node) => node.parentSessionId)), [nodes]);
			const persistCanvasState = (next) => {
				setCanvasState(next);
				const current = model.getCanvasState(mapId, next.viewMode);
				model.setCanvasState(mapId, {
					...current,
					viewMode: next.viewMode,
					zoom: next.zoom,
					collapsed: next.collapsed
				});
			};
			const persistViewport = (0, react.useCallback)(() => {
				const scroller = bodyRef.current;
				if (scroller === null || scroller.clientWidth === 0 || scroller.clientHeight === 0) return;
				const current = model.getCanvasState(mapId, canvasState.viewMode);
				model.setCanvasState(mapId, {
					...current,
					scrollLeft: scroller.scrollLeft,
					scrollTop: scroller.scrollTop,
					viewportInitialized: true
				});
			}, [
				canvasState.viewMode,
				mapId,
				model
			]);
			const measureViewport = (0, react.useCallback)(() => {
				const scroller = bodyRef.current;
				if (scroller === null || scroller.clientWidth === 0 || scroller.clientHeight === 0) return;
				const zoom = canvasState.zoom;
				const next = {
					left: scroller.scrollLeft / zoom,
					top: scroller.scrollTop / zoom,
					right: (scroller.scrollLeft + scroller.clientWidth) / zoom,
					bottom: (scroller.scrollTop + scroller.clientHeight) / zoom
				};
				setViewport((current) => current?.left === next.left && current.top === next.top && current.right === next.right && current.bottom === next.bottom ? current : next);
			}, [canvasState.zoom]);
			const scheduleViewport = (0, react.useCallback)(() => {
				if (frame.current !== void 0) return;
				frame.current = requestAnimationFrame(() => {
					frame.current = void 0;
					measureViewport();
				});
			}, [measureViewport]);
			(0, react.useLayoutEffect)(() => {
				const scroller = bodyRef.current;
				if (scroller === null) return;
				const saved = model.getCanvasState(mapId, canvasState.viewMode);
				const zoom = canvasState.zoom;
				if (saved.viewportInitialized) {
					const factor = zoom / lastZoom.current;
					scroller.scrollLeft = (saved.scrollLeft + scroller.clientWidth / 2) * factor - scroller.clientWidth / 2;
					scroller.scrollTop = (saved.scrollTop + scroller.clientHeight / 2) * factor - scroller.clientHeight / 2;
				} else {
					const current = canvasIndex.nodesById.get(sessionId);
					if (current !== void 0) {
						scroller.scrollLeft = (current.x + current.width / 2) * zoom - scroller.clientWidth / 2;
						scroller.scrollTop = (current.y + current.height / 2) * zoom - scroller.clientHeight / 2;
					}
				}
				lastZoom.current = zoom;
				persistViewport();
				measureViewport();
				const resize = new ResizeObserver(scheduleViewport);
				resize.observe(scroller);
				return () => {
					resize.disconnect();
					if (frame.current !== void 0) cancelAnimationFrame(frame.current);
					frame.current = void 0;
				};
			}, [
				canvasIndex,
				canvasState.viewMode,
				canvasState.zoom,
				mapId,
				measureViewport,
				model,
				persistViewport,
				scheduleViewport,
				sessionId
			]);
			(0, react.useLayoutEffect)(() => {
				const target = pendingFocus.current;
				if (target === void 0) return;
				const button = nodeRefs.current.get(target);
				if (button === void 0) return;
				pendingFocus.current = void 0;
				button.focus({ preventScroll: true });
			}, [drawn.nodes]);
			(0, react.useLayoutEffect)(() => {
				if (activePreview === void 0 && previewTarget !== void 0) setPreviewTarget(void 0);
			}, [activePreview, previewTarget]);
			(0, react.useEffect)(() => {
				try {
					window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, canvasState.viewMode);
				} catch {}
			}, [canvasState.viewMode]);
			const onNodeKeyDown = (event, nodeSessionId) => {
				if (event.key === "Escape" && previewTarget !== void 0) {
					event.preventDefault();
					event.stopPropagation();
					setPreviewTarget(void 0);
					return;
				}
				const direction = event.key === "ArrowUp" ? "parent" : event.key === "ArrowDown" ? "child" : event.key === "ArrowLeft" ? "previous" : event.key === "ArrowRight" ? "next" : void 0;
				if (direction === void 0) return;
				const target = getThreadMapNavigationTarget(visibleNodes, nodeSessionId, direction);
				if (target === void 0) return;
				event.preventDefault();
				const button = nodeRefs.current.get(target);
				if (button !== void 0) {
					button.focus();
					return;
				}
				const node = canvasIndex.nodesById.get(target);
				const scroller = bodyRef.current;
				if (node === void 0 || scroller === null) return;
				pendingFocus.current = target;
				scroller.scrollLeft = (node.x + node.width / 2) * canvasState.zoom - scroller.clientWidth / 2;
				scroller.scrollTop = (node.y + node.height / 2) * canvasState.zoom - scroller.clientHeight / 2;
				persistViewport();
				measureViewport();
			};
			const requestDelete = (target) => {
				if (mutatingBranch || target === snapshot.map.rootSessionId) return;
				setPreviewTarget(void 0);
				setBranchError(false);
				setTrashOpen(false);
				setDeleteTarget(target);
			};
			const updateBranch = async (operation) => {
				setMutatingBranch(true);
				setBranchError(false);
				try {
					await operation();
					setDeleteTarget(void 0);
				} catch {
					setBranchError(true);
					await load(sessionId).catch(() => void 0);
				} finally {
					setMutatingBranch(false);
				}
			};
			const dismissPreview = (anchor, trigger) => {
				setPreviewTarget((current) => current?.anchor === anchor && current.trigger === trigger ? void 0 : current);
			};
			const onCanvasPointerDown = (event) => {
				if (event.button !== 0 || event.target.closest("button") !== null) return;
				const scroller = bodyRef.current;
				if (scroller === null) return;
				dragRef.current = {
					pointerId: event.pointerId,
					x: event.clientX,
					y: event.clientY,
					left: scroller.scrollLeft,
					top: scroller.scrollTop
				};
				event.currentTarget.setPointerCapture(event.pointerId);
				event.preventDefault();
			};
			const onCanvasPointerMove = (event) => {
				const drag = dragRef.current;
				const scroller = bodyRef.current;
				if (drag === null || scroller === null || drag.pointerId !== event.pointerId) return;
				event.preventDefault();
				scroller.scrollLeft = drag.left - (event.clientX - drag.x);
				scroller.scrollTop = drag.top - (event.clientY - drag.y);
			};
			const finishCanvasDrag = (event) => {
				if (dragRef.current?.pointerId !== event.pointerId) return;
				dragRef.current = null;
				if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
			};
			return (0, react_jsx_runtime.jsxs)("section", {
				style: styles.root,
				"aria-label": t("type.label"),
				children: [
					(0, react_jsx_runtime.jsxs)("header", {
						style: styles.header,
						children: [
							(0, react_jsx_runtime.jsxs)("div", {
								style: styles.headerSummary,
								children: [(0, react_jsx_runtime.jsx)("strong", {
									style: styles.headerTitle,
									children: t("type.label")
								}), (0, react_jsx_runtime.jsx)("span", {
									style: styles.headerMeta,
									children: t("summary.position", {
										count: nodes.length,
										depth: activePath.size
									})
								})]
							}),
							ExportAction !== void 0 && (0, react_jsx_runtime.jsx)(ExportAction, { sessionId }, sessionId),
							(0, react_jsx_runtime.jsx)("div", {
								style: styles.viewSwitch,
								role: "group",
								"aria-label": t("view.label"),
								children: [
									"focus",
									"tree",
									"compact"
								].map((mode) => (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": canvasState.viewMode === mode,
									style: {
										...styles.viewButton,
										...canvasState.viewMode === mode ? styles.activeViewButton : {}
									},
									onClick: () => {
										persistCanvasState({
											...canvasState,
											viewMode: mode
										});
									},
									children: t(`view.${mode}`)
								}, mode))
							}),
							(0, react_jsx_runtime.jsxs)("div", {
								style: styles.zoomSwitch,
								role: "group",
								"aria-label": t("zoom.label"),
								children: [
									(0, react_jsx_runtime.jsx)("button", {
										type: "button",
										style: styles.zoomButton,
										"aria-label": t("zoom.out"),
										disabled: canvasState.zoom <= MIN_ZOOM,
										onClick: () => {
											persistCanvasState({
												...canvasState,
												zoom: Math.max(MIN_ZOOM, canvasState.zoom - ZOOM_STEP)
											});
										},
										children: "−"
									}),
									(0, react_jsx_runtime.jsxs)("button", {
										type: "button",
										style: styles.zoomValue,
										"aria-label": t("zoom.reset"),
										onClick: () => {
											persistCanvasState({
												...canvasState,
												zoom: 1
											});
										},
										children: [Math.round(canvasState.zoom * 100), "%"]
									}),
									(0, react_jsx_runtime.jsx)("button", {
										type: "button",
										style: styles.zoomButton,
										"aria-label": t("zoom.in"),
										disabled: canvasState.zoom >= MAX_ZOOM,
										onClick: () => {
											persistCanvasState({
												...canvasState,
												zoom: Math.min(MAX_ZOOM, canvasState.zoom + ZOOM_STEP)
											});
										},
										children: "+"
									})
								]
							}),
							(canDeleteCurrent || deletedBranches.length > 0) && (0, react_jsx_runtime.jsxs)("div", {
								style: styles.branchActions,
								children: [canDeleteCurrent && (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									style: styles.button,
									disabled: mutatingBranch,
									onClick: () => requestDelete(sessionId),
									children: t("branch.deleteCurrent")
								}), deletedBranches.length > 0 && (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									style: styles.button,
									"aria-expanded": trashOpen,
									"aria-controls": trashOpen ? trashId : void 0,
									disabled: mutatingBranch,
									onClick: () => {
										setTrashOpen((open) => !open);
										setDeleteTarget(void 0);
										setBranchError(false);
									},
									children: t("branch.trash", { count: deletedBranches.length })
								})]
							}),
							targetNode !== void 0 && (0, react_jsx_runtime.jsxs)("div", {
								style: styles.branchPanel,
								children: [
									(0, react_jsx_runtime.jsx)("strong", {
										style: styles.branchQuestion,
										children: targetNode.question
									}),
									(0, react_jsx_runtime.jsx)("div", { children: t(deleteCount > 1 ? "branch.confirmSubtree" : "branch.confirmNode", { count: deleteCount }) }),
									(0, react_jsx_runtime.jsxs)("div", {
										style: styles.branchActions,
										children: [(0, react_jsx_runtime.jsx)("button", {
											ref: cancelDeleteRef,
											type: "button",
											style: styles.button,
											disabled: mutatingBranch,
											onClick: () => {
												setDeleteTarget(void 0);
												setBranchError(false);
											},
											children: t("branch.cancel")
										}), (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											style: {
												...styles.button,
												...styles.dangerButton
											},
											disabled: mutatingBranch,
											onClick: () => {
												updateBranch(() => deleteBranch({
													sessionId: targetNode.sessionId,
													revision: snapshot.revision
												}));
											},
											children: t("branch.delete")
										})]
									})
								]
							}),
							trashOpen && deletedBranches.length > 0 && (0, react_jsx_runtime.jsx)("ul", {
								id: trashId,
								style: styles.trashList,
								children: deletedBranches.map((branch) => (0, react_jsx_runtime.jsxs)("li", {
									style: styles.trashItem,
									children: [(0, react_jsx_runtime.jsx)("span", {
										style: styles.branchQuestion,
										title: branch.question,
										children: branch.question
									}), (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										style: styles.button,
										"aria-label": t("branch.restoreLabel", { question: branch.question }),
										disabled: mutatingBranch,
										onClick: () => {
											updateBranch(() => restoreBranch(branch.sessionId));
										},
										children: t("branch.restore")
									})]
								}, branch.sessionId))
							}),
							branchError && (0, react_jsx_runtime.jsx)("div", {
								role: "alert",
								style: styles.branchPanel,
								children: t("branch.updateFailed")
							}),
							(0, react_jsx_runtime.jsxs)("div", {
								style: styles.contextNotice,
								role: "note",
								children: [
									t("context.inheritance", { depth: activePath.size }),
									" ",
									t("canvas.hint")
								]
							})
						]
					}),
					(0, react_jsx_runtime.jsx)("div", {
						ref: bodyRef,
						style: styles.body,
						onScroll: () => {
							persistViewport();
							scheduleViewport();
						},
						children: (0, react_jsx_runtime.jsx)("div", {
							style: {
								width: canvasLayout.width * canvasState.zoom,
								height: canvasLayout.height * canvasState.zoom,
								overflow: "clip"
							},
							children: (0, react_jsx_runtime.jsxs)("div", {
								style: {
									...styles.canvas,
									width: canvasLayout.width,
									height: canvasLayout.height,
									transform: `scale(${canvasState.zoom})`
								},
								role: "tree",
								"aria-label": t("type.label"),
								onPointerDown: onCanvasPointerDown,
								onPointerMove: onCanvasPointerMove,
								onPointerUp: finishCanvasDrag,
								onPointerCancel: finishCanvasDrag,
								children: [viewport !== void 0 && (0, react_jsx_runtime.jsx)("svg", {
									"aria-hidden": "true",
									width: viewport.right - viewport.left,
									height: viewport.bottom - viewport.top,
									viewBox: `${viewport.left} ${viewport.top} ${viewport.right - viewport.left} ${viewport.bottom - viewport.top}`,
									style: {
										...styles.canvasSvg,
										inset: "auto",
										left: viewport.left,
										top: viewport.top,
										overflow: "hidden"
									},
									children: drawn.edges.map(({ from, to, x1, y1, x2, y2, bend }) => {
										const active = activePath.has(to.sessionId) && activePath.has(from.sessionId);
										return (0, react_jsx_runtime.jsx)("path", {
											d: `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`,
											style: {
												...styles.edge,
												...active ? styles.activeEdge : {}
											}
										}, to.sessionId);
									})
								}), drawn.nodes.map((node) => {
									const current = node.sessionId === sessionId;
									const onActivePath = activePath.has(node.sessionId);
									const hasChildren = parents.has(node.sessionId);
									const branchCollapsed = canvasState.collapsed.has(node.sessionId);
									const label = node.question ?? t("root.label");
									return (0, react_jsx_runtime.jsxs)("div", {
										role: "none",
										style: {
											...styles.nodeShell,
											left: node.x,
											top: node.y,
											width: node.width,
											height: node.height
										},
										children: [
											(0, react_jsx_runtime.jsxs)("span", {
												"aria-hidden": "true",
												style: styles.depthBadge,
												children: ["L", node.depth]
											}),
											(0, react_jsx_runtime.jsx)("button", {
												ref: (element) => {
													if (element === null) nodeRefs.current.delete(node.sessionId);
													else nodeRefs.current.set(node.sessionId, element);
												},
												type: "button",
												role: "treeitem",
												"aria-current": current ? "step" : void 0,
												"aria-level": node.depth + 1,
												"aria-label": current ? `${label}，${t("current.label")}` : label,
												"aria-describedby": activePreview?.sessionId === node.sessionId ? previewId : void 0,
												style: {
													...styles.node,
													...hasChildren ? styles.nodeWithAction : {},
													...canvasState.viewMode === "compact" ? styles.compactNode : {},
													...onActivePath ? styles.pathNode : {},
													...canvasState.viewMode === "focus" && !onActivePath ? styles.offPathNode : {},
													...node.depth === 0 ? styles.rootNode : {},
													...current ? styles.currentNode : {}
												},
												onPointerEnter: (event) => {
													if (event.pointerType !== "touch") setPreviewTarget({
														sessionId: node.sessionId,
														anchor: event.currentTarget,
														trigger: "pointer"
													});
												},
												onPointerLeave: (event) => {
													dismissPreview(event.currentTarget, "pointer");
												},
												onFocus: (event) => {
													if (event.currentTarget.matches(":focus-visible")) setPreviewTarget({
														sessionId: node.sessionId,
														anchor: event.currentTarget,
														trigger: "keyboard"
													});
												},
												onBlur: (event) => {
													dismissPreview(event.currentTarget, "keyboard");
												},
												onClick: () => {
													setPreviewTarget(void 0);
													persistViewport();
													open(node.sessionId);
												},
												onKeyDown: (event) => {
													onNodeKeyDown(event, node.sessionId);
												},
												onContextMenu: node.depth === 0 ? void 0 : (event) => {
													event.preventDefault();
													requestDelete(node.sessionId);
												},
												children: (0, react_jsx_runtime.jsx)("span", {
													style: {
														...styles.nodeText,
														...canvasState.viewMode === "compact" ? styles.compactNodeText : {}
													},
													children: label
												})
											}),
											hasChildren && (!onActivePath || current) && (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-label": t(branchCollapsed ? "branch.expand" : "branch.collapse", { question: label }),
												"aria-expanded": !branchCollapsed,
												style: {
													...styles.branchButton,
													...canvasState.viewMode === "compact" ? styles.compactBranchButton : {}
												},
												onClick: () => {
													const next = new Set(canvasState.collapsed);
													if (next.has(node.sessionId)) next.delete(node.sessionId);
													else next.add(node.sessionId);
													persistCanvasState({
														...canvasState,
														collapsed: next
													});
												},
												children: branchCollapsed ? "+" : "−"
											})
										]
									}, node.sessionId);
								})]
							})
						})
					}),
					activePreview !== void 0 && (0, react_jsx_runtime.jsx)(NodeReplyPreview, {
						target: activePreview,
						id: previewId,
						previews: replyPreviews,
						viewport,
						t
					}, activePreview.sessionId),
					(0, react_jsx_runtime.jsx)("span", {
						style: styles.visuallyHidden,
						"aria-live": "polite",
						children: t("current.announcement", { question: activeLabel })
					})
				]
			});
		}
		function NodeReplyPreview({ target, id, previews, viewport, t }) {
			const { anchor, sessionId } = target;
			const ref = (0, react.useRef)(null);
			const [position, setPosition] = (0, react.useState)({ visibility: "hidden" });
			const getRevision = (0, react.useCallback)(() => previews.revision(sessionId), [previews, sessionId]);
			const revision = (0, react.useSyncExternalStore)(previews.subscribe, getRevision, getRevision);
			const [result, setResult] = (0, react.useState)();
			(0, react.useLayoutEffect)(() => {
				const panel = ref.current?.parentElement?.getBoundingClientRect();
				if (panel === void 0) return;
				const node = anchor.getBoundingClientRect();
				const width = Math.min(300, panel.width - 16);
				setPosition({
					width,
					left: Math.max(8, Math.min(node.left - panel.left, panel.width - width - 8)),
					...panel.bottom - node.bottom >= 140 || node.top - panel.top < 140 ? { top: node.bottom - panel.top + 8 } : { bottom: panel.bottom - node.top + 8 }
				});
			}, [anchor, viewport]);
			(0, react.useEffect)(() => {
				const controller = new AbortController();
				const { signal } = controller;
				const read = () => {
					previews.load(sessionId, signal).then((text) => {
						if (!signal.aborted) setResult({
							revision,
							reply: { text }
						});
					}, () => {
						if (!signal.aborted) setResult({ revision });
					});
				};
				if (previews.get(sessionId) !== void 0) {
					read();
					return () => {
						controller.abort();
					};
				}
				const timer = window.setTimeout(read, 180);
				return () => {
					window.clearTimeout(timer);
					controller.abort();
				};
			}, [
				previews,
				revision,
				sessionId
			]);
			const current = result?.revision === revision ? result : void 0;
			const reply = previews.get(sessionId) ?? current?.reply;
			const text = reply !== void 0 ? reply.text ?? t("preview.empty") : current === void 0 ? t("preview.loading") : t("preview.unavailable");
			return (0, react_jsx_runtime.jsx)("div", {
				ref,
				id,
				role: "tooltip",
				"aria-live": "polite",
				style: {
					...styles.replyPreview,
					...position
				},
				children: text
			});
		}
		//#endregion
		//#region lib/types/client/ThreadMapTitle.js
		function ThreadMapTitle({ useTabInfo }) {
			return useTabInfo().tab.title;
		}
		//#endregion
		//#region lib/types/client/quote-branch.js
		const SLOT = "conversation.chat.text-interaction";
		const ACTION = "threadmap-quote-branch";
		function selectedAnswer(chat) {
			const selection = document.getSelection();
			if (chat === void 0 || selection === null || selection.isCollapsed) return;
			const rowOf = (node) => (node instanceof Element ? node : node?.parentElement)?.closest("[data-chat-node-key]");
			const row = rowOf(selection.anchorNode);
			if (row === void 0 || row === null || row !== rowOf(selection.focusNode)) return;
			const node = chat.nodes.get(row.dataset.chatNodeKey ?? "");
			if (node?.kind !== "assistant-step" || node.location.turn === void 0) return;
			const { turn, end } = node.location.turn;
			if (end !== void 0) return {
				turn,
				atSeq: end.seq
			};
		}
		function registerQuoteBranch(ctx, t, hasMember) {
			const conversation = ctx.get("uiConversation");
			if (conversation?.interactions === void 0) return;
			const slots = ctx.slots;
			const answer = (id) => selectedAnswer(conversation.binding(id).target("chat").getSnapshot());
			function QuoteBranchAction(props) {
				const sessionId = props.useSession((state) => state.sessionId);
				const source = answer(sessionId);
				if (source === void 0) return null;
				const label = t("branch.quote");
				const insertQuote = (branch) => {
					const text = props.readText();
					if (text === null) return;
					if (!props.inputActions.insertQuote(text, branch ? {
						label,
						title: t("branch.quote.source", { turn: source.turn }),
						body: text,
						forkSource: {
							sessionId,
							atSeq: source.atSeq
						}
					} : void 0)) return;
					props.clearSelection();
					props.dismiss();
				};
				const button = (text, branch) => react.default.createElement("button", {
					type: "button",
					style: styles.button,
					onPointerDown: (event) => {
						event.preventDefault();
					},
					onClick: () => {
						insertQuote(branch);
					}
				}, text);
				return react.default.createElement("div", { style: {
					display: "flex",
					gap: 4
				} }, button(t("branch.quote.plain"), false), button(label, true));
			}
			ctx.effect(() => slots.inject(SLOT, () => slots.register({
				name: SLOT,
				key: ACTION
			}, QuoteBranchAction)), "thread-map: quote branch action");
			const interactions = conversation.interactions;
			ctx.effect(() => interactions.register({
				id: ACTION,
				priority: 1,
				onInteraction(request) {
					if (request.trigger !== "selection" || !hasMember(request.sessionId) || request.readText() === null || answer(request.sessionId) === void 0) return;
					request.open();
				}
			}), "thread-map: quote branch gesture");
		}
		//#endregion
		//#region lib/types/client/reply-preview-cache.js
		const maxAgeMs = 6e4;
		const maxEntries = 128;
		/** Retain recent excerpts for this client, with validity tied to the DSH session list. */
		var ReplyPreviewCache = class {
			sessions;
			read;
			entries = /* @__PURE__ */ new Map();
			constructor(sessions, read) {
				this.sessions = sessions;
				this.read = read;
			}
			subscribe = (listener) => this.sessions.subscribe(listener);
			revision(id) {
				const row = this.sessions.getSnapshot().byId[id];
				return row === void 0 ? void 0 : `${row.updatedAt}:${row.running}:${row.blank}`;
			}
			get(id) {
				const entry = this.entries.get(id);
				return entry !== void 0 && entry.expiresAt > Date.now() && entry.revision === this.revision(id) ? entry : void 0;
			}
			/** Discard entries as soon as a session starts, changes, or leaves the list. */
			prune() {
				for (const id of this.entries.keys()) if (this.get(id) === void 0) this.entries.delete(id);
			}
			async load(id, signal) {
				signal.throwIfAborted();
				const entry = this.get(id);
				if (entry !== void 0) {
					this.entries.delete(id);
					this.entries.set(id, entry);
					return entry.text;
				}
				const revision = this.revision(id);
				let changed = false;
				const unsubscribe = this.subscribe(() => {
					if (this.revision(id) !== revision) changed = true;
				});
				try {
					const text = await this.read(id, signal);
					signal.throwIfAborted();
					const row = this.sessions.getSnapshot().byId[id];
					if (!changed && revision !== void 0 && row?.running === false && this.revision(id) === revision) {
						this.prune();
						this.entries.delete(id);
						this.entries.set(id, {
							text,
							revision,
							expiresAt: Date.now() + maxAgeMs
						});
						if (this.entries.size > maxEntries) this.entries.delete(this.entries.keys().next().value);
					}
					return text;
				} finally {
					unsubscribe();
				}
			}
		};
		//#endregion
		//#region lib/types/client/index.js
		const NS = "threadMap";
		const EXPORT_RENDER_MODE_ATTRIBUTE = "data-dsh-threadmap-export-open";
		const NAVIGATION_MOTION_ATTRIBUTE = "data-dsh-threadmap-navigation";
		const inject = [
			"slots",
			"locale",
			"remote",
			"sessions",
			"sidebarRight",
			"sidebarRightTabs",
			"conversationSubmitTargets",
			"uiConversation",
			"uiWorkspace",
			"workspaceSessionPresentation"
		];
		function valueOf(result) {
			if (!result.ok) throw new Error(result.error.message);
			return result.value;
		}
		function registerUi(ctx) {
			const missing = missingCompatibilityServices(ctx);
			if (missing.length > 0) throw new Error(`dsh-threadmap requires compatibility services: ${missing.join(", ")}`);
			const sessions = ctx.get("sessions");
			const remote = ctx.remote.threadMap;
			const model = new ThreadMapClientModel();
			const presentation = ctx.get("workspaceSessionPresentation");
			const submitTargets = ctx.get("conversationSubmitTargets");
			const usesModernHost = presentation.invalidate !== void 0;
			const exportedSessions = /* @__PURE__ */ new Set();
			const unacceptedBranches = /* @__PURE__ */ new Map();
			const navigationTimers = /* @__PURE__ */ new Set();
			let navigationMotionTimer;
			let navigationRevision = 0;
			const navigationMotionStyle = document.createElement("style");
			navigationMotionStyle.dataset.dshThreadMapNavigationMotion = "";
			navigationMotionStyle.textContent = `
html[${NAVIGATION_MOTION_ATTRIBUTE}] {
  --ds-transition-duration-slow: 0s;
}`;
			document.head.append(navigationMotionStyle);
			const suppressNavigationMotion = () => {
				document.documentElement.setAttribute(NAVIGATION_MOTION_ATTRIBUTE, "");
				if (navigationMotionTimer !== void 0) clearTimeout(navigationMotionTimer);
				navigationMotionTimer = setTimeout(() => {
					navigationMotionTimer = void 0;
					document.documentElement.removeAttribute(NAVIGATION_MOTION_ATTRIBUTE);
				}, 450);
			};
			ctx.effect(() => () => {
				if (navigationMotionTimer !== void 0) clearTimeout(navigationMotionTimer);
				navigationMotionStyle.remove();
				document.documentElement.removeAttribute(NAVIGATION_MOTION_ATTRIBUTE);
			}, "thread-map: navigation motion");
			const exportRenderStyle = document.createElement("style");
			exportRenderStyle.dataset.dshThreadMapExportRender = "";
			exportRenderStyle.textContent = `
html[${EXPORT_RENDER_MODE_ATTRIBUTE}] [data-chat-flow] > [data-chat-flow-key] {
  content-visibility: auto;
  contain-intrinsic-block-size: auto 120px;
}
html[${EXPORT_RENDER_MODE_ATTRIBUTE}] [data-chat-flow-kind="assistant-step"] :where(
  p, ul, ol, pre, table, blockquote, h1, h2, h3, h4, h5, h6, hr
) {
  content-visibility: auto;
  contain-intrinsic-block-size: auto 96px;
}
html[${EXPORT_RENDER_MODE_ATTRIBUTE}] [data-chat-flow-kind="assistant-step"] :where(table, ul, ol) {
  contain-intrinsic-block-size: auto 220px;
}`;
			document.head.append(exportRenderStyle);
			const syncExportRenderMode = () => {
				const current = selectedSessionId(sessions.list.getSnapshot());
				document.documentElement.toggleAttribute(EXPORT_RENDER_MODE_ATTRIBUTE, current !== void 0 && exportedSessions.has(current));
			};
			const stopExportRenderMode = sessions.list.subscribe(syncExportRenderMode);
			ctx.effect(() => () => {
				stopExportRenderMode();
				exportRenderStyle.remove();
				document.documentElement.removeAttribute(EXPORT_RENDER_MODE_ATTRIBUTE);
			}, "thread-map: exported conversation render mode");
			const openThreadMapSession = async (sessionId) => {
				const revision = ++navigationRevision;
				const alreadyCurrent = selectedSessionId(sessions.list.getSnapshot()) === sessionId;
				if ("prepareTabIn" in ctx.sidebarRight && typeof ctx.sidebarRight.prepareTabIn === "function") ctx.sidebarRight.prepareTabIn(sessionId, THREAD_MAP_KIND);
				if (!alreadyCurrent) {
					const warmable = sessions.binding(sessionId)?.session;
					if (typeof warmable?.open === "function") await warmable.open();
					if (revision !== navigationRevision) return;
					suppressNavigationMotion();
					react.default.startTransition(() => {
						ctx.uiWorkspace.openSession(sessionId);
					});
				}
				if (usesModernHost) {
					const reveal = (frames) => {
						if (revision !== navigationRevision) return;
						if (selectedSessionId(sessions.list.getSnapshot()) === sessionId) try {
							ctx.sidebarRight.openTab(THREAD_MAP_KIND);
							return;
						} catch (error) {
							if (frames === 0) {
								console.warn("ThreadMap could not open its tab", error);
								return;
							}
						}
						if (frames === 0) return;
						const timer = setTimeout(() => {
							navigationTimers.delete(timer);
							reveal(frames - 1);
						}, 16);
						navigationTimers.add(timer);
					};
					reveal(30);
				}
			};
			ctx.effect(() => () => {
				for (const timer of navigationTimers) clearTimeout(timer);
				navigationTimers.clear();
			}, "thread-map: navigation timers");
			const load = async (sessionId, signal) => {
				signal?.throwIfAborted();
				let snapshot;
				if (signal === void 0) snapshot = valueOf(await remote.get({ sessionId }));
				else for await (const item of remote.readGraph({ sessionId }, signal)) snapshot = item.snapshot;
				signal?.throwIfAborted();
				if (snapshot !== void 0) model.update(snapshot);
				return snapshot;
			};
			const replyPreviews = new ReplyPreviewCache(sessions.list, async (sessionId, signal) => {
				let excerpt;
				for await (const item of remote.readReplyPreview({ sessionId }, signal)) excerpt = item.excerpt;
				signal.throwIfAborted();
				return excerpt;
			});
			ctx.effect(() => replyPreviews.subscribe(() => replyPreviews.prune()), "thread-map: reply preview cache");
			const enable = async (rootSessionId) => {
				const value = valueOf(await remote.enable({ rootSessionId }));
				model.update(value.snapshot);
				return value;
			};
			const deleteBranch = async (request) => {
				const snapshot = valueOf(await remote.deleteBranch(request));
				model.update(snapshot);
				for (const [source, pending] of unacceptedBranches) {
					const current = model.get(pending.child);
					if (current?.map.id === snapshot.map.id && visibleThreadMapAncestor(current, pending.child) !== pending.child) unacceptedBranches.delete(source);
				}
				const selected = selectedSessionId(sessions.list.getSnapshot());
				if (selected === void 0) return;
				const current = model.get(selected);
				if (current?.map.id !== snapshot.map.id) return;
				const fallback = visibleThreadMapAncestor(current, selected);
				if (fallback !== selected) openThreadMapSession(fallback).catch((error) => {
					console.warn("ThreadMap could not open the parent of a deleted branch", error);
				});
			};
			const restoreBranch = async (sessionId) => {
				model.update(valueOf(await remote.restoreBranch({ sessionId })));
			};
			const t = ctx.locale.bind(NS);
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "thread-map: dictionaries");
			if (submitTargets.supportsQuoteFork === true) registerQuoteBranch(ctx, t, (id) => model.rootFor(id) !== void 0);
			ctx.effect(() => ctx.sidebarRightTabs.register(threadMapDefinition(t)), "thread-map: tab type");
			ctx.effect(() => presentation.register(THREAD_MAP_ID, (list) => model.project(list, usesModernHost)), "thread-map: workspace projection");
			if (usesModernHost) ctx.effect(() => model.subscribe(() => presentation.invalidate?.()), "thread-map: projection updates");
			const indexReady = (async () => {
				try {
					model.mergeMembershipIndex(valueOf(await remote.membershipIndex()));
					if (!usesModernHost) await sessions.refresh();
				} catch (error) {
					console.warn("ThreadMap could not load the membership index", error);
				}
			})();
			ctx.effect(() => submitTargets.register(THREAD_MAP_ID, async (request) => {
				const sources = new Set(request.quotes?.flatMap(({ summary }) => summary?.forkSource?.sessionId === request.sourceSessionId ? [summary.forkSource.atSeq] : []));
				if (sources.size > 1) throw new Error(t("branch.quote.conflict"));
				const atSeq = [...sources][0];
				if (request.mode === "steer" && atSeq === void 0) return void 0;
				if (model.rootFor(request.sourceSessionId) === void 0) await indexReady;
				const root = model.rootFor(request.sourceSessionId) ?? (await load(request.sourceSessionId))?.map.rootSessionId;
				if (root === void 0) return void 0;
				const snapshot = model.get(request.sourceSessionId);
				if (snapshot !== void 0 && visibleThreadMapAncestor(snapshot, request.sourceSessionId) !== request.sourceSessionId) throw new Error(t("branch.deleted"));
				const binding = sessions.binding(request.sourceSessionId);
				if (atSeq === void 0 && binding?.session.getSnapshot().blank === true && request.sourceSessionId !== root) return void 0;
				const previous = unacceptedBranches.get(request.sourceSessionId);
				let pending = previous?.text === request.text && previous.atSeq === atSeq ? previous : void 0;
				if (pending === void 0) {
					const forked = valueOf(await remote.fork({
						parentSessionId: request.sourceSessionId,
						question: request.text,
						...atSeq === void 0 ? {} : { atSeq }
					}));
					pending = {
						text: request.text,
						atSeq,
						child: forked.childSessionId
					};
					if (request.afterAccepted !== void 0) unacceptedBranches.set(request.sourceSessionId, pending);
					model.update(forked.snapshot);
				}
				const child = pending.child;
				await sessions.refresh();
				const openTarget = () => {
					if (unacceptedBranches.get(request.sourceSessionId) === pending) unacceptedBranches.delete(request.sourceSessionId);
					if (selectedSessionId(sessions.list.getSnapshot()) === request.sourceSessionId) openThreadMapSession(child).catch((error) => {
						console.warn("ThreadMap could not open the new branch", error);
					});
				};
				if (request.afterAccepted !== void 0) request.afterAccepted(openTarget);
				else openTarget();
				return child;
			}), "thread-map: submit target");
			const paneInjected = () => ({
				model,
				load,
				replyPreviews,
				enable,
				deleteBranch,
				restoreBranch,
				open: openThreadMapSession,
				...usesModernHost ? { ExportAction: ExportFromPane } : {}
			});
			ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
				name: "sidebar.right.pane.tab",
				key: THREAD_MAP_ID,
				locale: NS,
				inject: paneInjected
			}, ThreadMapPane)), "thread-map: pane");
			ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
				name: "sidebar.right.pane.tab.title",
				key: THREAD_MAP_ID
			}, ThreadMapTitle)), "thread-map: title");
			function ExportBranchAction({ sessionId, seq, unavailable, t: translate }) {
				const [state, setState] = react.default.useState("idle");
				const pending = react.default.useRef(false);
				const label = state === "exporting" ? translate("exporting") : state === "failed" ? translate("export.failed") : translate("export");
				const onExport = async () => {
					if (pending.current) return;
					pending.current = true;
					setState("exporting");
					try {
						const childSessionId = await sessions.fork({
							sessionId,
							...seq === void 0 ? {} : { atSeq: seq },
							increaseTitle: true
						});
						exportedSessions.add(childSessionId);
						document.documentElement.setAttribute(EXPORT_RENDER_MODE_ATTRIBUTE, "");
						const timer = setTimeout(() => {
							navigationTimers.delete(timer);
							react.default.startTransition(() => {
								ctx.uiWorkspace.openSession(childSessionId);
							});
						}, 0);
						navigationTimers.add(timer);
					} catch {
						pending.current = false;
						setState("failed");
					}
				};
				return react.default.createElement("button", {
					type: "button",
					disabled: unavailable || state === "exporting",
					title: label,
					"aria-label": label,
					"aria-live": "polite",
					onClick: () => {
						onExport();
					}
				}, label);
			}
			function ExportFromPane({ sessionId }) {
				const session = sessions.binding(sessionId)?.session;
				const canExport = react.default.useSyncExternalStore((listener) => session?.subscribe(listener) ?? (() => {}), () => {
					const state = session?.getSnapshot();
					return state !== void 0 && !state.blank && !state.running;
				});
				return react.default.createElement(ExportBranchAction, {
					sessionId,
					unavailable: !canExport,
					t
				});
			}
			if (!usesModernHost) {
				const legacySlots = ctx.slots;
				ctx.effect(() => legacySlots.inject("conversation.chat.branch-action", () => legacySlots.register({
					name: "conversation.chat.branch-action",
					locale: NS,
					select: (owner) => model.rootFor(owner.sessionId) === void 0 ? null : {}
				}, ExportBranchAction)), "thread-map: branch export");
			}
		}
		async function apply(ctx) {
			const disposeRemote = await ctx.remote.$mount(TYPERT_REMOTE);
			const ui = ctx.inject([
				"slots",
				"locale",
				"remote.threadMap",
				"sessions",
				"sidebarRight",
				"sidebarRightTabs",
				"conversationSubmitTargets",
				"uiConversation",
				"uiWorkspace",
				"workspaceSessionPresentation"
			], registerUi);
			try {
				await ui;
			} catch (error) {
				await ui.dispose();
				await disposeRemote();
				throw error;
			}
			return async () => {
				await ui.dispose();
				await disposeRemote();
			};
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map