import { drawnUntil } from "../../packages/core/drawn-until.ts";
import { expect } from "storybook/test";

export async function drawnIn(element: HTMLElement): Promise<void> {
  await drawnUntil(
    () => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    "the element is still not visible",
  );
  await expect(element).toBeVisible();
}
