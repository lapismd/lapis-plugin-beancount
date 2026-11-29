import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const retryableStatuses = new Set([404, 408, 425, 429, 500, 502, 503, 504]);

export async function verifyPublishedPackage({
  manifest,
  fetchImpl = fetch,
  attempts = 12,
  delayMs = 5_000,
  sleep = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
} = {}) {
  const source =
    manifest ??
    JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    );
  const coordinate = `${source.name}@${source.version}`;
  const endpoint = `https://registry.npmjs.org/${encodeURIComponent(source.name)}/${source.version}`;

  if (!Number.isInteger(attempts) || attempts < 1)
    throw new Error("Registry verification attempts must be a positive integer");

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const url = new URL(endpoint);
    url.searchParams.set("verify", String(attempt));
    const response = await fetchImpl(url, {
      headers: { "Cache-Control": "no-cache" },
    });

    if (response.ok) {
      const published = await response.json();
      if (
        published.name !== source.name ||
        published.version !== source.version ||
        !/^sha512-/.test(published.dist?.integrity ?? "") ||
        !published.dist?.attestations?.provenance
      ) {
        throw new Error(`Published metadata mismatch for ${source.name}`);
      }
      console.log(`Verified ${coordinate}`);
      return published;
    }

    if (!retryableStatuses.has(response.status) || attempt === attempts) {
      throw new Error(
        `${coordinate} is not published after ${attempt} attempt(s): HTTP ${response.status}`,
      );
    }

    console.warn(
      `${coordinate} is not visible yet (HTTP ${response.status}); retrying ${attempt + 1}/${attempts}`,
    );
    await sleep(delayMs);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await verifyPublishedPackage();
}
