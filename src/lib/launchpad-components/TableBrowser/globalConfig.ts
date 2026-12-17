import {
  IMAGES_TABLE_COLUMNS,
  SORTABLE_IMAGES_TABLE_COLUMNS,
} from "#lib/modules/distroseries/images/constants.js";
import { DEFAULT_TABLE_VIEW_SLUG as DEFAULT_IMAGES_TABLE_VIEW_SLUG } from "#lib/modules/distroseries/images/table-views/constants.js";
import {
  PACKAGES_TABLE_COLUMNS,
  SORTABLE_PACKAGES_COLUMNS,
} from "#lib/modules/packages/constants.js";
import { DEFAULT_TABLE_VIEW_SLUG as DEFAULT_PACKAGES_TABLE_VIEW_SLUG } from "#lib/modules/packages/table-views/constants.js";
import { MAX_PAGE_SIZE } from "#lib/schemas/index.js";
import type { TableBrowserDomain } from "./context.js";
import type { Filter } from "./types.js";

type TableBrowserConfigShape = {
  manageViewsSlug: string;
  filterConfig: readonly Filter[];
  defaultViewSlug: string;
  pageSizeOptions: readonly number[];
  columns: readonly { key: string; label: string; sortable: boolean }[];
  sortableColumns: readonly string[];
};

type ConfigByDomain = {
  [D in TableBrowserDomain]: TableBrowserConfigShape;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, MAX_PAGE_SIZE];

export const GLOBAL_CONFIG = {
  packages: {
    manageViewsSlug: "packages-manage-views",
    filterConfig: [],
    defaultViewSlug: DEFAULT_PACKAGES_TABLE_VIEW_SLUG,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    columns: PACKAGES_TABLE_COLUMNS,
    sortableColumns: SORTABLE_PACKAGES_COLUMNS,
  },
  images: {
    manageViewsSlug: "images-manage-views",
    filterConfig: [],
    defaultViewSlug: DEFAULT_IMAGES_TABLE_VIEW_SLUG,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    columns: IMAGES_TABLE_COLUMNS,
    sortableColumns: SORTABLE_IMAGES_TABLE_COLUMNS,
  },
} as const satisfies ConfigByDomain;

export type TableBrowserConfig<D extends TableBrowserDomain> =
  (typeof GLOBAL_CONFIG)[D];
