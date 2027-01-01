import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Day, PickerControl } = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

type Pixel = readonly [red: number, green: number, blue: number];

function painted(...layers: readonly string[]): Pixel {
  const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  if (canvas === null) throw new Error("no canvas");
  for (const layer of layers) {
    canvas.fillStyle = layer;
    canvas.fillRect(0, 0, 1, 1);
  }
  const [red = 0, green = 0, blue = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

function luminance(pixel: Pixel): number {
  const [red = 0, green = 0, blue = 0] = pixel.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: Pixel, other: Pixel): number {
  const [low = 0, high = 0] = [luminance(one), luminance(other)].toSorted((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

const between: readonly (readonly [name: string, view: () => JSX.Element])[] = [
  ["Day", () => <Day date="2026-03-11" inRange />],
  ["Day of the weekend", () => <Day date="2026-03-14" inRange weekend />],
  ["Day outside the month", () => <Day date="2026-04-01" inRange outside />],
  ["PickerControl", () => <PickerControl inRange>March</PickerControl>],
];

const grounds = ["body", "surface", "overlay"] as const;

test.each(
  between.flatMap(([name, view]) => grounds.map((ground) => [name, ground, view] as const)),
)(
  "in the dark scheme a %s between the ends of a range stands out on the %s, and its text stays readable",
  (_, ground, view) => {
    const host = document.createElement("div");
    host.dataset["osechiColorScheme"] = "dark";
    host.style.backgroundColor = `var(--osechi-color-${ground})`;
    document.body.append(host);
    const dispose = render(view, host);
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    flush();
    const control = host.querySelector("button");
    if (control === null) throw new Error("no control");
    const page = getComputedStyle(host).backgroundColor;
    const { backgroundColor, color } = getComputedStyle(control);
    const fill = painted(page, backgroundColor);

    expect(contrast(fill, painted(page)), "the fill on the page").toBeGreaterThanOrEqual(1.4);
    expect(contrast(painted(color), fill), "the text on the fill").toBeGreaterThanOrEqual(4.5);
  },
);
