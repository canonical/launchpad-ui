import { onTestFinished, vi } from "vitest";

type Env = typeof import("$app/env/private");

/**
 * Serve `$app/env/private` from `test/.env.test` with `overrides` on top.
 * Applies to modules imported afterwards, so import the module under test
 * dynamically after calling this.
 */
export function mockEnv(overrides: Partial<Env>): void {
  vi.resetModules();
  vi.doMock("$app/env/private", async (importOriginal) => ({
    ...(await importOriginal<Env>()),
    ...overrides,
  }));
  onTestFinished(() => {
    vi.doUnmock("$app/env/private");
    vi.resetModules();
  });
}
