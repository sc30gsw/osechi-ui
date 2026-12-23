import type { Locator } from "playwright";

export function moving(element: Locator): Promise<boolean> {
  return element.evaluate((node) => node.getAnimations({ subtree: true }).length > 0);
}
