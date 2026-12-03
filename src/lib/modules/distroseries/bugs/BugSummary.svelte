<script lang="ts">
  import { DescriptionList } from "@canonical/svelte-ds-app-launchpad";
  import type { IconProps } from "@canonical/svelte-icons";
  import type { Component } from "svelte";

  type Criticality = "error" | "warning";

  type Row = {
    icon: Component<IconProps>;
    label: string;
    criticality?: Criticality;
    count: number;
  };

  let {
    label,
    rows,
  }: {
    label: string;
    rows: Row[];
  } = $props();
</script>

<div class="bug-summary">
  <DescriptionList layout="list" aria-label={label}>
    {#each rows as { label: rowLabel, count, icon: Icon, criticality } (rowLabel)}
      <DescriptionList.Item class="item">
        <dt>
          <Icon
            class={["icon", criticality ? `${criticality}-icon` : ""]}
            aria-hidden="true"
          />{rowLabel}
        </dt>
        <dd>{count}</dd>
      </DescriptionList.Item>
    {/each}
  </DescriptionList>
</div>

<style>
  dt {
    display: flex;
    align-items: center;
  }

  .bug-summary :global(.icon) {
    margin-inline-end: var(--dimension-050);
  }

  .bug-summary :global(.error-icon) {
    color: var(--color-icon-error);
  }

  .bug-summary :global(.warning-icon) {
    color: var(--color-icon-warning);
  }

  @media (max-width: 767px) {
    .bug-summary :global(.item) {
      min-width: 0;
    }

    dt {
      overflow: hidden;
      white-space: nowrap;
    }
  }
</style>
