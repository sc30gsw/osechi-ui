import type { Locator } from "playwright";
import type { CaseStill } from "#/tests/support/case-still.ts";

const atRest = (part: Locator) =>
  part.evaluate(async (node) => {
    const running = node.ownerDocument
      .getAnimations()
      .filter(({ effect }) => effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY);
    await Promise.allSettled(running.map(({ finished }) => finished));
  });

export const still = (image: string, ...parts: readonly Locator[]): CaseStill => ({
  image,
  parts: parts.map((part) => ({
    count: () => part.count(),
    async boundingBox() {
      await atRest(part);
      return part.boundingBox();
    },
  })),
});

export const toTheMiddle = (part: Locator) =>
  part.evaluate((node) => node.scrollIntoView({ block: "center" }));
