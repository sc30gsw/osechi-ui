import { expect, waitFor } from "storybook/test";

export const cropperPhoto =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20480%20320%22%20width%3D%22480%22%20height%3D%22320%22%3E%3Crect%20width%3D%22480%22%20height%3D%22320%22%20fill%3D%22%23c5f6fa%22%2F%3E%3Ccircle%20cx%3D%22390%22%20cy%3D%2270%22%20r%3D%2234%22%20fill%3D%22%23ffd8a8%22%2F%3E%3Cpath%20d%3D%22M0%20230%20120%2090%20230%20210%20310%20130%20480%20260V320H0Z%22%20fill%3D%22%235c7cfa%22%2F%3E%3Cpath%20d%3D%22M0%20250Q240%20200%20480%20250V320H0Z%22%20fill%3D%22%2369db7c%22%2F%3E%3Cpath%20d%3D%22M160%20200%20230%20150%20300%20200Z%22%20fill%3D%22%23862e9c%22%2F%3E%3Cpath%20d%3D%22M175%20200h110v70H175z%22%20fill%3D%22%23fff4e6%22%2F%3E%3Cpath%20d%3D%22M215%20225h30v45h-30z%22%20fill%3D%22%23862e9c%22%2F%3E%3C%2Fsvg%3E";

const partOf = (canvasElement: HTMLElement, selector: string): HTMLElement => {
  const found = canvasElement.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`the cropper has no ${selector}`);
  return found;
};

const windowOf = (canvasElement: HTMLElement) => partOf(canvasElement, "[data-shape]");

export const viewportOf = (canvasElement: HTMLElement) => partOf(canvasElement, '[role="group"]');

export const imageOf = (canvasElement: HTMLElement) => partOf(canvasElement, "img");

export async function windowShown(canvasElement: HTMLElement): Promise<HTMLElement> {
  const shown = windowOf(canvasElement);
  await waitFor(() => expect(shown).toBeVisible());
  return shown;
}

const matrixOf = (canvasElement: HTMLElement) =>
  new DOMMatrix(getComputedStyle(imageOf(canvasElement)).transform);

export function shapeOf(canvasElement: HTMLElement): number[] {
  const { a, b, c, d } = matrixOf(canvasElement);
  return [a, b, c, d].map((value) => Math.round(value * 100) / 100 + 0);
}

export function placeOf(canvasElement: HTMLElement): number[] {
  const { e, f } = matrixOf(canvasElement);
  return [e, f].map((value) => Math.round(value * 100) / 100 + 0);
}
