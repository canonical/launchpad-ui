import { LaunchpadApiError } from "@canonical/launchpad-client";
import { error } from "@sveltejs/kit";
import * as v from "valibot";
import { distroSeriesSchema, paginationSchema } from "#lib/schemas/index.js";
import { launchpadClient } from "#lib/server/launchpad/client.js";
import { launchpadUrl } from "#lib/server/launchpad/launchpadUrl.js";
import { getCurrentUserHeaders } from "#lib/server/launchpad/session.js";
import { bugTaskCountsSchema } from "./api.schema.js";
import { BUG_IMPORTANCES, BUG_STATUSES } from "./constants.js";
import { query } from "$app/server";

const getSeriesBugsArgsSchema = v.intersect([
  distroSeriesSchema,
  paginationSchema,
  v.object({
    status: v.optional(v.picklist(BUG_STATUSES)),
    importance: v.optional(v.picklist(BUG_IMPORTANCES)),
    searchText: v.optional(v.pipe(v.string(), v.trim(), v.nonEmpty())),
    assignedToMe: v.boolean(),
    mySubscription: v.boolean(),
  }),
]);

export const getSeriesBugCounts = query(
  distroSeriesSchema,
  async ({ distro, series }) => {
    try {
      const counts = await fetchBugTaskCounts(distro, series);

      return {
        open: counts.total,
        critical: counts.by_importance.CRITICAL,
        inProgress: counts.by_status.INPROGRESS,
      };
    } catch (requestError) {
      handleBugRequestError(
        requestError,
        "Failed to load series bug counts",
        "Couldn't load bug counts from Launchpad. Try again shortly.",
      );
    }
  },
);

export const getSeriesBugSummaryCounts = query(
  distroSeriesSchema,
  async ({ distro, series }) => {
    try {
      const [counts, incompleteWithResponseCounts] = await Promise.all([
        fetchBugTaskCounts(distro, series),
        fetchBugTaskCounts(distro, series, "Incomplete (with response)"),
      ]);
      const incompleteWithResponse = incompleteWithResponseCounts.total;

      const { by_importance: importance, by_status: status } = counts;

      return {
        open: counts.total,
        critical: importance.CRITICAL,
        high: importance.HIGH,
        medium: importance.MEDIUM,
        low: importance.LOW,
        wishlist: importance.WISHLIST,
        unknown: importance.UNKNOWN,
        undecided: importance.UNDECIDED,
        new: status.NEW,
        confirmed: status.CONFIRMED,
        triaged: status.TRIAGED,
        inProgress: status.INPROGRESS,
        fixCommitted: status.FIXCOMMITTED,
        deferred: status.DEFERRED,
        incompleteWithResponse,
        incompleteWithoutResponse: status.INCOMPLETE - incompleteWithResponse,
      };
    } catch (requestError) {
      handleBugRequestError(
        requestError,
        "Failed to load series bug summary counts",
        "Couldn't load bug counts from Launchpad. Try again shortly.",
      );
    }
  },
);

export const getSeriesBugs = query(
  getSeriesBugsArgsSchema,
  async ({
    distro,
    series,
    page,
    size,
    status,
    importance,
    searchText,
    assignedToMe,
    mySubscription,
  }) => {
    try {
      const headers = getCurrentUserHeaders();
      const currentUser =
        assignedToMe || mySubscription
          ? await getCurrentUserName(headers)
          : undefined;
      const path = { distribution: distro, series };
      const filters = {
        ...(status ? { status } : {}),
        ...(importance ? { importance } : {}),
        ...(searchText ? { search_text: searchText } : {}),
        ...(assignedToMe && currentUser
          ? { assignee: launchpadUrl("~", currentUser) }
          : {}),
        ...(mySubscription && currentUser
          ? { bug_subscriber: launchpadUrl("~", currentUser) }
          : {}),
      };
      const [bugTasks, total] = await Promise.all([
        launchpadClient.distroSeries.series.searchTasks(
          {
            path,
            query: {
              ...filters,
              order_by: "-datecreated",
              "ws.start": (page - 1) * size,
              "ws.size": size,
            },
          },
          { headers },
        ),
        launchpadClient.distroSeries.series.searchTasks(
          { path, query: { ...filters, "ws.show": "total_size" } },
          { headers },
        ),
      ]);

      if (typeof bugTasks.data === "number" || typeof total.data !== "number") {
        throw new TypeError(
          "Launchpad returned an unexpected bug search result",
        );
      }

      return {
        total: total.data,
        page,
        size,
        items: bugTasks.data.entries.map((task) => ({
          id: task.bug_link?.split("/").at(-1) ?? "",
          href: task.web_link,
          title: task.title,
          affects: task.bug_target_display_name,
          importance: task.importance,
          status: task.status,
        })),
      };
    } catch (requestError) {
      if (
        requestError instanceof LaunchpadApiError &&
        requestError.status === 404
      ) {
        error(404, "Series not found");
      }
      console.error("Failed to load series bugs", requestError);
      error(503, "Couldn't load bugs from Launchpad. Try again shortly.");
    }
  },
);

async function getCurrentUserName(
  headers: ReturnType<typeof getCurrentUserHeaders>,
) {
  if (!headers) return undefined;
  const { data: currentUser } = await launchpadClient.person.me.get(
    {},
    { headers },
  );
  return currentUser.name;
}

async function fetchBugTaskCounts(
  distro: string,
  series: string,
  status?: string,
) {
  const { data } = await launchpadClient.distroSeries.series.searchTasksCounts(
    {
      path: { distribution: distro, series },
      ...(status ? { query: { status } } : {}),
    },
    {
      decode: (value) => v.parse(bugTaskCountsSchema, value),
    },
  );
  return data;
}

function handleBugRequestError(
  requestError: unknown,
  logMessage: string,
  errorMessage: string,
): never {
  if (
    requestError instanceof LaunchpadApiError &&
    requestError.status === 404
  ) {
    error(404, "Series not found");
  }
  console.error(logMessage, requestError);
  error(503, errorMessage);
}
