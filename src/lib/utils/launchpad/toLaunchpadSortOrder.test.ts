import { describe, expect, it } from "vitest";
import { toLaunchpadSortOrder } from "./toLaunchpadSortOrder.js";

describe("toLaunchpadSortOrder converts table sorting to Launchpad ordering", () => {
  it.each([
    [null, "none", "-date_created"],
    [null, "ascending", "-date_created"],
    [null, "descending", "-date_created"],
    ["series", "none", "-date_created"],
    ["series", "ascending", "series"],
    ["series", "descending", "-series"],
  ] as const)("converts %s %s to %s", (sortKey, sortOrder, expected) => {
    expect(toLaunchpadSortOrder(sortKey, sortOrder, "-date_created")).toBe(
      expected,
    );
  });
});
