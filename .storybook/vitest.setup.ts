import { afterAll, afterEach } from "vitest";
import { installFatalStorybookRuntimeWarningGuard } from "./runtime-warnings";

const guard = installFatalStorybookRuntimeWarningGuard();
afterEach(() => guard.assertClean());
afterAll(() => {
  try {
    guard.assertClean();
  } finally {
    guard.dispose();
  }
});
