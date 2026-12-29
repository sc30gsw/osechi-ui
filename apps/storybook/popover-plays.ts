import { drawnUntil } from "../../packages/core/drawn-until.ts";
import { expect } from "storybook/test";

export { drawnUntil };

export const isVisible = (element: HTMLElement): boolean =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

export async function drawnIn(element: HTMLElement): Promise<void> {
  await drawnUntil(() => isVisible(element), "the element is still not visible");
  await expect(element).toBeVisible();
}
