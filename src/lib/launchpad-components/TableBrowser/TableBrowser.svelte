<script lang="ts" generics="T extends { id: string | number }, D extends TableBrowserDomain">
    import type { OwnedKey } from "@canonical/superhref";
  import { Button, Table } from "@canonical/svelte-ds-app-launchpad";
  import { SettingsIcon } from "@canonical/svelte-icons";
    import { untrack } from "svelte";
  import { Pagination, TableViewBar } from "#lib/components/index.js";
  import { QueryParamsForm } from "../QueryParamsForm";
    import Filters from "./Filters.svelte";
    import ManageViewsSidePanel from "./ManageViewsSidePanel.svelte";
  import { getTableBrowserContext } from "./context";
    import type { TableBrowserDomain } from "./context";
    import { getTableBrowserConfig } from "./globalConfig.js";
  import type { TableBrowserProps, TableQuerySchema } from "./types";
  import { page } from "$app/state";


    const {
        domain,
        items,
        totalItems,
        totalPages,
        row,
    }: TableBrowserProps<T, D> = $props();

    const context = untrack(() => getTableBrowserContext(domain));
    const config = $derived(getTableBrowserConfig(domain));
    const queryParams = $derived(context.queryParams);

    
    const isDefaultView = $derived(queryParams[domain].view === config.defaultViewSlug);
</script>
<TableViewBar
    defaultViewSlug={config.defaultViewSlug}
    domain={domain}
    label="Packages table views"
    >{#snippet trailing()}
    <Button
        aria-label="Manage package table views"
        href={context.openManageViews()}
        importance="tertiary"
    >
        {#snippet iconLeft()}
        <SettingsIcon />
        {/snippet}
    </Button>
    {/snippet}
</TableViewBar>
{#if isDefaultView}
    <Filters {domain} superhref={config.superhref} config={config.filterConfig} />
{:else}
    <FilterSummary
    config={PACKAGES_FILTER_REPRESENTATION}
    {filters}
    groups={[["search"]]}
    tableViewName={currentTableView.name}
    editTableViewHref={currentTableView.editable
        ? queryParams.editView(currentTableView.id)
        : undefined}
    />
{/if}
<!-- TODO: Use the common Table integrated with filters once https://warthogs.atlassian.net/browse/LP-5118 lands -->
<Table class="packages-table">
    <thead>
    <tr>
        {#each config.columns as column (column.key)}
        <Table.TH
            scope="col"
            class={column.key}
            aria-sort={column.sortable
            ? queryParams[domain].sort.key === column.key
                ? queryParams[domain].sort.direction
                : "none"
            : undefined}
        >
            {column.label}
            {#snippet action()}
            {#if column.sortable}
                {const next = $derived(queryParams[domain].sort.cycle(column.key))}
                <Table.TH.SortButton
                href={queryParams.patch({ [domain]: { sort: next, page: 1 } })}
                aria-label={next.direction === "none"
                    ? `Remove sorting by ${column.label}`
                    : `Sort by ${column.label} ${next.direction}`}
                data-sveltekit-reset={false}
                />
            {/if}
            {/snippet}
        </Table.TH>
        {/each}
    </tr>
    </thead>
    <tbody>
    {#each items as item (item.id)}
        {@render row(item)}
    {/each}
    </tbody>
</Table>
<Pagination class="pagination">
    {#snippet leftGroup()}
    <QueryParamsForm
        schema={config.superhref}
        url={page.url}
        replaceParams={[`${domain}.page-size`, `${domain}.page`] as OwnedKey<TableQuerySchema<D>>[]}
        class="pagination-form"
        data-sveltekit-reset={false}
    >
        <Pagination.ItemsPerPageSelect
        name={`${domain}.page-size`}
        value={queryParams[domain]["page-size"]}
        onchange={(event) => event.currentTarget.form?.requestSubmit()}
        >
        {#each config.pageSizeOptions as size (size)}
            <option value={size}>{size}</option>
        {/each}
        {#if !config.pageSizeOptions.some((size) => size === queryParams[domain]["page-size"])}
            <option value={queryParams[domain]["page-size"]}>
            {queryParams[domain]["page-size"]}
            </option>
        {/if}
        </Pagination.ItemsPerPageSelect>
        <noscript>
        <Button type="submit" importance="tertiary">Apply</Button>
        </noscript>
    </QueryParamsForm>
    <Pagination.ItemsCount
        showing={items.length}
        total={totalItems}
    />
    {/snippet}
    {#snippet rightGroup()}
    <QueryParamsForm
        schema={config.superhref}
        url={page.url}
        replaceParams={[`${domain}.page`] as OwnedKey<TableQuerySchema<D>>[]}
        class="pagination-form"
        data-sveltekit-reset={false}
    >
        <Pagination.PageInput
        name={`${domain}.page`}
        value={queryParams[domain].page}
        totalPages={Math.max(1, totalPages)}
        />
        <noscript>
        <Button type="submit" importance="tertiary">Go</Button>
        </noscript>
    </QueryParamsForm>
    {/snippet}
    <Pagination.PageNavigation
    direction="first"
    href={queryParams.patch({ [domain]: { page: 1 } })}
    disabled={queryParams[domain].page === 1}
    data-sveltekit-reset={false}
    />
    <Pagination.PageNavigation
    direction="previous"
    href={queryParams.patch({ [domain]: { page: queryParams[domain].page - 1 } })}
    disabled={queryParams[domain].page === 1}
    data-sveltekit-reset={false}
    />
    <Pagination.PageNavigation
    direction="next"
    href={queryParams.patch({ [domain]: { page: queryParams[domain].page + 1 } })}
    disabled={queryParams[domain].page >= totalPages}
    data-sveltekit-reset={false}
    />
    <Pagination.PageNavigation
    direction="last"
    href={queryParams.patch({ [domain]: { page: Math.max(1, totalPages) } })}
    disabled={queryParams[domain].page >= totalPages}
    data-sveltekit-reset={false}
    />
</Pagination>
    
<ManageViewsSidePanel
    {domain}
    config={config.filterConfig}
/>