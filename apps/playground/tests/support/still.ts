import type { Locator } from "playwright";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { settled } from "#/tests/support/settled.ts";

export const still = (image: string, ...parts: readonly Locator[]): CaseStill => ({
  image,
  parts: parts.map((part) => ({
    count: () => part.count(),
    async boundingBox() {
      await settled(part.page());
      return part.boundingBox();
    },
  })),
});

export const toTheMiddle = (part: Locator) =>
  part.evaluate((node) => node.scrollIntoView({ block: "center" }));
