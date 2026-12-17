import { IMAGES_TABLE_COLUMNS } from "#lib/modules/distroseries/images/constants.js";
import { QueryParams as ImagesQueryParams } from "#lib/modules/distroseries/images/superhref.js";
import { DEFAULT_TABLE_VIEW_SLUG as DEFAULT_IMAGES_TABLE_VIEW_SLUG } from "#lib/modules/distroseries/images/table-views/constants.js";
import {
  PACKAGES_TABLE_COLUMNS,
  PAGE_SIZE_OPTIONS,
  QueryParams as PackagesQueryParams,
} from "#lib/modules/packages/superhref.js";
import { DEFAULT_TABLE_VIEW_SLUG as DEFAULT_PACKAGES_TABLE_VIEW_SLUG } from "#lib/modules/packages/table-views/constants.js";
import type { TableBrowserDomain } from "./context.js";
import type { Filter, TableSuperhref } from "./types.js";

type ColumnsByDomain = {
  packages: typeof PACKAGES_TABLE_COLUMNS;
  images: typeof IMAGES_TABLE_COLUMNS;
};

export type TableBrowserConfig<D extends TableBrowserDomain> = {
  manageViewsSlug: string;
  filterConfig: readonly Filter[];
  superhref: TableSuperhref<D>;
  defaultViewSlug: string;
  pageSizeOptions: readonly number[];
  columns: ColumnsByDomain[D];
};

type ConfigByDomain = {
  [D in TableBrowserDomain]: TableBrowserConfig<D>;
};

export const GLOBAL_CONFIG: ConfigByDomain = {
  packages: {
    manageViewsSlug: "packages-manage-views",
    filterConfig: [],
    superhref: PackagesQueryParams,
    defaultViewSlug: DEFAULT_PACKAGES_TABLE_VIEW_SLUG,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    columns: PACKAGES_TABLE_COLUMNS,
  },
  images: {
    manageViewsSlug: "images-manage-views",
    filterConfig: [],
    superhref: ImagesQueryParams,
    defaultViewSlug: DEFAULT_IMAGES_TABLE_VIEW_SLUG,
    pageSizeOptions: PAGE_SIZE_OPTIONS,
    columns: IMAGES_TABLE_COLUMNS,
  },
};

export function getTableBrowserConfig<D extends TableBrowserDomain>(
  domain: D,
): TableBrowserConfig<D> {
  return GLOBAL_CONFIG[domain];
}
