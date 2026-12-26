import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import { paletteNames } from "#/spec/fixtures.ts";
import type { OsechiColor } from "#/src/colors.ts";
import type * as Library from "#/src/index.ts";

const { Mark } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;

beforeAll(async () => {
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const shades = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "contrast"] as const;

const colors = [...paletteNames, "primary" as const].flatMap((palette) => [
  palette,
  ...shades.map((shade) => `${palette}.${shade}` as const),
]);

const channels = [0, 60, 120, 180, 255];

const translucentColors = channels.flatMap((red) =>
  channels.flatMap((green) =>
    channels.flatMap((blue) =>
      [20, 40, 50, 60, 80].map((alpha) => `rgb(${red} ${green} ${blue} / ${alpha}%)` as const),
    ),
  ),
);

function luminanceDrawer(): (layers: readonly string[]) => number {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("no canvas to draw on");
  return (layers) => {
    for (const layer of layers) {
      context.fillStyle = layer;
      context.fillRect(0, 0, 1, 1);
    }
    const [red = 0, green = 0, blue = 0] = [...context.getImageData(0, 0, 1, 1).data].map(
      (byte) => {
        const channel = byte / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      },
    );
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
}

test(
  "the text of a Mark is black or white and reaches 4.5:1 on the mark over the page, for every palette, alone and with each shade, and for translucent colours, in both schemes",
  { tags: ["rule:colour-token-written-light-dark"] },
  () => {
    const luminanceOf = luminanceDrawer();
    const container = document.body.appendChild(document.createElement("div"));
    container.style.backgroundColor = "var(--osechi-color-body)";
    const [color, setColor] = createSignal<OsechiColor>("yellow");
    const dispose = render(() => <Mark color={color()}>Text</Mark>, container);
    const mark = container.querySelector("mark");
    if (mark === null) throw new Error("no mark is on the page");
    const below: string[] = [];
    const backgrounds = new Set<string>();
    for (const scheme of ["light", "dark"]) {
      container.setAttribute("data-osechi-color-scheme", scheme);
      for (const each of [...colors, ...translucentColors]) {
        setColor(each);
        flush();
        const page = getComputedStyle(container).backgroundColor;
        const { backgroundColor, color: text } = getComputedStyle(mark);
        backgrounds.add(backgroundColor);
        const behind = luminanceOf([page, backgroundColor]);
        const drawn = luminanceOf([page, backgroundColor, text]);
        const ratio = (Math.max(behind, drawn) + 0.05) / (Math.min(behind, drawn) + 0.05);
        if (ratio < 4.5) below.push(`${each}, ${scheme}: ${ratio.toFixed(2)}`);
      }
    }
    dispose();
    container.remove();
    expect(backgrounds.size, "colours drawn").toBeGreaterThan(colors.length);
    expect(below).toEqual([]);
  },
);
