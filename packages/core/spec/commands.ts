import type { BrowserCommand } from "vite-plus/test/node";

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

type Target = {
  readonly width: number;
  readonly height: number;
  readonly isReached: boolean;
};

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    pressOn: (selector: string) => Promise<void>;
    releasePress: () => Promise<void>;
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
    emulateForcedColors: (force: boolean) => Promise<void>;
    emulateColorScheme: (scheme: "light" | "dark" | null) => Promise<void>;
    looksOnATouchScreen: (html: string, drawn: string, pressable: string) => Promise<TouchLooks>;
    targetsOnATouchScreen: (html: string, pressable: string) => Promise<readonly Target[]>;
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

type CommandContext = Parameters<BrowserCommand<[]>>[0];
type Page = CommandContext["page"];

async function onATouchScreen<Read>(
  { context }: CommandContext,
  html: string,
  read: (page: Page) => Promise<Read>,
): Promise<Read> {
  const touchScreen = await context.browser()?.newContext({
    hasTouch: true,
    reducedMotion: "reduce",
  });
  if (touchScreen === undefined) throw new Error("The browser of this test is gone.");
  try {
    const page = await touchScreen.newPage();
    await page.setContent(html);
    return await read(page);
  } finally {
    await touchScreen.close();
  }
}

const looksOnATouchScreen: BrowserCommand<[html: string, drawn: string, pressable: string]> = (
  context,
  html,
  drawn,
  pressable,
): Promise<TouchLooks> =>
  onATouchScreen(context, html, async (page) => {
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
  });

const targetsOnATouchScreen: BrowserCommand<[html: string, pressable: string]> = (
  context,
  html,
  pressable,
): Promise<readonly Target[]> =>
  onATouchScreen(context, html, (page) =>
    page.locator(pressable).evaluateAll((elements) =>
      elements.map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const points = [
          [width / 2, height / 2],
          [1, height / 2],
          [width - 1, height / 2],
          [width / 2, 1],
          [width / 2, height - 1],
        ];
        return {
          width,
          height,
          isReached: points.every(([x, y]) =>
            element.contains(document.elementFromPoint(left + x, top + y)),
          ),
        };
      }),
    ),
  );

export const specCommands = {
  pressOn,
  releasePress,
  emulateReducedMotion,
  emulateForcedColors,
  emulateColorScheme,
  looksOnATouchScreen,
  targetsOnATouchScreen,
};
