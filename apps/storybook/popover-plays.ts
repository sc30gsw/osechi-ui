import { drawnUntil } from "../../packages/core/drawn-until.ts";
import { expect, isMockFunction } from "storybook/test";

export { drawnUntil };

export const isVisible = (element: HTMLElement): boolean =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

export async function drawnIn(element: HTMLElement): Promise<void> {
  await drawnUntil(() => isVisible(element), "the element is still not visible");
  await expect(element).toBeVisible();
}

export async function calledIn(handler: unknown, times = 1): Promise<void> {
  await drawnUntil(
    () => isMockFunction(handler) && handler.mock.calls.length >= times,
    `the handler has not been called ${times} times`,
  );
  await expect(handler).toHaveBeenCalledTimes(times);
}
