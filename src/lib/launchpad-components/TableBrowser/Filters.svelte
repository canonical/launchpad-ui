<script lang="ts" generics="D extends TableBrowserDomain">
  import type { OwnedKey } from "@canonical/superhref";
  import { Button } from "@canonical/svelte-ds-app-launchpad";
  import { CloseIcon } from "@canonical/svelte-icons";
  import { onMount, untrack } from "svelte";
  import { BookmarkIcon } from "#lib/components/icons/index.js";
  import { QueryParamsForm } from "#lib/launchpad-components/index.js";
  import { MORE_FILTERS_LABEL } from "#lib/modules/packages/filters/constants.js";
  import { subId } from "#lib/utils/index.js";
  import MoreFiltersMenu from "./MoreFiltersMenu.svelte";
  import { getTableBrowserContext } from "./context.js";
  import type { TableBrowserDomain } from "./context.js";
  import ChoicesFilter from "./filters/ChoicesFilter.svelte";
  import PersonSearchFilter from "./filters/PersonSearchFilter.svelte";
  import SwitchFilter from "./filters/SwitchFilter.svelte";
  import TextSearchFilter from "./filters/TextSearchFilter.svelte";
  import { GLOBAL_CONFIG } from "./globalConfig.js";
  import type { Filter, TableQuerySchema, TableSuperhref } from "./types.js";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  const { domain, superhref }: {
    domain: D;
    superhref: TableSuperhref<D>;
  } = $props();

  const config = GLOBAL_CONFIG[domain].filterConfig;
  const filterNames = $derived.by(() => {
    const section = superhref.parse(new URL(page.url.href))[domain];
    return config.map(({ key }) => {
      if (!Object.hasOwn(section, key)) {
        throw new Error(`Unknown filter: ${domain}.${key}`);
      }
      return `${domain}.${key}` as OwnedKey<TableQuerySchema<D>>;
    });
  });
  const inlineFilters = $derived(config.filter((filter) => !filter.inMoreFiltersMenu));
  const menuFilters = $derived(config.filter((filter) => filter.inMoreFiltersMenu));

  const id = $props.id();
  const moreFiltersLabelId = subId(id, "more-filters-label");

  const context = untrack(() => getTableBrowserContext(domain));
  const queryParams = $derived(context.queryParams[domain]);
  const hasActiveFilters = $derived(
    config.some((filter) => queryParams[filter.key]),
    );

  const activeCount = $derived(
    menuFilters.filter((filter) => queryParams[filter.key]).length,
  );

  // With JS the person searches run in the comboboxes and shouldn't stay in the URL
  onMount(() => {
    if (!queryParams["maintainer-search"] && !queryParams["signer-search"]) {
      return;
    }
    goto(
      queryParams.patch({ "maintainer-search": null, "signer-search": null }),
      { replace: true, reset: false },
    );
  });
</script>

{#snippet renderFilter(filter: Filter)}
  {#if filter.type === "text-search"}
    <TextSearchFilter {...filter.props} orientation="horizontal" />
  {:else if filter.type === "person-search"}
    <PersonSearchFilter {...filter.props} orientation="horizontal" />
  {:else if filter.type === "choices"}
    <ChoicesFilter {...filter.props} />
  {:else if filter.type === "switch"}
    <SwitchFilter {...filter.props} orientation="horizontal" />
  {/if}
{/snippet}

<div class="filters-bar">
  <QueryParamsForm
    schema={superhref}
    url={page.url}
    replaceParams={[...filterNames, `${domain}.page`]}
    data-sveltekit-reset={false}
    class="dense"
  >
    <div class="filters">
      {#each inlineFilters as filter (filter.id)}
        <div class="filter">
          {@render renderFilter(filter)}
        </div>
      {/each}
      <div class="filter-controls">
        {#if menuFilters.length}
          <div class="filter">
            <span id={moreFiltersLabelId} class="visually-hidden"
              >{MORE_FILTERS_LABEL}:</span
            >
            <MoreFiltersMenu {activeCount} aria-labelledby={moreFiltersLabelId}>
              {#each menuFilters as filter (filter.id)}
                {@render renderFilter(filter)}
              {/each}
            </MoreFiltersMenu>
          </div>
        {/if}
        <noscript>
          <Button
            type="submit"
            importance="secondary"
            class="filter-control-button"
          >
            Apply filters
          </Button>
        </noscript>
        {#if hasActiveFilters}
          <Button
            href={queryParams.patch({ ...CLEARED_FILTER_PARAMS, page: null })}
            aria-label="Clear all filters"
            importance="secondary"
            class="filter-control-button"
          >
            {#snippet iconLeft()}
              <CloseIcon />
            {/snippet}
            Clear all
          </Button>
        {/if}
      </div>
    </div>
  </QueryParamsForm>
  {#if hasActiveFilters}
    <div class="actions">
      <Button
        importance="tertiary"
        aria-label="Save current filters"
        href={queryParams.addView("bookmark")}
      >
        {#snippet iconLeft()}
          <BookmarkIcon />
        {/snippet}
      </Button>
    </div>
  {/if}
</div>

<style>
  .filters-bar {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    column-gap: var(--dimension-050);

    --filters-separator: var(--dimension-stroke-thickness-medium) solid
      var(--color-border-muted);

    border-block-end: var(--filters-separator);

    :global {
      .options-panel {
        margin-block-start: var(--dimension-050);
      }

      > form {
        display: contents;
      }
    }
  }

  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    column-gap: var(--dimension-150);
    padding-block: var(--dimension-050);
    padding-inline-start: var(--dimension-100);

    .filter {
      display: flex;
      align-items: baseline;
      gap: var(--dimension-050);

      :global(.search-box) {
        flex-grow: 1;
      }

      > span {
        color: var(--color-text-muted);
        white-space: nowrap;
        flex: 1;
      }
    }

    .filter-controls {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      column-gap: var(--dimension-150);
    }

    :global(.filter-control-button) {
      font: var(--ds-typography-text-secondary);
    }
  }

  .actions {
    flex-shrink: 0;
    display: flex;
    justify-content: end;
    align-items: start;
    border-block-start: var(--filters-separator);

    :global(> .ds.button) {
      min-block-size: calc(1lh + var(--dimension-200));
    }
  }

  @media (min-width: 621px) {
    .filters-bar {
      flex-direction: row;
    }

    .filters {
      display: flex;
      flex-wrap: wrap;
      row-gap: var(--dimension-050);
      padding-block: calc(var(--dimension-050) + var(--dimension-025));

      .filter :global(.search-box) {
        flex: none;
        inline-size: 160px;
      }

      .filter-controls {
        display: contents;
      }
    }

    .actions {
      border-block-start: none;
      margin-inline-start: auto;

      &::before {
        content: "";
        align-self: stretch;
        border-inline-start: var(--filters-separator);
        margin-block: var(--dimension-100);
        margin-inline-end: var(--dimension-150);
      }
    }
  }
</style>
