import { afterEach, describe, expect, it, vi } from "vitest";
import { isRejected, parse } from "../test/standard-schema.js";
import { variables } from "./env.js";

describe("Environment variables", () => {
  describe("MAIN_LAUNCHPAD_BASE_HOST", () => {
    const { schema } = variables.MAIN_LAUNCHPAD_BASE_HOST;

    it("is required when the app runs", () => {
      expect(isRejected(schema, undefined)).toBe(true);
    });

    it("rejects an empty string", () => {
      expect(isRejected(schema, "")).toBe(true);
    });

    it("accepts a configured URL", () => {
      const url = "https://launchpad.example:8443";
      expect(parse(schema, url)).toBe(url);
    });

    it("rejects an invalid URL", () => {
      expect(isRejected(schema, "not-a-url")).toBe(true);
    });
  });

  describe("MAIN_LAUNCHPAD_COOKIE_NAME", () => {
    const { schema } = variables.MAIN_LAUNCHPAD_COOKIE_NAME;

    it("is required when the app runs", () => {
      expect(isRejected(schema, undefined)).toBe(true);
    });

    it("rejects an empty string", () => {
      expect(isRejected(schema, "")).toBe(true);
    });

    it("accepts a configured cookie name", () => {
      expect(parse(schema, "launchpad_dev")).toBe("launchpad_dev");
    });
  });

  describe("MAIN_LAUNCHPAD_IP_ADDRESS", () => {
    const { schema } = variables.MAIN_LAUNCHPAD_IP_ADDRESS;

    it("remains undefined when unset", () => {
      expect(parse(schema, undefined)).toBeUndefined();
    });

    it("rejects an empty string", () => {
      expect(isRejected(schema, "")).toBe(true);
    });

    it("accepts a configured URL", () => {
      const url = "https://launchpad.example:8443";
      expect(parse(schema, url)).toBe(url);
    });

    it("rejects an invalid URL", () => {
      expect(isRejected(schema, "not-a-url")).toBe(true);
    });
  });

  describe("MAIN_LAUNCHPAD_SKIP_TLS_VERIFY", () => {
    const { schema } = variables.MAIN_LAUNCHPAD_SKIP_TLS_VERIFY;

    it("is required when the app runs", () => {
      expect(isRejected(schema, undefined)).toBe(true);
    });

    it("rejects an empty string", () => {
      expect(isRejected(schema, "")).toBe(true);
    });

    it.each([
      ["true", true],
      ["false", false],
    ] as const)("maps TLS setting %j to boolean %j", (value, expected) => {
      expect(parse(schema, value)).toBe(expected);
    });

    it.each(["TRUE", "False", "yes", "1", "0", " true "])(
      "rejects invalid TLS setting %j",
      (value) => {
        expect(isRejected(schema, value)).toBe(true);
      },
    );
  });

  describe("POSTGRESQL_DB_CONNECT_STRING", () => {
    const { schema } = variables.POSTGRESQL_DB_CONNECT_STRING;

    it("is required when the app runs", () => {
      expect(isRejected(schema, undefined)).toBe(true);
    });

    it("rejects an empty string", () => {
      expect(isRejected(schema, "")).toBe(true);
    });

    it("accepts a connection string", () => {
      const url = "postgresql://user:secret@db.internal:5432/launchpad_ui";
      expect(parse(schema, url)).toBe(url);
    });
  });

  describe("DATABASE_SSL_MODE", () => {
    const { schema } = variables.DATABASE_SSL_MODE;

    it("defaults to require when unset", () => {
      expect(parse(schema, undefined)).toBe("require");
    });

    it.each(["disable", "require"])("accepts %j", (value) => {
      expect(parse(schema, value)).toBe(value);
    });

    it.each(["", "verify-full", "prefer", "REQUIRE"])(
      "rejects unsupported mode %j",
      (value) => {
        expect(isRejected(schema, value)).toBe(true);
      },
    );
  });

  describe("TEST_OBSERVER_IMAGE_ARTIFACTS_URL", () => {
    const { schema } = variables.TEST_OBSERVER_IMAGE_ARTIFACTS_URL;

    it("is required when the app runs", () => {
      expect(isRejected(schema, undefined)).toBe(true);
    });

    it("rejects an empty string", () => {
      expect(isRejected(schema, "")).toBe(true);
    });

    it("accepts a configured URL", () => {
      const url = "https://tests-api.ubuntu.com/v1/artefacts?family=image";
      expect(parse(schema, url)).toBe(url);
    });

    it("rejects an invalid URL", () => {
      expect(isRejected(schema, "not-a-url")).toBe(true);
    });
  });

  describe("Allows building without the deployment's environment", () => {
    afterEach(() => {
      vi.doUnmock("$app/env");
      vi.resetModules();
    });

    it("accepts every value being unset during the build", async () => {
      vi.resetModules();
      vi.doMock("$app/env", () => ({ building: true }));
      const { variables: buildVariables } = await import("./env.js");

      for (const { schema } of Object.values(buildVariables)) {
        expect(isRejected(schema, undefined)).toBe(false);
      }
    });
  });
});
