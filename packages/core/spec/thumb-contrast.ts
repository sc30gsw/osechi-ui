import { expect } from "vite-plus/test";

type Rgb = readonly [red: number, green: number, blue: number];

const levels = [0, 64, 128, 192, 255];
const everyColour: readonly Rgb[] = levels.flatMap((red) =>
  levels.flatMap((green) => levels.map((blue): Rgb => [red, green, blue])),
);

const linear = (channel: number) => {
  const share = channel / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
};

const luminanceOf = ([red, green, blue]: Rgb) =>
  0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

const contrastOf = (one: Rgb, other: Rgb) => {
  const [dark = 0, light = 0] = [luminanceOf(one), luminanceOf(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
};

const rgbaOf = (color: string) => {
  const [red = 0, green = 0, blue = 0, alpha = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return { rgb: [red, green, blue] as const, alpha };
};

/** Expects the edge of a thumb, a border with a line around it, to stand out over any colour behind it. */
export function expectSeenOverEveryColour(thumb: Element) {
  const { borderTopColor, boxShadow } = getComputedStyle(thumb);
  const border = rgbaOf(borderTopColor).rgb;
  const around = /^rgba?\([^)]*\)(?= 0px 0px 0px 1px)/.exec(boxShadow)?.[0];
  const line = rgbaOf(around ?? "rgba(0, 0, 0, 0)");
  const unseen = everyColour.filter((behind) => {
    const over = (at: 0 | 1 | 2) => line.rgb[at] * line.alpha + behind[at] * (1 - line.alpha);
    const drawn: Rgb = [over(0), over(1), over(2)];
    return Math.max(contrastOf(border, drawn), contrastOf(drawn, behind)) < 3;
  });
  expect(unseen, "the colours that hide the thumb").toEqual([]);
}
