import type { Locator, Page } from "playwright";

const toward = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] } as const;

const restsFor = 200;

/** Pulls `dialog` toward `side` with the mouse from its middle, and holds still before it lets go, so that the pull is no flick. */
export async function pullTo(
  page: Page,
  dialog: Locator,
  side: keyof typeof toward,
  distance: number,
): Promise<void> {
  const box = await dialog.boundingBox();
  if (box === null) throw new Error("The dialog is not shown, so there is nothing to pull.");
  const [x, y] = toward[side];
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + x * distance, from.y + y * distance, { steps: 8 });
  await page.waitForTimeout(restsFor);
  await page.mouse.up();
}
