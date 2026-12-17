<script lang="ts" generics="D extends TableBrowserDomain">
  import { Button } from "@canonical/svelte-ds-app-launchpad";
  import { ButtonPrimitive } from "@canonical/svelte-ds-app-launchpad/internal";
  import { DeleteIcon, EditIcon, PlusIcon } from "@canonical/svelte-icons";
  import { isHttpError } from "@sveltejs/kit";
  import { settled, tick, untrack } from "svelte";
  import { ReorderableList } from "#lib/components/ReorderableList/index.js";
  import { SidePanel } from "#lib/launchpad-components/index.js";
  import { filtersDiffer } from "#lib/modules/filtering/utils.js";
  import type { AddTableViewMode } from "#lib/modules/table-views/constants.js";
  import { getTableViews } from "#lib/modules/table-views/table-views.remote.js";
  import { MANAGE_VIEWS_PANEL } from "./codecs.js";
  import { getTableBrowserContext } from "./context.js";
  import type { TableBrowserDomain } from "./context.js";
  import type {
    Filter,
    FiltersByDomain,
    TableView,
    TableViewSettings,
  } from "./types.js";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  type View = TableView<FiltersByDomain[D]>;
  type ViewSettings = TableViewSettings<FiltersByDomain[D]>;

  type ViewDraft = {
    /** The saved view's id, or a placeholder until a new view is saved. */
    key: string;
    /** `null` for a view created in the panel. */
    saved: View | null;
    settings: ViewSettings;
    /** Whether `settings` should be sent on Save. */
    changed: boolean;
  };

  function toDraft(view: View): ViewDraft {
    return {
      key: view.id,
      saved: view,
      settings: { name: view.name, filters: view.filters },
      changed: false,
    };
  }

  function isEditable(draft: ViewDraft) {
    return draft.saved?.editable ?? true;
  }

  class DraftsSession {
    drafts = $state<ViewDraft[]>([]);
    saveError = $state<string | null>(null);
    bookmarkKey: string | null = null;

    constructor(items: View[]) {
      this.restart(items);
    }

    add(settings: ViewSettings, mode: AddTableViewMode) {
      const key = `new-${crypto.randomUUID()}`;
      this.drafts.push({ key, saved: null, settings, changed: true });
      if (mode === "bookmark") this.bookmarkKey = key;
    }

    remove(key: string) {
      this.drafts = this.drafts.filter((draft) => draft.key !== key);
      if (this.bookmarkKey === key) this.bookmarkKey = null;
    }

    restart(items: View[]) {
      this.drafts = items.map(toDraft);
      this.saveError = null;
      this.bookmarkKey = null;
    }
  }

  let {
    config,
    domain,
  }: {
    config: readonly Filter[];
    domain: D;
  } = $props();

  const context = untrack(() => getTableBrowserContext(domain));
  
  const distro = $derived(context.distro);
  const queryParams = $derived(context.queryParams);
  const open = $derived(queryParams.panel === MANAGE_VIEWS_PANEL[domain]);
  
  

  const items = $derived(await getTableViews(domain, distro));

  // The session outlives the closing, so the content doesn't change while the panel slides out.
  // Each opening starts a new one, fresh for local modifications.
  let lastSession: DraftsSession | undefined;
  const session = $derived.by(() => {
    if (open || !lastSession)
      lastSession = new DraftsSession(untrack(() => items));
    return lastSession;
  });

  let suspendReorderAnimations = $state(false);
  // Suspend the reorder animation to not see it while panel opens.
  $effect.pre(() => {
    if (open) {
      suspendReorderAnimations = true;
      void tick().then(() => {
        suspendReorderAnimations = false;
      });
    }
  });

  const haveItemsChanged = $derived(
    items.length !== session.drafts.length ||
      items.some(({ id }, index) => id !== session.drafts[index].saved?.id) ||
      session.drafts.some(({ changed }) => changed),
  );

  const isItemEdited = $derived.by(() => {
    const editedKey = queryParams[MANAGE_VIEWS_PANEL[domain]].edit;
    if (!editedKey) return false;
    return session.drafts.some(
      (draft) => draft.key === editedKey && isEditable(draft),
    );
  });

  const addMode = $derived(
    // Editing takes precedence
    isItemEdited ? null : queryParams[MANAGE_VIEWS_PANEL[domain]].add,
  );

  const isAnyFormOpen = $derived(isItemEdited || addMode !== null);

  function stageViewSettings(key: string, settings: ViewSettings) {
    const draft = session.drafts.find((draft) => draft.key === key);
    if (draft) {
      draft.settings = settings;
      draft.changed = true;
    }

    closeViewForm();
  }

  const stageNewView = (mode: AddTableViewMode) => (settings: ViewSettings) => {
    session.add(settings, mode);

    closeViewForm();
  };

  function closeViewForm() {
    goto(queryParams[MANAGE_VIEWS_PANEL[domain]].closeForm(), {
      reset: false,
    });
  }

  /** Starts over from the latest views, which may have changed elsewhere (e.g. in another tab). */
  async function restartSession() {
    const tableViews = getTableViews(domain, distro);
    await tableViews.refresh();
    session.restart(tableViews.current!);
  }

  let saving = $state(false);
  async function saveViews() {
    saving = true;
    session.saveError = null;
    await tick();

    try {
      const currentView = items.find(
        ({ slug }) => slug === queryParams[domain].view,
      );
      const bookmarkIndex = session.drafts.findIndex(
        ({ key }) => key === session.bookmarkKey,
      );
      let savedViews: View[];
      try {
        savedViews = await updateTableViews({
          distro,
          views: session.drafts.map(({ saved, settings, changed }) =>
            saved
              ? { id: saved.id, settings: changed ? settings : undefined }
              : { settings },
          ),
        });
      } catch (error) {
        session.saveError = isHttpError(error)
          ? error.body.message
          : "Something went wrong";
        return;
      }
      const updatedView = savedViews.find(({ id }) => id === currentView?.id);
      const bookmarkedView = savedViews[bookmarkIndex];

      const shouldResetPage =
        bookmarkedView !== undefined ||
        (currentView &&
          (updatedView === undefined ||
            filtersDiffer(updatedView.filters, currentView.filters)));
      const shouldClearUrlFilters = bookmarkedView !== undefined;

      await goto(
        queryParams.patch({
          panel: null,
          "manage-views": null,
          view: (bookmarkedView ?? updatedView)?.slug ?? null,
          ...(shouldResetPage && { page: 1 }),
          ...(shouldClearUrlFilters && CLEARED_FILTER_PARAMS),
        }),
        {
          reset: false,
          // The views travel in the navigation state, so they're applied in the same update as the new URL.
          // Otherwise the URL can briefly point at a renamed view's old slug, or vice versa.
          state: { tableViews: savedViews },
        },
      );

      getTableViews(domain, distro).set(savedViews);
      // After awaited queries pick up the new state it is safe to clear the page state
      await settled();
      if (page.state.tableViews === savedViews)
        goto("", { shallow: true, replace: true });
    } catch (error) {
      console.error(error);
    } finally {
      saving = false;
    }
  }
