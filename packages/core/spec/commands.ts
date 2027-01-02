import type { BrowserCommand } from "vite-plus/test/node";
import { type Target, targetsOnATouchScreen } from "#/spec/touch-targets.ts";

type Look = {
  readonly animationPlayState: string;
  readonly background: string;
  readonly color: string;
  readonly opacity: string;
  readonly transform: string;
  readonly height: number;
  readonly isHovered: boolean;
};

type TouchLooks = {
  readonly atRest: Look;
  readonly hovered: Look;
  readonly pressed: Look;
};

type PressArea = { readonly width: number; readonly height: number };

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    pressOn: (selector: string) => Promise<void>;
    targetsOnATouchScreen: (html: string, pressable: string) => Promise<readonly Target[]>;
    holdNearTheEdge: (selector: string) => Promise<void>;
    releasePress: () => Promise<void>;
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
    emulateForcedColors: (force: boolean) => Promise<void>;
    emulateColorScheme: (scheme: "light" | "dark" | null) => Promise<void>;
    looksOnATouchScreen: (html: string, drawn: string, pressable: string) => Promise<TouchLooks>;
    pressAreaOnATouchScreen: (html: string, pressable: string) => Promise<PressArea>;
  }
}

const pressOn: BrowserCommand<[selector: string]> = async ({ iframe, page }, selector) => {
  await iframe.locator(selector).hover();
  await page.mouse.down();
};

const holdNearTheEdge: BrowserCommand<[selector: string]> = async ({ iframe, page }, selector) => {
  const element = iframe.locator(selector);
  const settled = () =>
    element.evaluate(async (moving) => {
      await Promise.all(moving.getAnimations().map(({ finished }) => finished));
    });
  await element.hover();
  await settled();
  const box = await element.boundingBox();
  if (box === null) throw new Error(`Nothing is drawn for ${selector}.`);
  await page.mouse.move(box.x + 1, box.y + box.height / 2);
  await page.mouse.down();
  await settled();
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

type TestedBrowser = Parameters<BrowserCommand<[]>>[0]["context"];

async function onATouchScreen<Seen>(
  context: TestedBrowser,
  html: string,
  look: (page: Awaited<ReturnType<TestedBrowser["newPage"]>>) => Promise<Seen>,
): Promise<Seen> {
  const touchScreen = await context.browser()?.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  if (touchScreen === undefined) throw new Error("The browser of this test is gone.");
  try {
    const page = await touchScreen.newPage();
    await page.setContent(html);
    return await look(page);
  } finally {
    await touchScreen.close();
  }
}

const looksOnATouchScreen: BrowserCommand<[html: string, drawn: string, pressable: string]> = (
  { context },
  html,
  drawn,
  pressable,
): Promise<TouchLooks> =>
  onATouchScreen(context, html, async (page) => {
    const target = page.locator(pressable);
    const look = async (): Promise<Look> => ({
      ...(await page.locator(drawn).evaluate((element) => {
        const { animationPlayState, backgroundColor, color, opacity, transform } =
          getComputedStyle(element);
        const height = element instanceof HTMLElement ? element.offsetHeight : 0;
        return {
          animationPlayState,
          background: backgroundColor,
          color,
          opacity,
          transform,
          height,
        };
      })),
      isHovered: await target.evaluate((element) => element.matches(":hover")),
    });
    const atRest = await look();
    await target.hover();
    const hovered = await look();
    await page.mouse.down();
    return { atRest, hovered, pressed: await look() };
  });

const pressAreaOnATouchScreen: BrowserCommand<[html: string, pressable: string]> = (
  { context },
  html,
  pressable,
) =>
  onATouchScreen(context, html, (page) =>
    page
      .locator(pressable)
      .first()
      .evaluate((element) => {
        element.scrollIntoView({ block: "center" });
        const { x, y, width, height } = element.getBoundingClientRect();
        const middle = { x: x + width / 2, y: y + height / 2 };
        const reach = (byX: number, byY: number): number => {
          for (let step = 1; ; step += 1) {
            const there = document.elementFromPoint(middle.x + byX * step, middle.y + byY * step);
            if (!element.contains(there)) return step - 1;
          }
        };
        return {
          width: reach(-1, 0) + 1 + reach(1, 0),
          height: reach(0, -1) + 1 + reach(0, 1),
        };
      }),
  );

export const specCommands = {
  pressOn,
  holdNearTheEdge,
  targetsOnATouchScreen,
  releasePress,
  emulateReducedMotion,
  emulateForcedColors,
  emulateColorScheme,
  looksOnATouchScreen,
  pressAreaOnATouchScreen,
};
