import { describe, expect, it } from "vitest";
import { DEFAULT_PACKAGES_FILTERS } from "#lib/modules/packages/filters/constants.js";
import { DEFAULT_TABLE_VIEW_SLUG } from "#lib/modules/packages/table-views/constants.js";
import { QueryParams, toPackagesFilters } from "./superhref";

describe("package filter query parameters", () => {
  it("parses only supported parameters and normalizes people and search text", () => {
    expect(
      QueryParams.parse(
        new URL(
          "https://example.test/ubuntu/+source?packages.search=%20superhref%20&packages.match=exact" +
            "&packages.series=stonking&packages.pocket=Updates&packages.maintainer=~Ubuntu-MozillaTeam" +
            "&packages.signer=userl&packages.ubuntu-change=1&packages.all-statuses=1",
        ),
      ),
    ).toEqual({
      "binary-package": null,
      panel: null,
      "packages-manage-views": { edit: null, add: null },
      packages: {
        sort: { key: null, direction: "none", cycle: expect.any(Function) },
        view: DEFAULT_TABLE_VIEW_SLUG,
        search: "superhref",
        match: "exact",
        series: "stonking",
        pocket: "Updates",
        maintainer: "ubuntu-mozillateam",
        signer: "userl",
        "maintainer-search": null,
        "signer-search": null,
        "ubuntu-change": true,
        "all-statuses": true,
        page: 1,
        "page-size": 25,
      },
    });
  });

  it("drops invalid filters without affecting pagination", () => {
    expect(
      QueryParams.parse(
        new URL(
          "https://example.test/ubuntu/+source?packages.search=%20&packages.match=wrong&packages.series=bad%20name" +
            "&packages.pocket=wrong&packages.maintainer=-invalid&packages.signer=Bad%20Name&packages.ubuntu-change=0" +
            "&packages.all-statuses=false&packages.page=2&packages.page-size=50",
        ),
      ).packages,
    ).toMatchObject({
      search: null,
      match: "contains",
      series: null,
      pocket: null,
      maintainer: null,
      signer: null,
      "ubuntu-change": false,
      "all-statuses": false,
      page: 2,
      "page-size": 50,
    });
  });

  it.each([
    ["x", null],
    ["xx", "xx"],
  ])("applies the minimum name length to %j filters", (name, expected) => {
    expect(
      QueryParams.parse(
        new URL(
          `https://example.test/ubuntu/+source?packages.series=${name}&packages.maintainer=~${name}&packages.signer=${name}`,
        ),
      ).packages,
    ).toMatchObject({
      series: expected,
      maintainer: expected,
      signer: expected,
    });
  });
});

describe("manage views actions", () => {
  function bind(search: string) {
    return QueryParams.bind(
      new URL(`https://example.test/ubuntu/+source${search}`),
    );
  }

  it("resets the page and preserves filters when switching views", () => {
    const href = bind("?packages.page=3&packages.signer=userl").setView("mine");
    const { packages } = bind(href);
    expect(packages).toMatchObject({ view: "mine", page: 1, signer: "userl" });
    expect(bind(href).setView(DEFAULT_TABLE_VIEW_SLUG)).not.toContain(
      "packages.view=",
    );
  });

  it("opens a view's edit form in place of the add form", () => {
    expect(
      bind(
        "?packages.view=mine&packages.page=3&packages-manage-views.add=new",
      ).editView("mine-id"),
    ).toBe(
      "?packages.view=mine&packages.page=3&panel=packages-manage-views&packages-manage-views.edit=mine-id",
    );
  });

  it("opens the add form in place of an edit form", () => {
    expect(
      bind("?packages.view=mine&packages-manage-views.edit=mine-id").addView(
        "new",
      ),
    ).toBe(
      "?packages.view=mine&panel=packages-manage-views&packages-manage-views.add=new",
    );
  });

  it.each([
    "packages-manage-views.edit=mine-id",
    "packages-manage-views.add=new",
  ])("closes the form opened with %s, keeping the panel open", (formParam) => {
    expect(
      bind(`?packages.view=mine&panel=packages-manage-views&${formParam}`)[
        "packages-manage-views"
      ].closeForm(),
    ).toBe("?packages.view=mine&panel=packages-manage-views");
  });
});

describe("toPackagesFilters", () => {
  it("maps absent filter parameters to undefined", () => {
    expect(
      toPackagesFilters(
        QueryParams.bind(new URL("https://example.test/ubuntu/+source")),
      ),
    ).toStrictEqual(DEFAULT_PACKAGES_FILTERS);
  });
});
