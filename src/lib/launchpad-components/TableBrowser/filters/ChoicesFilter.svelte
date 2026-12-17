<script lang="ts">
  import { Popover } from "@canonical/svelte-ds-app-launchpad";
  import { ContextualMenuContent } from "#lib/components/index.js";
  import { PopoverTrigger } from "#lib/launchpad-components/index.js";
  import type { ChoiceFilterProps } from "#lib/modules/filtering/types.js";

  type Item = { name: string; displayName: string };
  type Group = { label: string; items: readonly Item[] };
  type Choices = readonly Item[] | { groups: readonly Group[] };

  const {
    name,
    value,
    onchange,
    orientation = "horizontal",
    position = orientation === "vertical" ? "block-end span-inline-start" : undefined,
    "aria-labelledby": ariaLabelledBy,
    label,
    choices,
  }: ChoiceFilterProps<string | undefined> & {
    orientation?: "horizontal" | "vertical";
    label: string;
    choices: Choices;
  } = $props();

  const groups = $derived("groups" in choices ? choices.groups : []);
  const items = $derived(
    "groups" in choices ? groups.flatMap((group) => group.items) : choices,
  );
  const selected = $derived(items.find((item) => item.name === value));
</script>

{#snippet options(items: readonly Item[])}
  {#each items as item (item.name)}
    <ContextualMenuContent.RadioItem
      {name}
      value={item.name}
      text={item.displayName}
      checked={value === item.name}
      onchange={(event) => onchange?.(event, item.name)}
    />
  {/each}
{/snippet}

<span id={ariaLabelledBy}>{label}{orientation === "horizontal" ? ":" : ""}</span>
<Popover {position}>
  {#snippet trigger(triggerProps)}
    <PopoverTrigger aria-labelledby={ariaLabelledBy} {...triggerProps}>
      {selected?.displayName ?? (value || "All")}
    </PopoverTrigger>
  {/snippet}
  <ContextualMenuContent>
    <ContextualMenuContent.Group groupTitle={label}>
      <ContextualMenuContent.RadioItem
        {name}
        value=""
        text="All"
        checked={!value}
        onchange={(e) => onchange?.(e, undefined)}
      />
      {#if value && !selected}
        <ContextualMenuContent.RadioItem
          {name}
          {value}
          text={value}
          checked
          onchange={(e) => onchange?.(e, value)}
        />
      {/if}
      {#if !("groups" in choices)}
        {@render options(choices)}
      {/if}
    </ContextualMenuContent.Group>
    {#each groups as group (group.label)}
      <ContextualMenuContent.Group groupTitle={group.label}>
        {@render options(group.items)}
      </ContextualMenuContent.Group>
    {/each}
  </ContextualMenuContent>
</Popover>
