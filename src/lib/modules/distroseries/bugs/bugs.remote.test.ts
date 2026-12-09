import { LaunchpadApiError } from "@canonical/launchpad-client";
import * as v from "valibot";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { launchpadUrl } from "#lib/server/launchpad/launchpadUrl.js";
import * as launchpadSortOrder from "#lib/utils/launchpad/toLaunchpadSortOrder.js";
import { getSeriesBugCounts, getSeriesBugs } from "./bugs.remote.js";

vi.mock("$app/server", () => ({
  query: (schema: v.GenericSchema, handler: (args: unknown) => unknown) =>
    Object.assign(async (args: unknown) => handler(v.parse(schema, args)), {
      __: { type: "query" },
    }),
}));

const searchTasksCounts = vi.hoisted(() => vi.fn());
const searchTasks = vi.hoisted(() => vi.fn());

vi.mock("#lib/server/launchpad/client.js", () => ({
  launchpadClient: {
    distroSeries: {
      series: {
        searchTasksCounts,
        searchTasks,
      },
    },
  },
}));

const series = { distro: "ubuntu", series: "resolute" } as const;
const listArgs = {
  ...series,
  page: 1,
  size: 25,
  sortKey: null,
  sortOrder: "none",
  assignedTo: undefined,
  subscribedBy: undefined,
  tag: undefined,
} as const;

const taskCounts = {
  total: 10,
  by_status: {
    NEW: 1,
    INCOMPLETE: 2,
    OPINION: 0,
    INVALID: 0,
    WONTFIX: 0,
    EXPIRED: 0,
    CONFIRMED: 1,
    TRIAGED: 1,
    INPROGRESS: 1,
    DEFERRED: 1,
    FIXCOMMITTED: 2,
    FIXRELEASED: 0,
    DOESNOTEXIST: 0,
  },
  by_importance: {
    UNKNOWN: 0,
    UNDECIDED: 4,
    CRITICAL: 1,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 1,
    WISHLIST: 1,
  },
};

const bugTask = {
  bug_link: "https://api.launchpad.net/devel/bugs/101",
  web_link: "https://bugs.launchpad.net/ubuntu/resolute/+bug/101",
  title: "Bug title",
  bug_target_display_name: "package in Ubuntu Resolute",
  importance: "Critical",
  status: "New",
};

function expectTasksCall(query: Record<string, unknown>) {
  expect(searchTasks).toHaveBeenCalledWith(
    expect.objectContaining({ query: expect.objectContaining(query) }),
    { decode: expect.any(Function) },
  );
}

