import * as v from "valibot";
import { launchpadNameSchema } from "#lib/schemas/launchpadName.js";

/** Parses API-shaped bug filters */
export const ParsedBugsFiltersSchema = v.object({
  assignedTo: v.undefinedable(launchpadNameSchema),
  subscribedBy: v.undefinedable(launchpadNameSchema),
  tag: v.undefinedable(v.string()),
});
