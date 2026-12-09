<script lang="ts" module>
  import type { PackageOwnedQueryKey } from "../superhref.js";

  const filterInputsNames = {
    search: "search",
    match: "match",
    maintainer: "maintainer",
    signer: "signer",
    "maintainer-search": "maintainer-search",
    "signer-search": "signer-search",
    series: "series",
    pocket: "pocket",
    "ubuntu-change": "ubuntu-change",
    "all-statuses": "all-statuses",
  } as const satisfies { [K in PackageOwnedQueryKey]?: K };

  type FilterInputName =
    (typeof filterInputsNames)[keyof typeof filterInputsNames];

  const filterNames = Object.values(filterInputsNames) as FilterInputName[];
</script>

<script lang="ts">
  import { Button } from "@canonical/svelte-ds-app-launchpad";
  import { Field } from "@canonical/svelte-ds-global-form";
  import { CloseIcon, SearchIcon } from "@canonical/svelte-icons";
  import { onMount } from "svelte";
  import { BookmarkIcon } from "#lib/components/icons/index.js";
  import { QueryParamsForm } from "#lib/launchpad-components/index.js";
  import type { SeriesGroups } from "#lib/modules/filtering/types.js";
  import { subId } from "#lib/utils/index.js";
  import { getPackagesContext } from "../context.js";
  import { CLEARED_FILTER_PARAMS, QueryParams } from "../superhref.js";
  import MoreFiltersMenu from "./MoreFiltersMenu.svelte";
  import PersonFilterCombobox from "./PersonFilterCombobox.svelte";
  import {
    MAX_PACKAGES_SEARCH_LENGTH,
    MORE_FILTERS_LABEL,
    PACKAGES_FILTER_REPRESENTATION,
    POCKET_OPTIONS,
    SEARCH_MODE_OPTIONS,
    getSeriesOptions,
  } from "./constants.js";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  const { seriesGroups }: { seriesGroups: SeriesGroups } = $props();

  const id = $props.id();
  const maintainerLabelId = subId(id, "maintainer-label");
  const signerLabelId = subId(id, "signer-label");
  const moreFiltersLabelId = subId(id, "more-filters-label");

  const context = getPackagesContext();
  const queryParams = $derived(context.queryParams);
  const hasActiveFilters = $derived(
    Boolean(
      queryParams.search ||
      queryParams.maintainer ||
      queryParams.signer ||
      queryParams.series ||
      queryParams.pocket ||
      queryParams["ubuntu-change"] ||
      queryParams["all-statuses"],
    ),
  );

  function submitFilters(
    event: Event & { currentTarget: HTMLInputElement | HTMLSelectElement },
  ) {
    event.currentTarget.form?.requestSubmit();
  }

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

<!-- TODO: Use the common Filters component once
https://warthogs.atlassian.net/browse/LP-5118 lands -->

<div class="filters-bar">
  <QueryParamsForm
    schema={QueryParams}
    url={page.url}
    replaceParams={[...filterNames, "page"]}
    data-sveltekit-reset={false}
    class="dense"
  >
    <div class="search">
      <Field
        inputType="select"
        name={filterInputsNames.match}
        label={PACKAGES_FILTER_REPRESENTATION.match.label}
        options={SEARCH_MODE_OPTIONS}
        value={queryParams.match}
        isOptional
        onchange={submitFilters}
      />
      <Field
        class="keyword-filter"
        inputType="text"
        name={filterInputsNames.search}
        label={PACKAGES_FILTER_REPRESENTATION.search.label}
        value={queryParams.search ?? ""}
        maxlength={MAX_PACKAGES_SEARCH_LENGTH}
        placeholder="Search"
        isOptional
      >
        {#snippet suffix()}
          <Button
            type="submit"
            importance="tertiary"
            aria-label="Search packages"
          >
            {#snippet iconLeft()}<SearchIcon />{/snippet}
          </Button>
        {/snippet}
      </Field>
    </div>
    <div class="filters">
      <div class="filter">
        <span id={maintainerLabelId}
          >{PACKAGES_FILTER_REPRESENTATION.maintainer.label}:</span
        >
        <PersonFilterCombobox
          name={filterInputsNames.maintainer}
          searchInputProps={{
            name: filterInputsNames["maintainer-search"],
            value: queryParams["maintainer-search"],
          }}
          value={queryParams.maintainer}
          groupName="maintainers"
          onchange={submitFilters}
          aria-labelledby={maintainerLabelId}
        />
      </div>
      <div class="filter">
        <span id={signerLabelId}
          >{PACKAGES_FILTER_REPRESENTATION.signer.label}:</span
        >
        <PersonFilterCombobox
          name={filterInputsNames.signer}
          searchInputProps={{
            name: filterInputsNames["signer-search"],
            value: queryParams["signer-search"],
          }}
          value={queryParams.signer}
          groupName="signers"
          onchange={submitFilters}
          aria-labelledby={signerLabelId}
        />
      </div>
      <Field
        class="filter-select"
        inputType="select"
        name={filterInputsNames.series}
        label={PACKAGES_FILTER_REPRESENTATION.series.label}
        options={getSeriesOptions(seriesGroups, queryParams.series)}
        value={queryParams.series ?? ""}
        isOptional
        onchange={submitFilters}
      />
      <Field
        class="filter-select"
        inputType="select"
        name={filterInputsNames.pocket}
        label={PACKAGES_FILTER_REPRESENTATION.pocket.label}
        options={POCKET_OPTIONS}
        value={queryParams.pocket ?? ""}
        isOptional
        onchange={submitFilters}
      />
      <div class="filter-controls">
        <div class="filter">
          <span id={moreFiltersLabelId} class="visually-hidden"
            >{MORE_FILTERS_LABEL}:</span
          >
          <MoreFiltersMenu
            switches={[
              {
                name: filterInputsNames["ubuntu-change"],
                text: PACKAGES_FILTER_REPRESENTATION.ubuntuChange.label,
                checked: queryParams["ubuntu-change"],
              },
              {
                name: filterInputsNames["all-statuses"],
                text: PACKAGES_FILTER_REPRESENTATION.allStatuses.label,
                checked: queryParams["all-statuses"],
              },
            ]}
            aria-labelledby={moreFiltersLabelId}
          />
        </div>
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

  .search {
    display: flex;
    align-items: start;
    gap: var(--dimension-050);
    border-block-end: var(--filters-separator);
    padding-block-start: var(--dimension-050);

    :global(.keyword-filter) {
      flex: 1;
      min-inline-size: 0;
    }
  }

  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    column-gap: var(--dimension-150);
    padding-block: var(--dimension-050);
    padding-inline-start: var(--dimension-100);

    :global(.filter-select) {
      grid-column: auto;
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: var(--dimension-050);

      --form-label-columns: 1;
      --form-payload-columns: 2;
    }

    .filter {
      display: flex;
      align-items: baseline;
      gap: var(--dimension-050);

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

    .search {
      align-self: start;
      border-block-end: none;
      flex: none;

      :global(.keyword-filter) {
        inline-size: 160px;
      }
    }

    .filters {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      row-gap: var(--dimension-050);
      padding-block: calc(var(--dimension-050) + var(--dimension-025));

      &::before {
        position: absolute;
        content: "";
        display: block;
        inline-size: var(--dimension-stroke-thickness-medium);
        inset-inline-start: 0;
        inset-block: var(--dimension-100);
        background-color: var(--color-border-muted);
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
