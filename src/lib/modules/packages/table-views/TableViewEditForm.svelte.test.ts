import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { seriesGroups } from "#lib/modules/distroseries/series.fixtures.js";
import { DEFAULT_PACKAGES_FILTERS } from "../filters/constants.js";
import TableViewEditForm from "./TableViewEditForm.svelte";
import type { TableViewSettings } from "./schema.js";
import { createTableView, editTableView } from "./table-views.remote.js";

vi.mock("$app/state", async () => {
  const { SvelteURL } = await import("svelte/reactivity");
  return {
    page: {
      url: new SvelteURL(
        "https://launchpad.test/ubuntu/+source?panel=manage-views&manage-views.edit=mine",
      ),
    },
  };
});

vi.mock("#lib/modules/packages/people.remote.js", () => ({
  findPeople: vi.fn(() => Promise.resolve([])),
  getPersonByName: vi.fn(() => Promise.resolve(null)),
}));

const settings: TableViewSettings = {
  name: "Mine",
  filters: { ...DEFAULT_PACKAGES_FILTERS, series: "noble", ubuntuChange: true },
};

describe("TableViewEditForm", () => {
  it("starts from the given settings", async () => {
    const { screen } = await renderForm();

    await expect
      .element(screen.getByRole("textbox", { name: "* View name" }))
      .toHaveValue("Mine");
    await expect
      .element(screen.getByRole("combobox", { name: "Series" }))
      .toHaveValue("noble");
    await expect
      .element(screen.getByRole("switch", { name: /changed by Ubuntu/ }))
      .toBeChecked();
    await expect
      .element(screen.getByRole("switch", { name: /Superseded/ }))
      .not.toBeChecked();
  });

  it("enables Confirm for a switch change and disables it when reverted", async () => {
    const { screen, onstage } = await renderForm();
    const ubuntuChange = screen.getByRole("switch", {
      name: /changed by Ubuntu/,
    });
    const confirm = screen.getByRole("button", { name: "Confirm" });

    await expect.element(confirm).toBeDisabled();
    (ubuntuChange.element() as HTMLInputElement).focus();
    await userEvent.keyboard(" ");
    await expect.element(confirm).toBeEnabled();
    await userEvent.keyboard(" ");
    await expect.element(confirm).toBeDisabled();
    expect(onstage).not.toHaveBeenCalled();
  });

  it("stages clearing a saved Pocket only after confirmation", async () => {
    const { screen, onstage } = await renderForm({
      settings: {
        ...settings,
        filters: { ...settings.filters, pocket: "Release" },
      },
    });
    const pocket = screen.getByRole("combobox", { name: "Pocket" });
    const confirm = screen.getByRole("button", { name: "Confirm" });

    await expect.element(pocket).toHaveValue("Release");
    await expect.element(confirm).toBeDisabled();
    await pocket.selectOptions("");
    await expect.element(confirm).toBeEnabled();
    expect(onstage).not.toHaveBeenCalled();

    await confirm.click();
    await expect.poll(() => onstage.mock.calls).toEqual([[settings]]);
  });

  it("allows confirming unchanged settings when no change is required", async () => {
    const { screen, onstage } = await renderForm({ requireChange: false });

    await screen.getByRole("button", { name: "Confirm" }).click();

    await expect.poll(() => onstage.mock.calls).toEqual([[settings]]);
  });

  it("does not submit unchanged settings on Enter", async () => {
    const { screen, onstage } = await renderForm();
    const name = screen.getByRole("textbox", { name: "* View name" });

    await name.click();
    await userEvent.keyboard("{Enter}");

    expect(onstage).not.toHaveBeenCalled();
  });

  it("stages the edited settings instead of submitting them", async () => {
    const { screen, onstage } = await renderForm();

    await screen.getByRole("textbox", { name: "Keyword" }).fill("linux");
    await screen
      .getByRole("combobox", { name: "Search mode" })
      .selectOptions("exact");
    await screen
      .getByRole("combobox", { name: "Series" })
      .selectOptions("jammy");
    await screen
      .getByRole("combobox", { name: "Pocket" })
      .selectOptions("Updates");
    await screen.getByRole("switch", { name: /changed by Ubuntu/ }).click();
    await screen.getByRole("switch", { name: /Superseded/ }).click();
    await screen.getByRole("textbox", { name: "* View name" }).fill(" Mine 2 ");
    expect(onstage).not.toHaveBeenCalled();
    await screen.getByRole("button", { name: "Confirm" }).click();

    await expect
      .poll(() => onstage.mock.calls)
      .toEqual([
        [
          {
            name: "Mine 2",
            filters: {
              ...settings.filters,
              search: "linux",
              match: "exact",
              series: "jammy",
              pocket: "Updates",
              ubuntuChange: false,
              allStatuses: true,
            },
          },
        ],
      ]);
  });

  it("doesn't stage a blank name", async () => {
    const { screen, onstage } = await renderForm();
    const name = screen.getByRole("textbox", { name: "* View name" });

    await name.fill("");
    await screen.getByRole("button", { name: "Confirm" }).click();

    await expect.element(name).toBeInvalid();
    expect(onstage).not.toHaveBeenCalled();
  });

  it("links Cancel to the given href", async () => {
    const { screen } = await renderForm();

    await expect
      .element(screen.getByRole("link", { name: "Cancel" }))
      .toHaveAttribute("href", "?panel=manage-views");
  });

  it("starts the create form blank after it was closed", async () => {
    const props = {
      form: createTableView,
      settings: { name: "", filters: DEFAULT_PACKAGES_FILTERS },
    };
    const { screen: first } = await renderForm(props);
    await first.getByRole("textbox", { name: "* View name" }).fill("Unsaved");
    await first.getByRole("textbox", { name: "Keyword" }).fill("linux");
    await first.unmount();

    const { screen: second } = await renderForm(props);

    await expect
      .element(second.getByRole("textbox", { name: "* View name" }))
      .toHaveValue("");
    await expect
      .element(second.getByRole("textbox", { name: "Keyword" }))
      .toHaveValue("");
  });
});

// Kit shares a `.for(id)` form instance while it's in use, so each test gets its own view
let viewCount = 0;

async function renderForm(
  props: Partial<ComponentProps<typeof TableViewEditForm>> = {},
) {
  const onstage = vi.fn();
  const screen = await render(TableViewEditForm, {
    form: editTableView.for(`mine-${viewCount++}`),
    distro: "ubuntu",
    settings,
    heading: "Editing – Mine",
    cancelHref: "?panel=manage-views",
    onstage,
    seriesGroups,
    ...props,
  });
  return { screen, onstage };
}