beforeEach(() => {
  searchTasksCounts.mockReset().mockResolvedValue({ data: taskCounts });
  searchTasks.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("bugs remote functions load a series' bugs from Launchpad", () => {
  describe("getSeriesBugCounts summarises open bugs by status and importance", () => {
    it("returns bug counts with separate totals for incomplete bugs with and without responses", async () => {
      const incompleteWithResponse = {
        ...taskCounts,
        total: 1,
        by_status: { ...taskCounts.by_status, INCOMPLETE: 1 },
      };
      searchTasksCounts
        .mockResolvedValueOnce({ data: taskCounts })
        .mockResolvedValueOnce({ data: incompleteWithResponse });

      await expect(getSeriesBugCounts(series)).resolves.toEqual({
        open: 10,
        critical: 1,
        high: 1,
        medium: 2,
        low: 1,
        wishlist: 1,
        unknown: 0,
        undecided: 4,
        new: 1,
        confirmed: 1,
        triaged: 1,
        inProgress: 1,
        fixCommitted: 2,
        deferred: 1,
        incompleteWithResponse: 1,
        incompleteWithoutResponse: 1,
      });
      expect(searchTasksCounts).toHaveBeenNthCalledWith(
        1,
        {
          path: { distribution: "ubuntu", series: "resolute" },
        },
        { decode: expect.any(Function) },
      );
      expect(searchTasksCounts).toHaveBeenNthCalledWith(
        2,
        {
          path: { distribution: "ubuntu", series: "resolute" },
          query: { status: "Incomplete (with response)" },
        },
        { decode: expect.any(Function) },
      );
    });
  });

  describe("getSeriesBugs returns one page of bugs with the total count", () => {
    it("returns a page of bugs and the total count while forwarding filters, pagination and sorting to Launchpad", async () => {
      searchTasks
        .mockResolvedValueOnce({ data: { entries: [bugTask] } })
        .mockResolvedValueOnce({ data: 42 });

      await expect(
        getSeriesBugs({
          ...listArgs,
          page: 2,
          size: 50,
          sortKey: "importance",
          sortOrder: "descending",
          assignedTo: "qa-user",
          subscribedBy: "team-user",
          tag: "apport-bug",
        }),
      ).resolves.toEqual({
        total: 42,
        page: 2,
        size: 50,
        items: [
          {
            id: "101",
            href: bugTask.web_link,
            title: bugTask.title,
            affects: bugTask.bug_target_display_name,
            importance: bugTask.importance,
            status: bugTask.status,
          },
        ],
      });
      expectTasksCall({
        assignee: launchpadUrl("~", "qa-user"),
        bug_subscriber: launchpadUrl("~", "team-user"),
        tags: "apport-bug",
        order_by: "-importance",
        "ws.start": 50,
        "ws.size": 50,
      });
      expectTasksCall({
        assignee: launchpadUrl("~", "qa-user"),
        bug_subscriber: launchpadUrl("~", "team-user"),
        tags: "apport-bug",
        "ws.show": "total_size",
      });
    });

    it("uses default pagination and -datecreated ordering when no pagination or sorting args are specified", async () => {
      searchTasks
        .mockResolvedValueOnce({ data: { entries: [] } })
        .mockResolvedValueOnce({ data: 0 });

      await getSeriesBugs(listArgs);
      expectTasksCall({
        order_by: "-datecreated",
        "ws.start": 0,
        "ws.size": 25,
      });
      expectTasksCall({
        "ws.show": "total_size",
      });
    });

    it("transforms sorting for the Launchpad query", async () => {
      const transform = vi.spyOn(launchpadSortOrder, "toLaunchpadSortOrder");
      searchTasks
        .mockResolvedValueOnce({ data: { entries: [] } })
        .mockResolvedValueOnce({ data: 0 });

      await getSeriesBugs({
        ...listArgs,
        sortKey: "status",
        sortOrder: "descending",
      });
      expect(transform).toHaveBeenCalledExactlyOnceWith(
        "status",
        "descending",
        "-datecreated",
      );
      expectTasksCall({ order_by: "-status" });
    });

    it.each([
      { assignedTo: undefined },
      { subscribedBy: undefined },
      { tag: undefined },
    ])("does not apply filters when they are unset: %j", async (filters) => {
      searchTasks
        .mockResolvedValueOnce({ data: { entries: [] } })
        .mockResolvedValueOnce({ data: 0 });

      await getSeriesBugs({ ...listArgs, ...filters });
      expectTasksCall({
        order_by: "-datecreated",
        "ws.start": 0,
        "ws.size": 25,
      });
    });

    it.each([
      { assignedTo: "qa-user" },
      { subscribedBy: "team-user" },
      { assignedTo: "qa-user", subscribedBy: undefined },
      { assignedTo: undefined, subscribedBy: "team-user" },
      { assignedTo: "qa-user", subscribedBy: "team-user" },
      { assignedTo: "qa-user", subscribedBy: "qa-user-other" },
      { assignedTo: "ubuntu-team", subscribedBy: "qa-user" },
    ] as const)(
      "applies person filters independently of each other: %j",
      async (filters) => {
        searchTasks
          .mockResolvedValueOnce({ data: { entries: [] } })
          .mockResolvedValueOnce({ data: 0 });

        await getSeriesBugs({ ...listArgs, ...filters });
        expectTasksCall({
          assignee: filters.assignedTo
            ? launchpadUrl("~", filters.assignedTo)
            : undefined,
          bug_subscriber: filters.subscribedBy
            ? launchpadUrl("~", filters.subscribedBy)
            : undefined,
        });
      },
    );

    it.each([
      { assignedTo: "" },
      { assignedTo: "x" },
      { assignedTo: "Bad Name" },
      { subscribedBy: "" },
      { subscribedBy: "x" },
      { subscribedBy: "-invalid" },
      { page: 0 },
      { page: 1.5 },
      { size: 0 },
      { size: 101 },
    ] as const)(
      "rejects invalid arguments before before calling Launchpad: %j",
      async (args) => {
        await expect(
          getSeriesBugs({ ...listArgs, ...args }),
        ).rejects.toBeInstanceOf(v.ValiError);
        expect(searchTasks).not.toHaveBeenCalled();
      },
    );

    it("returns an empty page when Launchpad finds no bugs", async () => {
      searchTasks
        .mockResolvedValueOnce({ data: { entries: [] } })
        .mockResolvedValueOnce({ data: 0 });

      await expect(getSeriesBugs(listArgs)).resolves.toEqual({
        total: 0,
        page: 1,
        size: 25,
        items: [],
      });
    });

    it("logs unexpected errors and throws a 503 error", async () => {
      const failure = new Error("Connection failed");
      searchTasks.mockRejectedValue(failure);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});

      await expect(getSeriesBugs(listArgs)).rejects.toMatchObject({
        status: 503,
        body: {
          message: "Couldn't load bugs from Launchpad. Try again shortly.",
        },
      });
      expect(log).toHaveBeenCalledWith("Failed to load series bugs", failure);
    });

    it("throws a 404 error without logging when the series is not found", async () => {
      const response = new Response(null, { status: 404 });
      const failure = new LaunchpadApiError(response, undefined);
      searchTasks.mockRejectedValue(failure);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});

      await expect(getSeriesBugs(listArgs)).rejects.toMatchObject({
        status: 404,
        body: { message: "Series not found" },
      });
      expect(log).not.toHaveBeenCalled();
    });
  });
});
