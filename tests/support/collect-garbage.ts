import type { BrowserCommand } from "vite-plus/test/node";

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    collectGarbage: () => Promise<void>;
  }
}

const collectGarbage: BrowserCommand<[]> = async ({ page }) => {
  await page.requestGC();
};

export const memoryCommands = { collectGarbage };
