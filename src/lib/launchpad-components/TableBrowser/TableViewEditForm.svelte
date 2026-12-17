<script lang="ts">
  import { Button, TextInput } from "@canonical/svelte-ds-app-launchpad";
  import type { TextInputProps } from "@canonical/svelte-ds-app-launchpad";
  import * as v from "valibot";
  import ChoicesFilter from "#lib/launchpad-components/TableBrowser/filters/ChoicesFilter.svelte";
  import PersonSearchFilter from "#lib/launchpad-components/TableBrowser/filters/PersonSearchFilter.svelte";
  import SwitchFilter from "#lib/launchpad-components/TableBrowser/filters/SwitchFilter.svelte";
  import TextSearchFilter from "#lib/launchpad-components/TableBrowser/filters/TextSearchFilter.svelte";
  import { filtersDiffer } from "#lib/modules/filtering/utils.js";
  import {
    MAX_PACKAGES_SEARCH_LENGTH,
    MORE_FILTERS_LABEL,
    PACKAGES_FILTER_REPRESENTATION,
  } from "#lib/modules/packages/filters/constants.js";
  import {
    TableViewEditFormSchema,
    TableViewSettingsSchema,
  } from "#lib/modules/packages/table-views/schema.js";
  import type { TableViewSettings } from "#lib/modules/packages/table-views/schema.js";
  import type {
    createTableView,
    editTableView,
  } from "#lib/modules/packages/table-views/table-views.remote.js";
  import { MAX_TABLE_VIEW_NAME_LENGTH } from "#lib/modules/table-views/constants.js";
  import { subId } from "#lib/utils/index.js";
  import type { Filter } from "./types.js";
  import { browser } from "$app/env";
  import type { RemoteFormField } from "$app/server";

  const {
    form,
    distro,
    settings,
    heading,
    cancelHref,
    onstage,
    requireChange = true,
    config,
  }: {
    form: ReturnType<typeof editTableView.for> | typeof createTableView;
    /** The distro whose table views are edited. */
    distro: string;
    /** The settings to start editing from. */
    settings: TableViewSettings;
    heading: string;
    cancelHref: string;
    /** Called with JS instead of submitting, so the edit is saved with the rest of the panel. */
    onstage: (settings: TableViewSettings) => void;
    /** Whether confirming is disabled until `settings` are changed. */
    requireChange?: boolean;
    config: readonly Filter[];
  } = $props();

  const id = $props.id();
  const inlineFilters = $derived(config.filter((filter) => !filter.inMoreFiltersMenu));
  const menuFilters = $derived(config.filter((filter) => filter.inMoreFiltersMenu));
  const nameId = subId(id, "name");
  const moreFiltersLabelId = subId(id, "more-filters-label");

  const fields = $derived(form.fields);

  // Seeded once; values kept from a no-JS submission (e.g. a person search) take precedence
  // svelte-ignore state_referenced_locally
  if (Object.keys(fields.value()).length === 0)
    fields.set({
      name: settings.name,
      filters: settings.filters,
    });

  const isUnchanged = $derived.by(() => {
    const result = v.safeParse(TableViewSettingsSchema, fields.value());
    return (
      result.success &&
      result.output.name === settings.name &&
      !filtersDiffer(result.output.filters, settings.filters)
    );
  });
  const submitDisabled = $derived(browser && requireChange && isUnchanged);

  // Add form keeps its values, so clear it when closed
  $effect(() => () => {
    form.fields.set({});
  });

  // Kit types a variant's discriminator as a union of fields, whose `.as()` TypeScript can't call; widen it to one field
  const intent: RemoteFormField<
    NonNullable<v.InferInput<typeof TableViewEditFormSchema>["intent"]>
  > = $derived(fields.intent);

</script>

