import type { TableView } from "./constants.js";

/**
 * Resolves the active package view, falling back to the default when the slug is unknown.
 * Applies URL filters to the default view and saved filters to all other views.
 */
export function resolveTableView(
  viewSlug: string,
  views: TableView[],
  urlFilters: PackagesFilters,
  defaultViewSlug: string,
) {
  const defaultView = views.find(({ id }) => id === defaultViewSlug)!;
  const view = views.find(({ slug }) => slug === viewSlug) ?? defaultView;
  const isDefaultView = view.id === defaultViewSlug;

  return {
    view,
    filters: isDefaultView ? urlFilters : view.filters,
  };
}
