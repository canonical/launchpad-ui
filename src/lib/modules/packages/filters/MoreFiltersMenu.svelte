<script lang="ts">
  import { Popover } from "@canonical/svelte-ds-app-launchpad";
  import type { PopoverProps } from "@canonical/svelte-ds-app-launchpad";
  import { Field } from "@canonical/svelte-ds-global-form";
  import { FilterIcon } from "@canonical/svelte-icons";
  import { ContextualMenuContent } from "#lib/components/index.js";
  import { PopoverTrigger } from "#lib/launchpad-components/index.js";

  const {
    switches,
    position,
    "aria-labelledby": ariaLabelledBy,
  }: {
    switches: {
      name: string;
      text: string;
      checked: boolean;
    }[];
    position?: PopoverProps["position"];
    "aria-labelledby": string;
  } = $props();

  const activeCount = $derived(
    switches.filter((filter) => filter.checked).length,
  );
  const activeCountId = $props.id();
</script>

<!-- TODO: Rebuild this with the more generic filter component once
https://warthogs.atlassian.net/browse/LP-5118 lands -->

<Popover {position}>
  {#snippet trigger(triggerProps)}
    <PopoverTrigger
      aria-labelledby={activeCount
        ? `${ariaLabelledBy} ${activeCountId}`
        : ariaLabelledBy}
      {...triggerProps}
    >
      {#snippet icon()}
        <div class="indicator" class:show={activeCount > 0}>
          <FilterIcon />
        </div>
        {#if activeCount}
          <span id={activeCountId} class="visually-hidden"
            >{activeCount} active</span
          >
        {/if}
      {/snippet}
    </PopoverTrigger>
  {/snippet}
  <ContextualMenuContent>
    <ContextualMenuContent.Group groupTitle="More Filters">
      <div class="switches">
        {#each switches as filter (filter.name)}
          <Field
            inputType="switch"
            name={filter.name}
            controlLabel={filter.text}
            value={filter.checked}
            isOptional
            onchange={(event) => event.currentTarget.form?.requestSubmit()}
          />
        {/each}
      </div>
    </ContextualMenuContent.Group>
  </ContextualMenuContent>
</Popover>

<style>
  .switches {
    display: grid;
    gap: var(--dimension-100);
    padding-inline: var(--lp-dimension-spacing-inline-m);
  }

  .indicator {
    position: relative;

    &.show::after {
      content: "";
      display: block;
      position: absolute;
      inset-block-start: calc(var(--dimension-025) * -1);
      inset-inline-end: calc(var(--dimension-025) * -1);
      inline-size: var(--dimension-100);
      block-size: var(--dimension-100);
      background-color: var(--color-icon-information);
      border-radius: 50%;
    }
  }
</style>
