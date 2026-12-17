<script lang="ts">
  import { Button, Link, Table } from "@canonical/svelte-ds-app-launchpad";
  import { SettingsIcon } from "@canonical/svelte-icons";
  import { Pagination, TableViewBar } from "#lib/components/index.js";
  import TableBrowser from "#lib/launchpad-components/TableBrowser/TableBrowser.svelte";
  import { GLOBAL_CONFIG } from "#lib/launchpad-components/TableBrowser/globalConfig.js";
  import {
    setTableBrowserContext,
  } from "#lib/launchpad-components/TableBrowser/context.js";
  import {
    PageLayout,
    QueryParamsForm,
    distroSegment,
  } from "#lib/launchpad-components/index.js";
  import { getSeriesGroups } from "#lib/modules/distroseries/series.remote.js";
  import { FilterSummary } from "#lib/modules/filtering/FilterSummary/index.js";
  import BinaryPackagesList from "#lib/modules/packages/BinaryPackagesList.svelte";
  import type { SourcePackageListEntry } from "#lib/modules/packages/api.schema.js";
  import BinaryPackageSidePanel from "#lib/modules/packages/binary-package/BinaryPackageSidePanel.svelte";
  import { setPackagesContext } from "#lib/modules/packages/context.js";
  import Filters from "#lib/modules/packages/filters/Filters.svelte";
  import { PACKAGES_FILTER_REPRESENTATION } from "#lib/modules/packages/filters/constants.js";
  import { getSourcePackages } from "#lib/modules/packages/packages.remote.js";
  import {
    QueryParams,
    toPackagesFilters,
  } from "#lib/modules/packages/superhref.js";
  import ManageViewsSidePanel from "#lib/modules/packages/table-views/ManageViewsSidePanel.svelte";
  import { resolveTableView } from "#lib/modules/packages/table-views/resolveTableView.js";
  import { getTableViews } from "#lib/modules/packages/table-views/table-views.remote.js";
  import type { PageProps } from "./$types.js";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";

  const { params }: PageProps = $props();

  const distro = $derived(params.pillar);
  const queryParams = $derived(QueryParams.bind(new URL(page.url.href)));



  const seriesGroupsPromise = $derived(
    getSeriesGroups({ distro: params.pillar }),
  );
  const urlFilters = $derived(toPackagesFilters(queryParams));
  const storedTableViews = $derived(await getTableViews(distro));
  // Views saved by a navigation take precedence, so they're applied together with its URL
  const tableViews = $derived(page.state.tableViews ?? storedTableViews);
  const {
    view: currentTableView,
    filters,
    isDefaultView,
  } = $derived(resolveTableView(queryParams.view, tableViews, urlFilters));

  const sourcePackages = $derived(
    await getSourcePackages({
      distro,
      ...filters,
      sortKey: queryParams.sort.key,
      sortOrder: queryParams.sort.direction,
      page: queryParams.page,
      size: queryParams["page-size"],
    }),
  );

    setTableBrowserContext({
      domain: "packages",
      get distro() {
        return distro;
      },
      manageViewsPanel: GLOBAL_CONFIG.packages.manageViewsSlug,
      openManageViews: () =>
        queryParams.set("panel", GLOBAL_CONFIG.packages.manageViewsSlug),
      get queryParams() {
        return queryParams;
      },
    });
</script>

<svelte:head>
  <title>{distro} packages — Launchpad</title>
</svelte:head>

<!-- TODO(@Enzo): Mobile layout -->
<PageLayout
  breadcrumbsSegments={[distroSegment(distro), { label: "Packages" }]}
>
  <div class="packages">
    <h1>Packages</h1>
    {#snippet packageRow(item: SourcePackageListEntry)}
      <tr>
        <th scope="row">
          <Link
            href={resolve("/[pillar]/+source/[name]", {
              pillar: distro,
              name: item.source_package_name,
            })}
            soft
          >
            {item.source_package_name}
          </Link>
          - {item.source_package_version}
        </th>
        <td>{item.series}</td>
        <td>{item.pocket}</td>
        <td>
          <BinaryPackagesList
            binaries={item.binaries}
            total={item.binaries_total}
            href={(id) => queryParams.set("binary-package", String(id))}
          />
        </td>
        <td>{item.status}</td>
      </tr>
    {/snippet}
    <TableBrowser
      domain="packages"
      superhref={QueryParams}
      items={sourcePackages.sources}
      totalItems={sourcePackages.total}
      totalPages={sourcePackages.total_pages}
      row={packageRow}
    />
  </div>
</PageLayout>

<BinaryPackageSidePanel {distro} binaryId={queryParams["binary-package"]} />


<style>
  .packages {
    h1 {
      margin-block-end: var(--lp-dimension-spacing-block-m);
    }

    :global(.packages-table) {
      width: 100%;
      table-layout: fixed;

      :global {
        td,
        th {
          vertical-align: top;
          text-overflow: ellipsis;
          overflow: hidden;
        }

        thead th {
          &.source-package {
            width: 22%;
          }
          &.series {
            width: 16%;
          }
          &.pocket {
            width: 10%;
          }
          &.binary-packages {
            width: 42%;
          }
          &.status {
            width: 10%;
          }
        }
      }

      tbody {
        th {
          font-weight: var(--lp-typography-weight-regular);
        }
      }

      :global {
        .package-link {
          /* TODO(DAL): We should probably have an `underline` prop on the Link component similar to `soft`. */
          text-decoration: underline;

          &:not(:last-child) {
            margin-inline-end: var(--lp-dimension-spacing-inline-xs);
          }
        }
      }
    }

    :global(.pagination) {
      position: sticky;
      bottom: 0;
    }

    :global(.pagination-form) {
      display: contents;
    }
  }
</style>
