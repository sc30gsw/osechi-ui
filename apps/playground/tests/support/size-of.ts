import type { Locator } from "playwright";

export const toHundredths = (pixels: number) => Math.round(pixels * 100) / 100;

export async function sizeOf(element: Locator): Promise<{ width: number; height: number }> {
  const box = await element.boundingBox();
  if (box === null) throw new Error("the element takes no space on the page.");
  return { width: toHundredths(box.width), height: toHundredths(box.height) };
}
