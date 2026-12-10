<script lang="ts">
  import { Button } from "@canonical/svelte-ds-app-launchpad";
  import { Field, Form } from "@canonical/svelte-ds-global-form";
  import * as v from "valibot";
  import type { SeriesGroups } from "#lib/modules/filtering/types.js";
  import { filtersDiffer } from "#lib/modules/filtering/utils.js";
  import { MAX_TABLE_VIEW_NAME_LENGTH } from "#lib/modules/table-views/constants.js";
  import { bindRemoteFormAdapter, subId } from "#lib/utils/index.js";
  import PersonFilterField from "../filters/PersonFilterField.svelte";
  import {
    MAX_PACKAGES_SEARCH_LENGTH,
    MORE_FILTERS_LABEL,
    PACKAGES_FILTER_REPRESENTATION,
    POCKET_OPTIONS,
    SEARCH_MODE_OPTIONS,
    getSeriesOptions,
  } from "../filters/constants.js";
  import {
    TableViewEditFormSchema,
    TableViewSettingsSchema,
  } from "./schema.js";
  import type { TableViewSettings } from "./schema.js";
  import type { createTableView, editTableView } from "./table-views.remote.js";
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
    seriesGroups,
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
    seriesGroups: SeriesGroups;
  } = $props();

  const id = $props.id();
  const moreFiltersLabelId = subId(id, "more-filters-label");

  const fields = $derived(form.fields);
  // Every Field below reads, writes and shows errors through the remote form, by its posted name
  const owner = $derived(bindRemoteFormAdapter(form));

  // Seeded once; values kept from a no-JS submission (e.g. a person search) take precedence
  // svelte-ignore state_referenced_locally
  if (Object.keys(fields.value()).length === 0)
    fields.set({
      name: settings.name,
      // Copied, as the remote form keeps the object and the Fields write into it (a select bound to `undefined` writes back its first option)
      filters: { ...settings.filters },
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

  const switchFilters = ["ubuntuChange", "allStatuses"] as const;
</script>

<Form
  class="packages-table-view-edit-form"
  {...form.preflight(TableViewEditFormSchema).enhance(({ fields }) => {
    onstage(v.parse(TableViewSettingsSchema, fields.value()));
  })}
  {owner}
>
  <!-- Without JS, Enter in a text field submits with the first submit button, so it must confirm rather than search -->
  <button
    type="submit"
    class="visually-hidden"
    tabindex="-1"
    aria-hidden="true"
    disabled={submitDisabled}
  ></button>
  <Field
    inputType="hidden"
    name={fields.distro.as("hidden", distro).name}
    value={distro}
  />
  <h4>{heading}</h4>

  <!-- 
    A fieldset would be more appropriate here, but there is a bug in Chrome, where it doesn't properly propagate subgrid column definitions: https://issues.chromium.org/issues/40278914
    
    TODO: Use fieldset instead of divs once the above issue is fixed.
  -->
  <div class="filter-group" aria-label="Search">
    <Field
      inputType="select"
      name={fields.filters.match.as("select").name}
      label={PACKAGES_FILTER_REPRESENTATION.match.label}
      options={SEARCH_MODE_OPTIONS}
      isOptional
    />
    <Field
      inputType="text"
      name={fields.filters.search.as("text").name}
      label={PACKAGES_FILTER_REPRESENTATION.search.label}
      maxlength={MAX_PACKAGES_SEARCH_LENGTH}
      isOptional
    />
  </div>

  <div class="filter-group" aria-label="Filters">
    <Field
      inputType="custom"
      component={PersonFilterField}
      name={fields.filters.maintainer.as("select").name}
      label={PACKAGES_FILTER_REPRESENTATION.maintainer.label}
      searchInputProps={fields.maintainerSearch.as("text")}
      searchButtonProps={intent.as("submit", "search-maintainer")}
      groupName="maintainers"
      position="block-end span-inline-start"
      isOptional
    />
    <Field
      inputType="custom"
      component={PersonFilterField}
      name={fields.filters.signer.as("select").name}
      label={PACKAGES_FILTER_REPRESENTATION.signer.label}
      searchInputProps={fields.signerSearch.as("text")}
      searchButtonProps={intent.as("submit", "search-signer")}
      groupName="signers"
      position="block-end span-inline-start"
      isOptional
    />
    <Field
      inputType="select"
      name={fields.filters.series.as("select").name}
      label={PACKAGES_FILTER_REPRESENTATION.series.label}
      options={getSeriesOptions(seriesGroups, fields.filters.series.value())}
      isOptional
    />
    <Field
      inputType="select"
      name={fields.filters.pocket.as("select").name}
      label={PACKAGES_FILTER_REPRESENTATION.pocket.label}
      options={POCKET_OPTIONS}
      isOptional
    />

    <span id={moreFiltersLabelId} class="more-filters-label"
      >{MORE_FILTERS_LABEL}</span
    >
    <div class="more-filters" role="group" aria-labelledby={moreFiltersLabelId}>
      {#each switchFilters as key (key)}
        <Field
          inputType="switch"
          name={fields.filters[key].as("checkbox").name}
          controlLabel={PACKAGES_FILTER_REPRESENTATION[key].label}
          isOptional
        />
      {/each}
    </div>
  </div>

  <div class="filter-group">
    <Field
      inputType="text"
      name={fields.name.as("text").name}
      label="View name"
      maxlength={MAX_TABLE_VIEW_NAME_LENGTH}
      // Without JS, the person searches submit this form too, and mustn't be blocked by an unfinished name
      isOptional={!browser}
    />
  </div>

  <div class="actions">
    <Button href={cancelHref} importance="tertiary">Cancel</Button>
    <Button type="submit" importance="secondary" disabled={submitDisabled}>
      Confirm
    </Button>
  </div>
</Form>

<style>
  :global(.packages-table-view-edit-form) {
    --form-label-columns: 1;
    --form-payload-columns: 2;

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
