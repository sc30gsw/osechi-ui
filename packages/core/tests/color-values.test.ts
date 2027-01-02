import { expect, test } from "vite-plus/test";
import { type ColorFormat, convertHsvaTo, isColorValid, parseColor } from "#/dist/index.js";

const written: Readonly<Record<ColorFormat, string>> = {
  hex: "#336699",
  hexa: "#33669980",
  rgb: "rgb(51, 102, 153)",
  rgba: "rgba(51, 102, 153, 0.5)",
  hsl: "hsl(210, 50%, 40%)",
  hsla: "hsla(210, 50%, 40%, 0.5)",
};

test("convertHsvaTo writes one colour in each format", () => {
  const color = { h: 210, s: 66.667, v: 60, a: 0.5 };
  const formats = Object.keys(written) as ColorFormat[];
  expect(
    Object.fromEntries(formats.map((format) => [format, convertHsvaTo(format, color)])),
  ).toEqual(written);
});

test("a colour reads as its hue, saturation, brightness and opacity", () => {
  expect(parseColor("#336699")).toEqual({ h: 210, s: 66.667, v: 60, a: 1 });
  expect(parseColor("rgba(51, 102, 153, 0.5)")).toEqual({ h: 210, s: 66.667, v: 60, a: 0.5 });
  expect(parseColor("hsl(120, 100%, 50%)")).toEqual({ h: 120, s: 100, v: 100, a: 1 });
  expect(parseColor("transparent").a).toBe(0);
  expect(parseColor("TRANSPARENT").a).toBe(0);
  expect(parseColor("hsl(240, 0%, 50%)").h).toBe(240);
  expect(parseColor("hsl(-90, 0%, 50%)").h).toBe(270);
  expect(parseColor("#808080").h).toBe(0);
  expect(parseColor("nothing")).toEqual({ h: 0, s: 0, v: 0, a: 1 });
});

test("every channel of a hex colour survives the way there and back", () => {
  const channels = [0, 1, 51, 127, 128, 200, 254, 255];
  const pair = (channel: number) => channel.toString(16).padStart(2, "0");
  for (const red of channels)
    for (const green of channels)
      for (const blue of channels) {
        const color = `#${pair(red)}${pair(green)}${pair(blue)}`;
        expect(convertHsvaTo("hex", parseColor(color))).toBe(color);
      }
});

test("isColorValid tells a colour from any other text", () => {
  expect(["#fff", "#336699", "rgb(1, 2, 3)", "transparent"].map(isColorValid)).toEqual([
    true,
    true,
    true,
    true,
  ]);
  expect(["", "#ff", "nothing", "var(--ink)"].map(isColorValid)).toEqual([
    false,
    false,
    false,
    false,
  ]);
});
