import { SvelteURL } from "svelte/reactivity";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { seriesGroups } from "#lib/modules/distroseries/series.fixtures.js";
import Filters from "./Filters.svelte";
import { goto } from "$app/navigation";

const url = new SvelteURL("https://launchpad.test/ubuntu/+source");

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));

vi.mock("$app/state", () => ({
  page: {
    get url() {
      return url;
    },
  },
}));

vi.mock("../context.js", async () => {
  const { QueryParams } = await import("../superhref.js");
  return {
    getPackagesContext: () => ({
      get queryParams() {
        return QueryParams.bind(new URL(url.href));
      },
    }),
  };
});

vi.mock("#lib/modules/packages/people.remote.js", () => ({
  findPeople: vi.fn(() => Promise.resolve([])),
  getPersonByName: vi.fn((name: string) =>
    Promise.resolve({
      name,
      display_name: `Display ${name}`,
      is_team: false,
      mugshot_link: "",
    }),
  ),
}));

function submittedParams(container: Element): Promise<Record<string, string>> {
  const submitted = Promise.withResolvers<Record<string, string>>();
  container.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted.resolve(
      Object.fromEntries(
        new FormData(event.target as HTMLFormElement),
      ) as Record<string, string>,
    );
  });
  return submitted.promise;
}

describe("Filters", () => {
  it("reflects the URL filters in the controls", async () => {
    url.search =
      "?search=linux&match=exact&maintainer=alice&signer=bob&series=noble" +
      "&pocket=Proposed&all-statuses=1";
    const screen = await render(Filters, { seriesGroups });

    await expect
      .element(screen.getByRole("textbox", { name: "Keyword" }))
      .toHaveValue("linux");
    await expect
      .element(screen.getByRole("combobox", { name: "Search mode" }))
      .toHaveValue("exact");
    await expect
      .element(
        screen.getByRole("option", {
          name: "24.04 LTS Noble — Supported",
          selected: true,
        }),
      )
      .toBeInTheDocument();
    await expect
      .element(screen.getByRole("combobox", { name: "Pocket" }))
      .toHaveValue("Proposed");
    for (const name of [
      "Maintained by: Display alice",
      "Signed by: Display bob",
      "More filters: 1 active",
    ]) {
      await expect.element(screen.getByRole("button", { name })).toBeVisible();
    }
  });

  it.each([
    ["Only show packages changed by Ubuntu", "", { "ubuntu-change": "1" }],
    ["Include Superseded and Deleted", "", { "all-statuses": "1" }],
    [
      "Include Superseded and Deleted",
      "&ubuntu-change=1&all-statuses=1",
      { "ubuntu-change": "1" },
    ],
  ] as const)(
    "toggles %s from %j on the first page, keeping other params",
    async (name, flags, applied) => {
      url.search = `?sort=series&pocket=Release&page=3&page-size=50${flags}`;
      const screen = await render(Filters, { seriesGroups });
      const submitted = submittedParams(screen.container);

      await screen.getByRole("button", { name: /^More filters:/ }).click();
      await screen.getByRole("switch", { name }).click();

      expect(await submitted).toEqual({
        sort: "series",
        pocket: "Release",
        "page-size": "50",
        ...applied,
      });
    },
  );

  it.each([
    ["Pocket", "Updates", { pocket: "Updates", series: "archived" }],
    ["Pocket", "", { series: "archived" }],
    ["Series", "noble", { pocket: "Release", series: "noble" }],
    ["Series", "", { pocket: "Release" }],
    [
      "Search mode",
      "exact",
      { pocket: "Release", series: "archived", match: "exact" },
    ],
  ] as const)(
    "applies or clears %s (%j) on the first page",
    async (label, value, filters) => {
      url.search = "?sort=series&pocket=Release&series=archived&page=3";
      const screen = await render(Filters, { seriesGroups });
      const submitted = submittedParams(screen.container);

      await screen.getByRole("combobox", { name: label }).selectOptions(value);

      expect(await submitted).toEqual({
        sort: "series",
        ...filters,
      });
    },
  );

  it.each(["Enter", "click"])("applies the keyword on %s", async (action) => {
    url.search = "?page=3";
    const screen = await render(Filters, { seriesGroups });
    const submitted = submittedParams(screen.container);

    await screen.getByRole("textbox", { name: "Keyword" }).fill("  linux  ");
    if (action === "Enter") await userEvent.keyboard("{Enter}");
    else await screen.getByRole("button", { name: "Search packages" }).click();

    expect(await submitted).toEqual({ search: "linux" });
  });

  it("restores person searches submitted without JS and drops them from the URL", async () => {
    vi.mocked(goto).mockClear();
    url.search = "?maintainer-search=alice&signer-search=bob&page=2";
    const screen = await render(Filters, { seriesGroups });

    await screen.getByRole("button", { name: /^Maintained by:/ }).click();
    await expect
      .element(screen.getByRole("combobox", { name: "Search maintainers" }))
      .toHaveValue("alice");
    expect(goto).toHaveBeenCalledExactlyOnceWith("?page=2", {
      replace: true,
      reset: false,
    });
  });

  it("clears every filter except the search mode and returns to the first page", async () => {
    url.search =
      "?sort=series&search=linux&match=exact&maintainer=alice&signer=bob" +
      "&series=noble&pocket=Proposed&ubuntu-change=1&all-statuses=1&page=3";
    const screen = await render(Filters, { seriesGroups });

    await expect
      .element(screen.getByRole("link", { name: "Clear all filters" }))
      .toHaveAttribute("href", "?sort=series&match=exact");
  });

  it("offers to bookmark the active filters as a new view", async () => {
    url.search = "?search=linux&series=noble&page=3";
    const screen = await render(Filters, { seriesGroups });

    const link = screen.getByRole("link", { name: "Save current filters" });
    await expect.element(link).toBeVisible();

    const href = link.element().getAttribute("href")!;
    const params = new URL(href, url).searchParams;
    expect(params.get("search")).toBe("linux");
    expect(params.get("series")).toBe("noble");
    expect(params.get("panel")).toBe("manage-views");
    expect(params.get("manage-views.add")).toBe("bookmark");
  });

  it.each([
    ["no filters", ""],
    ["only a search mode", "?match=exact"],
  ])("does not offer to clear or bookmark %s", async (_, search) => {
    url.search = search;
    const screen = await render(Filters, { seriesGroups });

    await expect
      .element(screen.getByRole("combobox", { name: "Series" }))
      .toBeVisible();
    await expect
      .element(screen.getByRole("link", { name: "Clear all filters" }))
      .not.toBeInTheDocument();
    await expect
      .element(screen.getByRole("link", { name: "Save current filters" }))
      .not.toBeInTheDocument();
  });
});
