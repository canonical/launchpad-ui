<script lang="ts">
  import { SearchBox, TextInput } from "@canonical/svelte-ds-app-launchpad";
  import type {
    SearchBoxProps,
    TextInputProps,
  } from "@canonical/svelte-ds-app-launchpad";
  import type { ComponentProps } from "svelte";
  import SearchModeMenu from "#lib/modules/packages/filters/SearchModeMenu.svelte";
  import { subId } from "#lib/utils/index.js";

  type Props = {
    matchLabel: string;
    matchField: Omit<
      ComponentProps<typeof SearchModeMenu>,
      "aria-labelledby" | "position"
    >;
  } & (
    | { orientation: "horizontal"; searchField: SearchBoxProps }
    | {
        orientation: "vertical";
        searchField: TextInputProps;
        searchLabel: string;
        maxlength?: number;
      }
  );

  const props: Props = $props();
  const id = $props.id();
  const searchModeLabelId = subId(id, "search-mode-label");
  const keywordId = subId(id, "keyword");
</script>

<span
  id={searchModeLabelId}
  class:visually-hidden={props.orientation === "horizontal"}
>
  {props.matchLabel}{props.orientation === "horizontal" ? ":" : ""}
</span>
<SearchModeMenu
  {...props.matchField}
  aria-labelledby={searchModeLabelId}
  position={props.orientation === "vertical"
    ? "block-end span-inline-start"
    : undefined}
/>

{#if props.orientation === "horizontal"}
  <SearchBox placeholder="Search" {...props.searchField} class="search-box" />
{:else}
  <label for={keywordId}>{props.searchLabel}</label>
  <TextInput maxlength={props.maxlength} {...props.searchField} id={keywordId} />
{/if}