<script lang="ts">
    import type { ComponentProps } from "svelte";
    import PersonFilterCombobox from "#lib/modules/packages/filters/PersonFilterCombobox.svelte";

    type Props = Omit<ComponentProps<typeof PersonFilterCombobox>, "aria-labelledby"> & {
        orientation: "horizontal" | "vertical";
        label: string;
    };

    const { orientation, label, ...props }: Props = $props();
    const labelId = $props.id();
</script>

<span id={labelId}>{label}{orientation === "horizontal" ? ":" : ""}</span>
<PersonFilterCombobox
    position={orientation === "vertical" ? "block-end span-inline-start" : undefined}
    {...props}
    aria-labelledby={labelId}
/>