{#snippet renderFilter(filter: Filter)}
  {#if filter.type === "text-search"}
    <TextSearchFilter
      orientation="vertical"
      matchLabel={filter.props.matchLabel}
      matchField={fields.filters.match.as("select")}
      searchLabel={PACKAGES_FILTER_REPRESENTATION.search.label}
      maxlength={MAX_PACKAGES_SEARCH_LENGTH}
      searchField={fields.filters.search.as("text") as TextInputProps}
    />
  {:else if filter.type === "person-search"}
    <PersonSearchFilter
      orientation="vertical"
      label={filter.props.label}
      groupName={filter.props.groupName}
      {...fields.filters[filter.key].as("select")}
      searchInputProps={fields[`${filter.key}Search`].as("text")}
      searchButtonProps={intent.as("submit", `search-${filter.key}`)}
    />
  {:else if filter.type === "choices"}
    <ChoicesFilter
      orientation="vertical"
      label={filter.props.label}
      choices={filter.props.choices}
      aria-labelledby={subId(id, filter.id)}
      {...fields.filters[filter.key].as("select")}
    />
  {:else if filter.type === "switch"}
    <SwitchFilter
      orientation="vertical"
      text={filter.props.text}
      {...fields.filters[filter.key].as("checkbox")}
    />
  {/if}
{/snippet}

<form
  {...form.preflight(TableViewEditFormSchema).enhance(({ fields }) => {
    onstage(v.parse(TableViewSettingsSchema, fields.value()));
  })}
>
  <!-- Without JS, Enter in a text field submits with the first submit button, so it must confirm rather than search -->
  <button
    type="submit"
    class="visually-hidden"
    tabindex="-1"
    aria-hidden="true"
    disabled={submitDisabled}
  ></button>
  <input {...fields.distro.as("hidden", distro)} />
  <h4>{heading}</h4>

  <!-- 
    A fieldset would be more appropriate here, but there is a bug in Chrome, where it doesn't properly propagate subgrid column definitions: https://issues.chromium.org/issues/40278914
    
    TODO: Use fieldset instead of divs once the above issue is fixed.
  -->
  <div class="filter-group" aria-label="Filters">
    {#each inlineFilters as filter (filter.id)}
      {@render renderFilter(filter)}
    {/each}
    {#if menuFilters.length}
      <span id={moreFiltersLabelId} class="more-filters-label"
        >{MORE_FILTERS_LABEL}</span
      >
      <div class="more-filters" role="group" aria-labelledby={moreFiltersLabelId}>
        {#each menuFilters as filter (filter.id)}
          {@render renderFilter(filter)}
        {/each}
      </div>
    {/if}
  </div>

  <div class="filter-group">
    <label for={nameId}>* View name</label>
    <TextInput
      id={nameId}
      aria-required="true"
      // Without JS, the person searches submit this form too, and mustn't be blocked by an unfinished name
      required={browser}
      maxlength={MAX_TABLE_VIEW_NAME_LENGTH}
      {...fields.name.as("text") as TextInputProps}
    />
  </div>

  <div class="actions">
    <Button href={cancelHref} importance="tertiary">Cancel</Button>
    <Button type="submit" importance="secondary" disabled={submitDisabled}>
      Confirm
    </Button>
  </div>
</form>

<style>
  form {
    display: grid;
    grid-template-columns: 1fr 1fr;
    row-gap: var(--dimension-200);
    column-gap: var(--dimension-200);
    padding: var(--dimension-200);
    margin-block: var(--dimension-100);

    border: var(--dimension-stroke-thickness-medium) solid
      var(--color-border-muted);

    h4 {
      font: inherit;
      font-weight: var(--typography-text-primary-bold-font-weight);
      grid-column: 1 / -1;
    }

    .filter-group {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: subgrid;
      row-gap: var(--dimension-150);
      align-items: center;

      + .filter-group {
        padding-top: var(--dimension-200);
        border-top: var(--dimension-stroke-thickness-medium) solid
          var(--color-border-muted);
      }
    }

    .more-filters-label {
      align-self: start;
    }

    .more-filters {
      display: flex;
      flex-direction: column;
      gap: var(--dimension-100);
    }

    .actions {
      grid-column: 1 / -1;
      display: flex;
      justify-content: flex-end;
      gap: var(--dimension-200);
    }

    :global {
      .options-panel {
        margin-block-start: var(--dimension-050);
      }
    }
  }
</style>
