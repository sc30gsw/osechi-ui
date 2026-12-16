import { expect, test } from "vite-plus/test";
import { library } from "#/tests/built-library.ts";

const {
  alpha,
  colorsTuple,
  darken,
  getPrimaryShade,
  isLightColor,
  lighten,
  luminance,
  rgba,
  toRgba,
} = library;

test(
  "toRgba reads a percentage alpha in rgb, rgba and hsla alike",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    for (const percentage of ["50%", "50.5%", "0%"]) {
      const expected = { r: 255, g: 0, b: 0, a: Number.parseFloat(percentage) / 100 };
      expect(toRgba(`rgba(255, 0, 0, ${percentage})`)).toStrictEqual(expected);
      expect(toRgba(`rgb(255 0 0 / ${percentage})`)).toStrictEqual(expected);
      expect(toRgba(`hsla(0, 100%, 50%, ${percentage})`)).toStrictEqual(expected);
    }
  },
);

test(
  "toRgba reads four-digit hex colours with and without the hash, and hue decimals",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(toRgba("#f000")).toStrictEqual({ r: 255, g: 0, b: 0, a: 0 });
    expect(toRgba("#0f0f")).toStrictEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(toRgba("#1A28")).toStrictEqual({ r: 17, g: 170, b: 34, a: 136 / 255 });
    expect(toRgba("hsl(30.5, 100%, 50%)")).toStrictEqual({ r: 255, g: 130, b: 0, a: 1 });
    expect(toRgba("hsla(0, 0%, 50.5%, .25)")).toStrictEqual({ r: 129, g: 129, b: 129, a: 0.25 });
    expect(toRgba("hsl(.5, 100%, 50%)")).toStrictEqual({ r: 255, g: 2, b: 0, a: 1 });
    expect(toRgba("hsl(480, 100%, 50%)")).toStrictEqual({ r: 0, g: 255, b: 0, a: 1 });
  },
);

test(
  "rgba keeps the channels of a colour with an alpha of its own and alpha is rgba",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(rgba("96f2d7", 0.945)).toBe("rgba(150, 242, 215, 0.945)");
    expect(rgba("fff", 1)).toBe("rgba(255, 255, 255, 1)");
    expect(rgba("rgb(1, 23, 124)", 0.3)).toBe("rgba(1, 23, 124, 0.3)");
    expect(alpha).toBe(rgba);
  },
);

test(
  "darken and lighten give the reference's channels at 10 and 50 per cent",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(darken("rgb(245, 159, 0)", 0.1)).toBe("rgba(221, 143, 0, 1)");
    expect(darken("#12B886", 0.5)).toBe("rgba(9, 92, 67, 1)");
    expect(darken("hsl(210, 50.5%, 40%)", 0.1)).toBe("rgba(45, 92, 139, 1)");
    expect(lighten("rgb(46, 149, 11)", 0.5)).toBe("rgba(151, 202, 133, 1)");
    expect(lighten("#228BE6", 0.5)).toBe("rgba(145, 197, 243, 1)");
  },
);

test(
  "luminance and isLightColor read every colour syntax alike",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(luminance("#0ff").toFixed(2)).toBe("0.79");
    expect(luminance("#f0f").toFixed(2)).toBe("0.28");
    expect(luminance("#fff00000").toFixed(2)).toBe("0.84");
    expect(luminance("rgb(255, 255, 0)").toFixed(2)).toBe("0.93");
    expect(luminance("oklch(0% 100 0 0)").toFixed(2)).toBe("0.00");
    expect(isLightColor("#fff")).toBe(true);
    expect(isLightColor("#fff", 1)).toBe(false);
  },
);

test(
  "colorsTuple and getPrimaryShade answer for every scheme",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(colorsTuple("red")).toHaveLength(10);
    expect(getPrimaryShade({ primaryShade: { light: 2, dark: 9 } }, "auto")).toBe(2);
    expect(getPrimaryShade({ primaryShade: 10 as never }, "dark")).toBe(6);
  },
);

test(
  "toRgba and luminance read what the reference leaves as black or as zero",
  { tags: ["rule:colour-functions-reference"] },
  () => {
    expect(library.toRgba("hsl(120 100% 50% / 50%)")).toStrictEqual({ r: 0, g: 255, b: 0, a: 0.5 });
    expect(library.toRgba("rgb")).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(library.toRgba("rgb(-255 0 0)")).toStrictEqual({ r: 0, g: 0, b: 0, a: 1 });
    expect(library.luminance("oklch(0.9702 0 0)")).toBe(library.luminance("oklch(97.02% 0 0)"));
    expect(library.isLightColor("oklch(0.9702 0 0)")).toBe(true);
  },
);
