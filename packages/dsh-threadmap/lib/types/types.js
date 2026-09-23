/** Shared, browser-safe ThreadMap persistence and Remote vocabulary. */
import { z } from 'zod';
/** Brand a wire or storage string as a ThreadMap identity. */
export function ThreadMapId(value) {
    return value;
}
const sessionIdSchema = z.string().transform(value => value);
const threadMapIdSchema = z.string().transform(ThreadMapId);
/** Durable metadata shared by every node in one map. */
export const threadMapRecordSchema = z.object({
    id: threadMapIdSchema,
    rootSessionId: sessionIdSchema,
    createdAt: z.string(),
    deletedAt: z.string().optional(),
});
/** Durable relationship between one DSH Session and its parent map node. */
export const threadMapMemberSchema = z.object({
    mapId: threadMapIdSchema,
    sessionId: sessionIdSchema,
    parentSessionId: sessionIdSchema.optional(),
    turnEndSeq: z.number().int().nonnegative().optional(),
    question: z.string().min(1),
    deletedAt: z.string().optional(),
});
/** One atomically persisted map aggregate. */
export const threadMapAggregateSchema = z.object({
    map: threadMapRecordSchema,
    members: z.array(threadMapMemberSchema),
    revision: z.number().int().nonnegative(),
});
//# sourceMappingURL=types.js.map