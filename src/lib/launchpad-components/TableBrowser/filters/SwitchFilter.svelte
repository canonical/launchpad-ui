<script lang="ts">
  import type { ComponentProps } from "svelte";
  import { SwitchOption } from "#lib/components/common/index.js";
  import { ContextualMenuContent } from "#lib/components/index.js";

  type Props = ComponentProps<typeof SwitchOption> & {
    orientation?: "horizontal" | "vertical";
  };

  const { orientation = "horizontal", ...props }: Props = $props();
</script>

{#if orientation === "vertical"}
  <SwitchOption {...props} />
{:else}
  <ContextualMenuContent.SwitchItem
    onchange={(event) => event.currentTarget.form?.requestSubmit()}
    {...props}
  />
{/if}