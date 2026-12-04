import * as v from "valibot";

// TODO: Remove this fallback once the generated client provides a
// searchTasksCounts response contract.
// https://warthogs.atlassian.net/browse/LP-5191
const countSchema = v.pipe(v.number(), v.safeInteger(), v.minValue(0));

export const bugTaskCountsSchema = v.object({
  total: countSchema,
  by_status: v.object({
    NEW: countSchema,
    INCOMPLETE: countSchema,
    OPINION: countSchema,
    INVALID: countSchema,
    WONTFIX: countSchema,
    EXPIRED: countSchema,
    CONFIRMED: countSchema,
    TRIAGED: countSchema,
    INPROGRESS: countSchema,
    DEFERRED: countSchema,
    FIXCOMMITTED: countSchema,
    FIXRELEASED: countSchema,
    DOESNOTEXIST: countSchema,
  }),
  by_importance: v.object({
    UNKNOWN: countSchema,
    UNDECIDED: countSchema,
    CRITICAL: countSchema,
    HIGH: countSchema,
    MEDIUM: countSchema,
    LOW: countSchema,
    WISHLIST: countSchema,
  }),
});
