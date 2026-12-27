import type { BrowserCommand } from "vite-plus/test/node";

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    takePointerAway: () => Promise<void>;
  }
}

const takePointerAway: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.move(-1, -1);
};

export const pointerCommands = { takePointerAway };
