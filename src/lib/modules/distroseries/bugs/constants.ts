export const BUG_STATUSES = [
  "New",
  "Incomplete",
  "Opinion",
  "Invalid",
  "Won't Fix",
  "Expired",
  "Confirmed",
  "Triaged",
  "In Progress",
  "Deferred",
  "Fix Committed",
  "Fix Released",
  "Does Not Exist",
] as const;

export const BUG_IMPORTANCES = [
  "Critical",
  "High",
  "Medium",
  "Low",
  "Wishlist",
  "Unknown",
  "Undecided",
] as const;

export const BUGS_TABLE_COLUMNS = [
  { key: "id", label: "ID", sortable: true },
  { key: "title", label: "Title", sortable: true },
  { key: "importance", label: "Importance", sortable: true },
  { key: "status", label: "Status", sortable: true },
] as const satisfies readonly {
  key: string;
  label: string;
  sortable: boolean;
}[];

export const SORTABLE_BUGS_TABLE_COLUMNS = BUGS_TABLE_COLUMNS.flatMap(
  (column) => (column.sortable ? [column.key] : []),
);
