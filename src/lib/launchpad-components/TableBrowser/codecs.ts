import { enumCodec, strCodec, withActions } from "@canonical/superhref";
import type { Codecs } from "@canonical/superhref";
import { paginationCodecs, sortCodec } from "#lib/codecs/index.js";
import { ADD_TABLE_VIEW_MODES } from "#lib/modules/table-views/constants.js";
import type { AddTableViewMode } from "#lib/modules/table-views/constants.js";
import { MAX_PAGE_SIZE } from "#lib/schemas/index.js";

export const Domain = {
  Packages: "packages",
  Images: "images",
} as const;

export type Domain = (typeof Domain)[keyof typeof Domain];

export const PANEL_QUERY_PARAM = "panel";

export const MANAGE_VIEWS_PANEL = {
  [Domain.Packages]: "packages-manage-views",
  [Domain.Images]: "images-manage-views",
} as const satisfies Record<Domain, string>;

export function tableBrowserQueryCodecs<
  D extends Domain,
  const TFilters extends Codecs,
  const TSortable extends readonly string[],
>(
  domain: D,
  filters: TFilters,
  sortableColumns: TSortable,
  defaultViewSlug: string,
  defaultPageSize = 25,
) {
  const panel = MANAGE_VIEWS_PANEL[domain];
  const table = {
    ...filters,
    view: strCodec({ default: defaultViewSlug }),
    sort: sortCodec(sortableColumns),
    ...paginationCodecs({
      defaultSize: defaultPageSize,
      maxSize: MAX_PAGE_SIZE,
    }),
  };

  type ViewPatch = (
    change: Record<D, { view: string | null; page: number }>,
  ) => string;
  type PanelPatch = (
    change: { panel: typeof panel } & Record<
      typeof panel,
      { edit: string | null; add: AddTableViewMode | null }
    >,
  ) => string;

  return {
    schema: {
      [PANEL_QUERY_PARAM]: enumCodec([panel]),
      ...section(panel, manageViewsCodec()),
      ...section(domain, table),
    },
    actions: {
      setView: (patch: ViewPatch, _: unknown, view: string | null) =>
        patch(
          section(domain, {
            view: view === defaultViewSlug ? null : view,
            page: 1,
          }),
        ),
      editView: (patch: PanelPatch, _: unknown, viewId: string) =>
        patch({ panel, ...section(panel, { edit: viewId, add: null }) }),
      addView: (patch: PanelPatch, _: unknown, mode: AddTableViewMode) =>
        patch({ panel, ...section(panel, { edit: null, add: mode }) }),
    },
  };
}

function section<Key extends string, Value>(key: Key, value: Value) {
  return { [key]: value } as Record<Key, Value>;
}

export function manageViewsCodec() {
  return withActions(
    {
      edit: strCodec(),
      add: enumCodec(ADD_TABLE_VIEW_MODES),
    },
    {
      closeForm: (patch) => patch({ edit: null, add: null }),
    },
  );
}
