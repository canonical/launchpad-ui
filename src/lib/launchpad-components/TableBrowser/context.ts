import { createContext } from "svelte";
import type { BoundImagesQueryParams } from "#lib/modules/distroseries/images/superhref.js";
import type { BoundPackagesQueryParams } from "#lib/modules/packages/superhref.js";

type BoundQueryParamsByDomain = {
  packages: BoundPackagesQueryParams;
  images: BoundImagesQueryParams;
};

type QueryParamsByDomain = {
  packages: BoundPackagesQueryParams["packages"];
  images: BoundImagesQueryParams["images"];
};

export type TableBrowserDomain = keyof BoundQueryParamsByDomain;

export type TableBrowserContextFor<D extends TableBrowserDomain> = {
  readonly domain: D;
  readonly distro: string;
  readonly openManageViews: () => string;
  readonly queryParams: BoundQueryParamsByDomain[D] & {
    [K in D]: QueryParamsByDomain[K];
  };
};

export type TableBrowserContext = {
  [D in TableBrowserDomain]: TableBrowserContextFor<D>;
}[TableBrowserDomain];

const [getContext, setTableBrowserContext] =
  createContext<TableBrowserContext>();

export function getTableBrowserContext(): TableBrowserContext;
export function getTableBrowserContext<D extends TableBrowserDomain>(
  domain: D,
): TableBrowserContextFor<D>;
export function getTableBrowserContext(domain?: TableBrowserDomain) {
  const context = getContext();
  if (domain !== undefined && context.domain !== domain) {
    throw new Error(`Expected ${domain} table context, got ${context.domain}`);
  }
  return context;
}

export { setTableBrowserContext };