</script>

<SidePanel
  class="manage-views-side-panel"
  title="{domain.charAt(0).toUpperCase() + domain.slice(1)} table views"
  {open}
  closeForm={{
    schema: closePanelSchema,
    replaceParams: [PANEL_QUERY_PARAM, MANAGE_VIEWS_PANEL[domain]],
  }}
  onclose={() => {
    goto(
      queryParams.patch({
        panel: null,
        [MANAGE_VIEWS_PANEL[domain]]: null,
      }),
      {
        reset: false,
      },
    );
  }}
>
  <h3>Active views</h3>
  <ReorderableList
    bind:items={session.drafts}
    key={(draft) => draft.key}
    itemLabel={(draft) => draft.settings.name}
    disabled={isAnyFormOpen}
    animationDuration={suspendReorderAnimations ? 0 : undefined}
    dragMode="drop-indicator"
  >
    {#snippet item({ item: draft, index }, renderedInOverlay)}
      {#if isEditable(draft) && queryParams[MANAGE_VIEWS_PANEL[domain]].edit === draft.key}
        <TableViewEditForm
          {distro}
          form={editTableView.for(draft.key)}
          settings={draft.settings}
          heading="Editing – {draft.settings.name}"
          cancelHref={queryParams[MANAGE_VIEWS_PANEL[domain]].closeForm()}
          onstage={(settings) => stageViewSettings(draft.key, settings)}
          {config}
        />
      {:else}
        <ReorderableList.Item item={draft} {index}>
          <span style="margin-inline-end: auto;">{draft.settings.name}</span>
          {#if isEditable(draft)}
            <Button
              density="dense"
              importance="tertiary"
              aria-label="Edit {draft.settings.name}"
              href={queryParams.editView(draft.key)}
              disabled={isAnyFormOpen}
            >
              {#snippet iconLeft()}
                <EditIcon />
              {/snippet}
            </Button>
            {const deleteForm = $derived(
              // Only attach the form function to the real, non-overlay items
              renderedInOverlay ? null : deleteTableView.for(draft.key),
            )}
            <form
              {...deleteForm?.enhance(() => {
                // If JS, don't delete immediately, and instead stage for deletion in drafts
                session.remove(draft.key);
              })}
            >
              {#if deleteForm}
                <input {...deleteForm.fields.distro.as("hidden", distro)} />
              {/if}
              <Button
                density="dense"
                importance="tertiary"
                aria-label="Delete {draft.settings.name}"
                disabled={isAnyFormOpen}
                {...deleteForm?.fields.id.as("submit", draft.key)}
              >
                {#snippet iconLeft()}
                  <DeleteIcon />
                {/snippet}
              </Button>
            </form>
          {/if}
        </ReorderableList.Item>
      {/if}
    {/snippet}
  </ReorderableList>
  {#if addMode === "new"}
    <TableViewEditForm
      {distro}
      form={createTableView}
      settings={{ name: "", filters: DEFAULT_PACKAGES_FILTERS }}
      heading="Adding a new view"
      cancelHref={queryParams[MANAGE_VIEWS_PANEL[domain]].closeForm()}
      onstage={stageNewView(addMode)}
      {config}
    />
  {:else if addMode === "bookmark"}
    <TableViewEditForm
      {distro}
      form={createTableView}
      settings={{
        name: getShortFilterText(
          PACKAGES_FILTER_REPRESENTATION,
          urlFilters,
          MAX_TABLE_VIEW_NAME_LENGTH,
        ),
        filters: urlFilters,
      }}
      heading="Adding a new view"
      cancelHref={queryParams[MANAGE_VIEWS_PANEL[domain]].closeForm()}
      onstage={stageNewView(addMode)}
      requireChange={false}
      {config}
    />
  {:else}
    <ButtonPrimitive
      class="add-new-view"
      disabled={isAnyFormOpen}
      href={queryParams.addView("new")}
    >
      <PlusIcon />
      Add new view
    </ButtonPrimitive>
  {/if}
  {#snippet footer(closeButtonProps)}
    <div class="footer">
      <!-- TODO(@Enzo): Confirm the design of error reporting -->
      {#if session.saveError}
        <p class="save-error" role="alert">
          Couldn't save the views: {session.saveError}.
        </p>
      {/if}
      <Button {...closeButtonProps} importance="tertiary">Cancel</Button>
      {#if session.saveError}
        <Button
          importance="secondary"
          loading={getTableViews(domain, distro).loading}
          onclick={() => restartSession()}
        >
          Reload views
        </Button>
      {:else}
        <Button
          disabled={!haveItemsChanged}
          loading={saving}
          importance="primary"
          anticipation="constructive"
          onclick={() => saveViews()}
        >
          Save
        </Button>
      {/if}
    </div>
  {/snippet}
</SidePanel>

<style>
  h3 {
    font: var(--ds-typography-text-primary-bold);
    margin-block-end: var(--dimension-200);
  }

  :global {
    .manage-views-side-panel {
      .add-new-view {
        color: var(--color-text-muted);
        display: flex;
        align-items: center;
        width: 100%;
        gap: var(--dimension-150);
        padding-inline-start: var(--dimension-050);
      }
    }
  }

  .save-error {
    flex-basis: 100%;
    color: var(--color-text-error);
  }

  .footer {
    display: contents;

    @media (scripting: none) {
      display: none;
    }
  }
</style>
