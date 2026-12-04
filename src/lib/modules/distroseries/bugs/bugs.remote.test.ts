import * as v from "valibot";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { launchpadUrl } from "#lib/server/launchpad/launchpadUrl.js";
import { getSeriesBugCounts, getSeriesBugs } from "./bugs.remote.js";

vi.mock("$app/server", () => ({
  query: (schema: v.GenericSchema, handler: (args: unknown) => unknown) =>
    Object.assign(async (args: unknown) => handler(v.parse(schema, args)), {
      __: { type: "query" },
    }),
}));

const api = vi.hoisted(() => ({
  searchTasksCounts:
    vi.fn<(args: unknown, options: unknown) => Promise<unknown>>(),
  searchTasks: vi.fn<(args: unknown, options: unknown) => Promise<unknown>>(),
  getCurrentUserHeaders: vi.fn<() => { cookie: string } | undefined>(),
}));

vi.mock("#lib/server/launchpad/client.js", () => ({
  launchpadClient: {
    distroSeries: {
      series: {
        searchTasksCounts: api.searchTasksCounts,
        searchTasks: api.searchTasks,
      },
    },
  },
}));

vi.mock("#lib/server/launchpad/session.js", () => ({
  getCurrentUserHeaders: api.getCurrentUserHeaders,
}));

const series = { distro: "ubuntu", series: "resolute" } as const;
const headers = { cookie: "lp_session=authenticated" };
const bugSearch = {
  ...series,
  page: 2,
  size: 10,
  sortKey: "importance",
  sortOrder: "descending",
  assignedTo: "qa-user",
  subscribedBy: "team-user",
  tag: "apport-bug",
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

function decodeResponse(data: unknown, options: unknown) {
  const { decode } = options as { decode: (value: unknown) => unknown };
  return { data: decode(data) };
}

beforeEach(() => {
  api.searchTasksCounts.mockReset().mockResolvedValue({ data: taskCounts });
  api.searchTasks.mockReset();
  api.getCurrentUserHeaders.mockReset().mockReturnValue(headers);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("series bug queries load authenticated counts and results", () => {
  it("maps aggregate totals for the series bug summary", async () => {
    const responseCounts = {
      ...taskCounts,
      total: 1,
      by_status: { ...taskCounts.by_status, INCOMPLETE: 1 },
    };
    api.searchTasksCounts
      .mockResolvedValueOnce({ data: taskCounts })
      .mockResolvedValueOnce({ data: responseCounts });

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
    expect(api.searchTasksCounts).toHaveBeenNthCalledWith(
      1,
      { path: { distribution: "ubuntu", series: "resolute" } },
      { decode: expect.any(Function) },
    );
    expect(api.searchTasksCounts).toHaveBeenNthCalledWith(
      2,
      {
        path: { distribution: "ubuntu", series: "resolute" },
        query: { status: "Incomplete (with response)" },
      },
      { decode: expect.any(Function) },
    );
    expect(api.searchTasks).not.toHaveBeenCalled();
  });

  it("applies supported filters and returns the selected newest-first page", async () => {
    const task = {
      bug_link: "https://api.launchpad.net/devel/bugs/101",
      web_link: "https://bugs.launchpad.net/ubuntu/resolute/+bug/101",
      title: "Bug title",
      bug_target_display_name: "package in Ubuntu Resolute",
      importance: "Critical",
      status: "New",
    };
    api.searchTasks
      .mockImplementationOnce(async (_args, options) =>
        decodeResponse({ entries: [task] }, options),
      )
      .mockImplementationOnce(async (_args, options) =>
        decodeResponse(21, options),
      );

    await expect(getSeriesBugs(bugSearch)).resolves.toEqual({
      total: 21,
      page: 2,
      size: 10,
      items: [
        {
          id: "101",
          href: task.web_link,
          title: task.title,
          affects: task.bug_target_display_name,
          importance: task.importance,
          status: task.status,
        },
      ],
    });
    expect(api.searchTasks).toHaveBeenNthCalledWith(
      1,
      {
        path: { distribution: "ubuntu", series: "resolute" },
        query: {
          assignee: launchpadUrl("~", "qa-user"),
          bug_subscriber: launchpadUrl("~", "team-user"),
          tags: "apport-bug",
          order_by: "-importance",
          "ws.start": 10,
          "ws.size": 10,
        },
      },
      { headers, decode: expect.any(Function) },
    );
    expect(api.searchTasks).toHaveBeenNthCalledWith(
      2,
      {
        path: { distribution: "ubuntu", series: "resolute" },
        query: {
          assignee: launchpadUrl("~", "qa-user"),
          bug_subscriber: launchpadUrl("~", "team-user"),
          tags: "apport-bug",
          "ws.show": "total_size",
        },
      },
      { headers, decode: expect.any(Function) },
    );
  });

  it("rejects malformed search task entries", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.searchTasks
      .mockImplementationOnce(async (_args, options) =>
        decodeResponse(
          {
            entries: [
              {
                bug_link: "https://api.launchpad.net/devel/bugs/101",
                web_link: "https://bugs.launchpad.net/ubuntu/+bug/101",
                title: "Bug title",
                bug_target_display_name: "package in Ubuntu Resolute",
                importance: "Critical",
                status: "Not a Launchpad status",
              },
            ],
          },
          options,
        ),
      )
      .mockImplementationOnce(async (_args, options) =>
        decodeResponse(0, options),
      );

    await expect(getSeriesBugs(bugSearch)).rejects.toMatchObject({
      status: 503,
    });
  });
});
