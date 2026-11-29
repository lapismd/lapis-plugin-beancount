import { describe, expect, it } from "vitest";
import { updateReleaseVersion } from "./version-package.mjs";

describe("version package", () => {
  it("keeps the canonical package and runtime version synchronized", () => {
    expect(
      updateReleaseVersion(
        "Release package and runtime manifest version: `0.1.0`.\n",
        "0.1.1",
      ),
    ).toBe("Release package and runtime manifest version: `0.1.1`.\n");
  });

  it("fails closed when the canonical declaration is absent", () => {
    expect(() => updateReleaseVersion("# Specification\n", "0.1.1")).toThrow(
      "Canonical release version declaration missing",
    );
  });
});
