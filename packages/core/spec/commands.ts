import type { BrowserCommand } from "vite-plus/test/node";

type Look = {
  readonly background: string;
  readonly color: string;
  readonly opacity: string;
  readonly transform: string;
  readonly isHovered: boolean;
};

type TouchLooks = {
  readonly atRest: Look;
  readonly hovered: Look;
  readonly pressed: Look;
};

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    pressOn: (selector: string) => Promise<void>;
    releasePress: () => Promise<void>;
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
    emulateForcedColors: (forced: boolean) => Promise<void>;
    emulateColorScheme: (scheme: "light" | "dark" | null) => Promise<void>;
    looksOnATouchScreen: (html: string, selector: string) => Promise<TouchLooks>;
  }
}

const pressOn: BrowserCommand<[selector: string]> = async ({ iframe, page }, selector) => {
  await iframe.locator(selector).hover();
  await page.mouse.down();
};

const releasePress: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.up();
};

const emulateReducedMotion: BrowserCommand<[reduce: boolean]> = async ({ page }, reduce) => {
  await page.emulateMedia({ reducedMotion: reduce ? "reduce" : null });
};

const emulateForcedColors: BrowserCommand<[forced: boolean]> = async ({ page }, forced) => {
  await page.emulateMedia({ forcedColors: forced ? "active" : null });
};

const emulateColorScheme: BrowserCommand<[scheme: "light" | "dark" | null]> = async (
  { page },
  scheme,
) => {
  await page.emulateMedia({ colorScheme: scheme });
};

const looksOnATouchScreen: BrowserCommand<[html: string, selector: string]> = async (
  { context },
  html,
  selector,
): Promise<TouchLooks> => {
  const touchScreen = await context.browser()?.newContext({
    hasTouch: true,
    reducedMotion: "reduce",
  });
  if (touchScreen === undefined) throw new Error("The browser of this test is gone.");
  try {
    const page = await touchScreen.newPage();
    await page.setContent(html);
    const part = page.locator(selector);
    const look = () =>
      part.evaluate((element): Look => {
        const { backgroundColor, color, opacity, transform } = getComputedStyle(element);
        return {
          background: backgroundColor,
          color,
          opacity,
          transform,
          isHovered: element.matches(":hover"),
        };
      });
    const atRest = await look();
    await part.hover();
    const hovered = await look();
    await page.mouse.down();
    return { atRest, hovered, pressed: await look() };
  } finally {
    await touchScreen.close();
  }
};

export const specCommands = {
  pressOn,
  releasePress,
  emulateReducedMotion,
  emulateForcedColors,
  emulateColorScheme,
  looksOnATouchScreen,
};
