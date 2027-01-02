import type { BrowserCommand } from "vite-plus/test/node";

export type Target = {
  readonly width: number;
  readonly height: number;
  readonly isReached: boolean;
  readonly reach: { readonly width: number; readonly height: number };
};

export const targetsOnATouchScreen: BrowserCommand<[html: string, pressable: string]> = async (
  { context },
  html,
  pressable,
): Promise<readonly Target[]> => {
  const touchScreen = await context.browser()?.newContext({ hasTouch: true });
  if (touchScreen === undefined) throw new Error("The browser of this test is gone.");
  try {
    const page = await touchScreen.newPage();
    await page.setContent(html);
    return await page.locator(pressable).evaluateAll((elements) =>
      elements.map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const points = [
          [width / 2, height / 2],
          [1, height / 2],
          [width - 1, height / 2],
          [width / 2, 1],
          [width / 2, height - 1],
        ];
        const reachTowards = (x: number, y: number) => {
          let pixels = 0;
          while (
            element.contains(
              document.elementFromPoint(
                left + width / 2 + x * (pixels + 0.5),
                top + height / 2 + y * (pixels + 0.5),
              ),
            )
          )
            pixels += 1;
          return pixels;
        };
        return {
          width,
          height,
          reach: {
            width: reachTowards(-1, 0) + reachTowards(1, 0),
            height: reachTowards(0, -1) + reachTowards(0, 1),
          },
          isReached: points.every(([x, y]) =>
            element.contains(document.elementFromPoint(left + x, top + y)),
          ),
        };
      }),
    );
  } finally {
    await touchScreen.close();
  }
};
