import type { Locator } from "playwright";

export function styleOf(part: Locator, property: string): Promise<string> {
  return part.evaluate(async (element, name) => {
    const ending = element
      .getAnimations()
      .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
    await Promise.allSettled(ending.map((animation) => animation.finished));
    return getComputedStyle(element).getPropertyValue(name);
  }, property);
}
