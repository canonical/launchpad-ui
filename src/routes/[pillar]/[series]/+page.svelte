<script lang="ts">
  import { ContentLayout } from "@canonical/svelte-ds-app";
  import { isHttpError } from "@sveltejs/kit";
  import {
    PageLayout,
    distroSegment,
  } from "#lib/launchpad-components/index.js";
  import GetInvolved from "#lib/modules/distroseries/GetInvolved.svelte";
  import SeriesHeader from "#lib/modules/distroseries/SeriesHeader.svelte";
  import SeriesMilestones from "#lib/modules/distroseries/SeriesMilestones.svelte";
  import SeriesStats from "#lib/modules/distroseries/SeriesStats.svelte";
  import { getSeriesAdminLinks } from "#lib/modules/distroseries/admin.remote.js";
  import SeriesBugs from "#lib/modules/distroseries/bugs/SeriesBugs.svelte";
  import SeriesImages from "#lib/modules/distroseries/images/SeriesImages.svelte";
  import { getSeriesOverview } from "#lib/modules/distroseries/series.remote.js";
  import type { PageProps } from "./$types.js";

  let { params }: PageProps = $props();

  const seriesArgs = $derived({
    distro: params.pillar,
    series: params.series,
  });

  const overview = $derived(getSeriesOverview(seriesArgs));
  const adminLinks = $derived(getSeriesAdminLinks(seriesArgs));
</script>

<svelte:head>
  <title>{(await overview).displayName} - Launchpad</title>
</svelte:head>

<PageLayout
  breadcrumbsSegments={[distroSegment(params.pillar), { label: "Series" }]}
>
  <div class="series-overview app">
    <ContentLayout grid="responsive">
      {const { displayName, status, description, links, milestones } = $derived(
        await overview,
      )}
      <SeriesHeader {displayName} {status} adminLinks={await adminLinks} />

      <div class="overview subgrid">
        <section class="description" aria-label="About this series">
          <p>{description}</p>
        </section>

        <GetInvolved class="involvement" {links} />

        <SeriesMilestones
          class="milestones"
          {milestones}
          allMilestonesHref={links.milestones}
        />

        <SeriesStats class="stats" {...seriesArgs} />
      </div>

      {#if params.pillar === "ubuntu"}
        <svelte:boundary>
          <SeriesBugs
            allBugsHref={links.bugs}
            distro={params.pillar}
            series={params.series}
          />
          {#snippet failed(error)}
            <p class="error-row" role="alert">
              {isHttpError(error)
                ? error.body.message
                : error instanceof Error
                  ? error.message
                  : "Couldn't load Ubuntu bug counts."}
            </p>
          {/snippet}
        </svelte:boundary>
        <svelte:boundary>
          <SeriesImages pillar={params.pillar} series={params.series} />
          {#snippet failed(error)}
            <p class="error-row" role="alert">
              {isHttpError(error)
                ? error.body.message
                : error instanceof Error
                  ? error.message
                  : "Couldn't load Ubuntu Images."}
            </p>
          {/snippet}
        </svelte:boundary>
      {/if}
    </ContentLayout>
  </div>
</PageLayout>

<style>
  .series-overview {
    --grid-column-gap: var(--space-300);
  }

  .error-row {
    grid-column: 1 / -1;
  }

  .overview {
    row-gap: var(--space-300);
    padding-block-end: calc(var(--space-300) + var(--space-200));
    border-block-end: var(--dimension-stroke-thickness-medium) solid
      var(--color-border-muted);

    > :global(*) {
      grid-column: 1 / -1;
    }
  }

  @media (min-width: 768px) {
    .overview {
      > :global(.description),
      > :global(.involvement) {
        grid-column: span 2;
      }

      > :global(.milestones) {
        grid-column: span 4;
      }

      > :global(.stats) {
        grid-column: 3 / -1;
      }
    }
  }

  @media (min-width: 1280px) {
    .overview {
      > :global(.description),
      > :global(.milestones) {
        grid-column: span 4;
      }

      > :global(.involvement) {
        grid-column: span 2;
      }

      > :global(.stats) {
        grid-column: span 6;
      }
    }
  }
</style>
