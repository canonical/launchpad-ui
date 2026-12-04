<script lang="ts">
  import { isHttpError } from "@sveltejs/kit";
  import {
    getSeriesBugCounts,
    getSeriesBugSummaryCounts,
    getSeriesBugs,
  } from "#lib/modules/distroseries/bugs/bugs.remote.js";

  const series = { distro: "ubuntu", series: "resolute" };
  const bugSearch = {
    ...series,
    page: 1,
    size: 10,
    assignedToMe: false,
    mySubscription: false,
  };

  function errorMessage(requestError: unknown) {
    return isHttpError(requestError)
      ? requestError.body.message
      : requestError instanceof Error
        ? requestError.message
        : "Unexpected error";
  }
</script>

<svelte:head>
  <title>Bug API data - Launchpad</title>
</svelte:head>

<main>
  <h1>Bug API data</h1>
  <p>Series: {series.distro}/{series.series}</p>

  <section aria-labelledby="bug-counts-heading">
    <h2 id="bug-counts-heading">Series bug counts</h2>
    <svelte:boundary>
      {@const result = await getSeriesBugCounts(series)}
      <pre>{JSON.stringify(result, null, 2)}</pre>
      {#snippet failed(error)}
        <p role="alert">{errorMessage(error)}</p>
      {/snippet}
    </svelte:boundary>
  </section>

  <section aria-labelledby="bug-summary-counts-heading">
    <h2 id="bug-summary-counts-heading">Series bug summary counts</h2>
    <svelte:boundary>
      {@const result = await getSeriesBugSummaryCounts(series)}
      <pre>{JSON.stringify(result, null, 2)}</pre>
      {#snippet failed(error)}
        <p role="alert">{errorMessage(error)}</p>
      {/snippet}
    </svelte:boundary>
  </section>

  <section aria-labelledby="series-bugs-heading">
    <h2 id="series-bugs-heading">Series bugs</h2>
    <svelte:boundary>
      {@const result = await getSeriesBugs(bugSearch)}
      <pre>{JSON.stringify(result, null, 2)}</pre>
      {#snippet failed(error)}
        <p role="alert">{errorMessage(error)}</p>
      {/snippet}
    </svelte:boundary>
  </section>
</main>

<style>
  main {
    display: grid;
    gap: var(--space-300);
    max-width: 80rem;
    margin-inline: auto;
    padding: var(--space-300);
  }

  section {
    min-width: 0;
  }

  pre {
    overflow: auto;
    padding: var(--space-200);
    background: var(--color-background-muted);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
