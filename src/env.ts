import { defineEnvVars } from "@sveltejs/kit/env";
import * as v from "valibot";
import { building } from "$app/env";

const BUILD_PLACEHOLDER_URL = "https://build.invalid";

export const variables = defineEnvVars({
  MAIN_LAUNCHPAD_BASE_HOST: {
    schema: requiredAtRuntime(
      v.pipe(v.string(), v.url()),
      BUILD_PLACEHOLDER_URL,
    ),
    description: "Base host used to reach the main Launchpad service",
  },
  MAIN_LAUNCHPAD_COOKIE_NAME: {
    schema: requiredAtRuntime(
      v.pipe(v.string(), v.nonEmpty()),
      "build-placeholder",
    ),
    description: "Session cookie name used with the main Launchpad service",
  },
  MAIN_LAUNCHPAD_IP_ADDRESS: {
    schema: v.optional(v.pipe(v.string(), v.url())),
    description: "Optional IP address override for the main Launchpad service",
  },
  MAIN_LAUNCHPAD_SKIP_TLS_VERIFY: {
    schema: requiredAtRuntime(
      v.pipe(
        v.picklist(["true", "false"]),
        v.transform((value) => value === "true"),
      ),
      "false",
    ),
    description:
      "Skip TLS certificate verification when contacting the main Launchpad service",
  },
  POSTGRESQL_DB_CONNECT_STRING: {
    // TODO: Make required once the DBaaS is provisioned everywhere (https://warthogs.atlassian.net/browse/LP-5243)
    schema: v.optional(v.pipe(v.string(), v.nonEmpty())),
    description:
      "PostgreSQL connection string, injected by the charm's postgresql integration",
  },
  DATABASE_SSL_MODE: {
    schema: v.optional(v.picklist(["disable", "require"]), "require"),
    description:
      "PostgreSQL TLS mode: disable, or require (encrypt without verifying the certificate)",
  },
  TEST_OBSERVER_IMAGE_ARTIFACTS_URL: {
    schema: v.optional(v.pipe(v.string(), v.url())),
    description: "URL used to fetch Test Observer image artifacts",
  },
});

/**
 * The build analyses the app without the deployment's environment, so it gets a
 * placeholder that passes the schema. Values are only enforced when the app starts.
 *
 * Do not use with `static: true`: static values are resolved and inlined at build
 * time, so the placeholder would ship in the bundle.
 */
function requiredAtRuntime<TSchema extends v.GenericSchema<string, unknown>>(
  schema: TSchema,
  buildPlaceholder: v.InferInput<TSchema>,
) {
  return building ? v.optional(schema, buildPlaceholder) : schema;
}
