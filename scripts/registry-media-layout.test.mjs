import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";
import sharp from "sharp";

const registry = JSON.parse(
  await readFile(new URL("../registry.json", import.meta.url), "utf8"),
);
for (const item of registry.gallery) {
  test(`${item.id} marketing copy stays clear of the product screenshot`, async () => {
    for (const [variant, image] of Object.entries(item.images)) {
      const scale = variant === "preview" ? 0.5 : 1;
      const { data, info } = await sharp(
        new URL(`../${image.path}`, import.meta.url).pathname,
      )
        .extract({
          left: 848 * scale,
          top: 80 * scale,
          width: 64 * scale,
          height: 1440 * scale,
        })
        .raw()
        .toBuffer({ resolveWithObject: true });
      let count = 0;
      for (let offset = 0; offset < data.length; offset += info.channels) {
        if (Math.max(...data.subarray(offset, offset + 3)) > 100) count++;
      }
      expect(
        count,
        `${item.id}.${variant}: text must fit before the 64px screenshot gap`,
      ).toBe(0);
    }
  });
}
