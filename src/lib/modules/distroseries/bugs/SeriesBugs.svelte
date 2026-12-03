<script lang="ts">
  import { Link } from "@canonical/svelte-ds-app-launchpad";
  import {
    ArchiveIcon,
    CommentsIcon,
    ConfirmedIcon,
    FixCommittedIcon,
    HelpIcon,
    NoCommentsIcon,
    PriorityCriticalIcon,
    PriorityHighIcon,
    PriorityLowIcon,
    PriorityMediumIcon,
    PriorityNegligibleIcon,
    PriorityUnknownIcon,
    SpinnerIcon,
    TriagedIcon,
  } from "@canonical/svelte-icons";
  import BugSummary from "./BugSummary.svelte";

  let { allBugsHref }: { allBugsHref: string } = $props();

  // TODO: Replace the hardcoded counts with actual data fetched from the API (https://warthogs.atlassian.net/browse/LP-4818)
  const counts = {
    critical: 4,
    high: 36,
    medium: 61,
    low: 8,
    wishlist: 4,
    unknown: 0,
    undecided: 75,
    new: 211,
    confirmed: 33,
    triaged: 29,
    inProgress: 58,
    fixCommitted: 75,
    deferred: 1,
    incompleteWithResponse: 9,
    incompleteWithoutResponse: 1,
  };

  const importanceRows = [
    {
      label: "Critical",
      count: counts.critical,
      icon: PriorityCriticalIcon,
      criticality: "error" as const,
    },
    {
      label: "High",
      count: counts.high,
      icon: PriorityHighIcon,
      criticality: "error" as const,
    },
    {
      label: "Medium",
      count: counts.medium,
      icon: PriorityMediumIcon,
      criticality: "warning" as const,
    },
    {
      label: "Low",
      count: counts.low,
      icon: PriorityLowIcon,
      criticality: "warning" as const,
    },
    { label: "Wishlist", count: counts.wishlist, icon: PriorityNegligibleIcon },
    { label: "Unknown", count: counts.unknown, icon: PriorityUnknownIcon },
    { label: "Undecided", count: counts.undecided, icon: PriorityUnknownIcon },
  ];

  const statusRows = [
    { label: "New", count: counts.new, icon: HelpIcon },
    { label: "Confirmed", count: counts.confirmed, icon: ConfirmedIcon },
    { label: "Triaged", count: counts.triaged, icon: TriagedIcon },
    { label: "In progress", count: counts.inProgress, icon: SpinnerIcon },
    {
      label: "Fix committed",
      count: counts.fixCommitted,
      icon: FixCommittedIcon,
    },
    { label: "Deferred", count: counts.deferred, icon: ArchiveIcon },
    {
      label: "Incomplete (with response)",
      count: counts.incompleteWithResponse,
      icon: CommentsIcon,
    },
    {
      label: "Incomplete (without response)",
      count: counts.incompleteWithoutResponse,
      icon: NoCommentsIcon,
    },
  ];
</script>

<section class="series-bugs subgrid" aria-labelledby="bugs-heading">
  <div class="bugs-header">
    <h2 id="bugs-heading">Bugs</h2>
    <Link href={allBugsHref} class="all-bugs">All bugs</Link>
  </div>

  <div class="bug-summaries">
    <BugSummary label="Bugs by importance" rows={importanceRows} />
    <BugSummary label="Bugs by status" rows={statusRows} />
  </div>
</section>

<style>
  .series-bugs {
    row-gap: inherit;
    border-block-end: var(--dimension-stroke-thickness-medium) solid
      var(--color-border-muted);
    padding-block-end: var(--space-200);
  }

  .bugs-header,
  .bug-summaries {
    display: grid;
    grid-column: 1 / -1;
  }

  .bugs-header {
    align-items: baseline;

    :global(.all-bugs) {
      justify-self: end;
    }
  }

  @media (max-width: 767px) {
    .bugs-header,
    .bug-summaries {
      grid-template-columns: 1fr 1fr;
      column-gap: var(--dimension-300);
    }
  }

  @media (min-width: 768px) and (max-width: 1279px) {
    .bugs-header,
    .bug-summaries {
      grid-template-columns: 2fr 2fr 1fr;
      column-gap: var(--dimension-300);
    }
  }

  @media (min-width: 1280px) {
    .bugs-header {
      display: flex;
      justify-content: space-between;
    }

    .bug-summaries {
      margin-block-start: var(--space-100);
      grid-column: span 4;
      gap: var(--dimension-300);
    }
  }
</style>
