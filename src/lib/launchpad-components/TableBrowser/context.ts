import type {
  BoundSuperhref,
  Codec,
  Parsed,
  SectionPatch,
  SectionSchema,
  SuperhrefParsed,
  SuperhrefPatch,
} from "@canonical/superhref";
import { createContext } from "svelte";
import type { PaginationCodecs } from "#lib/codecs/paginationCodecs.js";
import type { Sort } from "#lib/codecs/sortCodec.js";
import type { AddTableViewMode } from "#lib/modules/table-views/constants.js";
import type { Domain } from "./codecs.js";
import type { TableBrowserConfig } from "./globalConfig.js";

type ManageViewsSection = SectionSchema<
  {
    edit: Codec<string | null>;
    add: Codec<"new" | "bookmark" | null>;
  },
  {
    closeForm: (
      patch: SectionPatch<
        Parsed<{
          edit: Codec<string | null>;
          add: Codec<"new" | "bookmark" | null>;
        }>
      >,
    ) => string;
  }
>;

type TableBrowserQuerySchema<D extends Domain> = {
  panel: Codec<TableBrowserConfig<D>["manageViewsSlug"] | null>;
} & Record<
  D,
  PaginationCodecs & {
    view: Codec<string>;
    sort: Codec<Sort<TableBrowserConfig<D>["sortableColumns"][number]>>;
  }
> &
  Record<TableBrowserConfig<D>["manageViewsSlug"], ManageViewsSection>;

type TableBrowserActions<D extends Domain> = {
  setView: (
    patch: SuperhrefPatch<TableBrowserQuerySchema<D>>,
    state: SuperhrefParsed<TableBrowserQuerySchema<D>>,
    view: string,
  ) => string;
  editView: (
    patch: SuperhrefPatch<TableBrowserQuerySchema<D>>,
    state: SuperhrefParsed<TableBrowserQuerySchema<D>>,
    viewId: string,
  ) => string;
  addView: (
    patch: SuperhrefPatch<TableBrowserQuerySchema<D>>,
    state: SuperhrefParsed<TableBrowserQuerySchema<D>>,
    addMode: AddTableViewMode,
  ) => string;
};

export type TableBrowserContextFor<D extends Domain> = {
  readonly domain: D;
  readonly distro: string;
  readonly queryParams: BoundSuperhref<
    TableBrowserQuerySchema<D>,
    TableBrowserActions<D>
  >;
};

export const [getTableBrowserContext, setTableBrowserContext] =
  createContext<TableBrowserContextFor<Domain>>();

// const x: TableBrowserContextFor<"packages">;

// console.log(x.queryParams.addView());
