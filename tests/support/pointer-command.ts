import type { BrowserCommand } from "vite-plus/test/node";

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    releasePress: () => Promise<void>;
    takePointerAway: () => Promise<void>;
  }
}

const releasePress: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.up();
};

const takePointerAway: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.move(-1, -1);
};

export const pointerCommands = { releasePress, takePointerAway };
