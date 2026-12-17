// This could/should be moved somewhere when we notice that config or its parts need to be shared between different routes.
import { enumCodec, strCodec, superhref } from "@canonical/superhref";
import type { OwnedKey, SuperhrefPatchInput } from "@canonical/superhref";
import {
  choiceCodec,
  flagCodec,
  launchpadNameCodec,
  textCodec,
} from "#lib/codecs/index.js";
import {
  MANAGE_VIEWS_PANEL as PANELS,
  tableBrowserQueryCodecs,
} from "#lib/launchpad-components/TableBrowser/codecs.js";
import {
  POCKETS,
  SEARCH_MATCHES,
} from "#lib/modules/packages/filters/constants.js";
import type { PackagesFilters } from "#lib/modules/packages/filters/schema.js";
import { DEFAULT_TABLE_VIEW_SLUG } from "#lib/modules/packages/table-views/constants.js";
import { MAX_PAGE_SIZE } from "#lib/schemas/index.js";
import { page } from "$app/state";

/** The packages table columns, in display order.*/
export const PACKAGES_TABLE_COLUMNS = [
  { key: "source-package", label: "Source package", sortable: true },
  { key: "series", label: "Series", sortable: true },
  { key: "pocket", label: "Pocket", sortable: true },
  { key: "binary-packages", label: "Binary packages", sortable: false },
  { key: "status", label: "Status", sortable: true },
] as const satisfies readonly {
  key: string;
  label: string;
  sortable: boolean;
}[];

export const SORTABLE_PACKAGES_COLUMNS = PACKAGES_TABLE_COLUMNS.flatMap(
  (column) => (column.sortable ? [column.key] : []),
);

/**
 * Create constant for the superhref key only
 * if it is meant to be used in a place where you
 * cannot rely on types
 */
export const BINARY_PACKAGE_QUERY_PARAM = "binary-package";
export const PANEL_QUERY_PARAM = "panel";
export const MANAGE_VIEWS_PANEL = PANELS.packages;

export const DEFAULT_PAGE_SIZE = 25;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, MAX_PAGE_SIZE];

const { schema, actions } = tableBrowserQueryCodecs(
  "packages",
  {
    search: textCodec(),
    match: choiceCodec(SEARCH_MATCHES, "contains"),
    series: launchpadNameCodec(),
    pocket: enumCodec(POCKETS),
    maintainer: launchpadNameCodec(),
    signer: launchpadNameCodec(),
    "maintainer-search": textCodec(),
    "signer-search": textCodec(),
    "ubuntu-change": flagCodec(),
    "all-statuses": flagCodec(),
  },
  SORTABLE_PACKAGES_COLUMNS,
  DEFAULT_TABLE_VIEW_SLUG,
);

const packagesQuerySchema = {
  ...schema,
  [BINARY_PACKAGE_QUERY_PARAM]: strCodec(),
};

export const QueryParams = superhref(packagesQuerySchema, { actions });

// const x = QueryParams.bind(new URL(page.url.href));

export type BoundPackagesQueryParams = ReturnType<typeof QueryParams.bind>;

export type PackageOwnedQueryKey = OwnedKey<typeof packagesQuerySchema>;

export const CLEARED_FILTER_PARAMS = {
  packages: {
    search: null,
    series: null,
    pocket: null,
    maintainer: null,
    signer: null,
    "maintainer-search": null,
    "signer-search": null,
    "ubuntu-change": null,
    "all-statuses": null,
  },
} as const satisfies SuperhrefPatchInput<typeof packagesQuerySchema>;

export function toPackagesFilters({
  packages: queryParams,
}: BoundPackagesQueryParams): PackagesFilters {
  return {
    search: queryParams.search ?? undefined,
    match: queryParams.match,
    series: queryParams.series ?? undefined,
    pocket: queryParams.pocket ?? undefined,
    maintainer: queryParams.maintainer ?? undefined,
    signer: queryParams.signer ?? undefined,
    ubuntuChange: queryParams["ubuntu-change"],
    allStatuses: queryParams["all-statuses"],
  };
}
