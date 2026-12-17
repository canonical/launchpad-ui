import type { ComponentProps, Snippet } from "svelte";
import type { PaginationCodecs } from "#lib/codecs/paginationCodecs.js";
import type { SwitchOption } from "#lib/components/common/index.js";
import type { ImagesFilters } from "#lib/modules/distroseries/images/filters/schema.js";
import type { PackagesFilters } from "#lib/modules/packages/filters/schema.js";
import type { QueryParamsFormSchema } from "../QueryParamsForm/index.js";
import type { TableBrowserDomain } from "./context";
import type ChoicesFilter from "./filters/ChoicesFilter.svelte";
import type PersonSearchFilter from "./filters/PersonSearchFilter.svelte";
import type TextSearchFilter from "./filters/TextSearchFilter.svelte";

export type TableQuerySchema<D extends TableBrowserDomain> = Record<
  D,
  PaginationCodecs
>;
export type TableSuperhref<D extends TableBrowserDomain> =
  QueryParamsFormSchema<TableQuerySchema<D>>;

export type TableBrowserProps<
  T extends { id: string | number },
  D extends TableBrowserDomain,
> = {
  domain: D;
  superhref: TableSuperhref<D>;
  items: readonly T[];
  totalItems: number;
  totalPages: number;
  row: Snippet<[item: T]>;
};

export type Filter = {
  id: string;
  key: string;
  inMoreFiltersMenu?: boolean;
} & (
  | {
      type: "text-search";
      props: Omit<
        Extract<
          ComponentProps<typeof TextSearchFilter>,
          { orientation: "horizontal" }
        >,
        "orientation"
      >;
    }
  | {
      type: "person-search";
      props: Omit<ComponentProps<typeof PersonSearchFilter>, "orientation">;
    }
  | {
      type: "choices";
      props: Omit<ComponentProps<typeof ChoicesFilter>, "orientation">;
    }
  | { type: "switch"; props: ComponentProps<typeof SwitchOption> }
);

export type FiltersByDomain = {
  packages: PackagesFilters;
  images: ImagesFilters;
};

export type TableView<T> = {
  id: string;
  name: string;
  slug: string;
  editable: boolean;
  filters: T;
};

export type TableViewSettings<T> = Pick<TableView<T>, "name" | "filters">;
