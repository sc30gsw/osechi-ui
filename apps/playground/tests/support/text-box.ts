import type { Locator } from "playwright";

/** The part of a still that is the drawn text of an element, where its box is as wide as the page. */
export function textOf(target: Locator) {
  return {
    count: () => target.count(),
    boundingBox: () =>
      target.evaluate((element) => {
        const text = document.createRange();
        text.selectNodeContents(element);
        const { x, y, width, height } = text.getBoundingClientRect();
        return { x, y, width, height };
      }),
  };
}
