import type { BrowserCommand } from "vite-plus/test/node";

export type Target = {
  readonly width: number;
  readonly height: number;
  readonly isReached: boolean;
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
        return {
          width,
          height,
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
