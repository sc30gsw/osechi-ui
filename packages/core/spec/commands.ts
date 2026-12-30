import type { BrowserCommand } from "vite-plus/test/node";
import { type Target, targetsOnATouchScreen } from "#/spec/touch-targets.ts";

type Look = {
  readonly background: string;
  readonly color: string;
  readonly opacity: string;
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
    targetsOnATouchScreen: (html: string, pressable: string) => Promise<readonly Target[]>;
    releasePress: () => Promise<void>;
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
    emulateForcedColors: (force: boolean) => Promise<void>;
    emulateColorScheme: (scheme: "light" | "dark" | null) => Promise<void>;
    looksOnATouchScreen: (html: string, drawn: string, pressable: string) => Promise<TouchLooks>;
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

const emulateForcedColors: BrowserCommand<[force: boolean]> = async ({ page }, force) => {
  await page.emulateMedia({ forcedColors: force ? "active" : null });
};

const emulateColorScheme: BrowserCommand<[scheme: "light" | "dark" | null]> = async (
  { page },
  scheme,
) => {
  await page.emulateMedia({ colorScheme: scheme });
};

const looksOnATouchScreen: BrowserCommand<
  [html: string, drawn: string, pressable: string]
> = async ({ context }, html, drawn, pressable): Promise<TouchLooks> => {
  const touchScreen = await context.browser()?.newContext({
    hasTouch: true,
    reducedMotion: "reduce",
  });
  if (touchScreen === undefined) throw new Error("The browser of this test is gone.");
  try {
    const page = await touchScreen.newPage();
    await page.setContent(html);
    const target = page.locator(pressable);
    const look = async (): Promise<Look> => ({
      ...(await page.locator(drawn).evaluate((element) => {
        const { backgroundColor, color, opacity } = getComputedStyle(element);
        return { background: backgroundColor, color, opacity };
      })),
      isHovered: await target.evaluate((element) => element.matches(":hover")),
    });
    const atRest = await look();
    await target.hover();
    const hovered = await look();
    await page.mouse.down();
    return { atRest, hovered, pressed: await look() };
  } finally {
    await touchScreen.close();
  }
};

export const specCommands = {
  pressOn,
  targetsOnATouchScreen,
  releasePress,
  emulateReducedMotion,
  emulateForcedColors,
  emulateColorScheme,
  looksOnATouchScreen,
};
