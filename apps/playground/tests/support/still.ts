import type { Locator } from "playwright";
import type { CaseStill } from "#/tests/support/case-still.ts";

export const still = (image: string, ...parts: readonly Locator[]): CaseStill => ({ image, parts });

export const toTheMiddle = (part: Locator) =>
  part.evaluate((node) => node.scrollIntoView({ block: "center" }));
