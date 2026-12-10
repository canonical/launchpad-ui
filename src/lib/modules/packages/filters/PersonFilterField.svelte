<script lang="ts">
  import type { CustomControlProps } from "@canonical/svelte-ds-global-form";
  import type { ComponentProps } from "svelte";
  import { subId } from "#lib/utils/index.js";
  import PersonFilterCombobox from "./PersonFilterCombobox.svelte";

  type PersonFilterComboboxProps = ComponentProps<typeof PersonFilterCombobox>;

  let {
    value = $bindable(),
    name,
    label,
    error,
    class: className,
    groupName,
    searchInputProps,
    searchButtonProps,
    onchange,
    position,
  }: CustomControlProps<string | undefined> &
    Pick<
      PersonFilterComboboxProps,
      | "groupName"
      | "searchInputProps"
      | "searchButtonProps"
      | "onchange"
      | "position"
    > = $props();

  const id = $props.id();
  const labelId = subId(id, "label");
  const errorId = subId(id, "error");
</script>

<!-- Pragma `Field` custom control: renders its own label and error around the Launchpad person combobox -->
<div class={["ds field person-filter-field", className, error && "danger"]}>
  <span id={labelId} class="ds field-label">{label ?? name}</span>
  <div class="payload">
    <PersonFilterCombobox
      {name}
      {value}
      {groupName}
      {searchInputProps}
      {searchButtonProps}
      {position}
      aria-labelledby={labelId}
      onchange={(event, person) => {
        value = person;
        onchange?.(event, person);
      }}
    />
    {#if error}
      <span id={errorId} class="ds field-error">{error}</span>
    {/if}
  </div>
</div>
