import type { BrowserCommand, BrowserCommandContext } from "vite-plus/test/node";

type Place = { readonly x: number; readonly y: number };

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    takePointerAway: () => Promise<void>;
    holdPointerAt: (place: Place) => Promise<void>;
    releasePointerAt: (place: Place) => Promise<void>;
  }
}

async function movePointerTo({ page, iframe }: BrowserCommandContext, { x, y }: Place) {
  const frame = await iframe.owner().boundingBox();
  if (frame === null) throw new Error("the frame that holds the test is not on the page.");
  await page.mouse.move(frame.x + x, frame.y + y);
}

const takePointerAway: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.move(-1, -1);
};

const holdPointerAt: BrowserCommand<[Place]> = async (context, place) => {
  await movePointerTo(context, place);
  await context.page.mouse.down();
};

const releasePointerAt: BrowserCommand<[Place]> = async (context, place) => {
  await movePointerTo(context, place);
  await context.page.mouse.up();
};

export const pointerCommands = { takePointerAway, holdPointerAt, releasePointerAt };
