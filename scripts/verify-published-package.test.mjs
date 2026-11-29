import { describe, expect, it, vi } from "vitest";
import { verifyPublishedPackage } from "./verify-published-package.mjs";

const manifest = {
  name: "@lapis-notes/lapis-plugin-beancount",
  version: "0.1.1",
};

function response(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function receipt(overrides = {}) {
  return {
    ...manifest,
    dist: {
      integrity: "sha512-published",
      attestations: {
        provenance: { predicateType: "https://slsa.dev/provenance/v1" },
      },
    },
    ...overrides,
  };
}

describe("published package verification", () => {
  it("waits for a newly published version to become visible", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(response(404))
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(200, receipt()));
    const sleep = vi.fn();

    await expect(
      verifyPublishedPackage({
        manifest,
        fetchImpl,
        attempts: 3,
        delayMs: 7,
        sleep,
      }),
    ).resolves.toMatchObject(manifest);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenNthCalledWith(1, 7);
  });

  it("fails closed on a visible receipt without provenance", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      response(200, receipt({ dist: { integrity: "sha512-published" } })),
    );

    await expect(
      verifyPublishedPackage({ manifest, fetchImpl }),
    ).rejects.toThrow("Published metadata mismatch");
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("bounds retries when the version never appears", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response(404));
    const sleep = vi.fn();

    await expect(
      verifyPublishedPackage({
        manifest,
        fetchImpl,
        attempts: 3,
        delayMs: 0,
        sleep,
      }),
    ).rejects.toThrow("after 3 attempt(s): HTTP 404");
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });
});
