export function toLaunchpadSortOrder(
  sortKey: string | null,
  sortOrder: "ascending" | "descending" | "none",
  defaultOrder: string,
): string {
  if (sortKey === null || sortOrder === "none") return defaultOrder;
  return `${sortOrder === "descending" ? "-" : ""}${sortKey}`;
}
