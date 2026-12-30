import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterAll, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Button, Code, Mark, OsechiProvider, Progress, Text, virtualColor } =
  (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];

function mounted(scheme: Scheme, children: () => JSX.Element, theme: Library.OsechiTheme = {}) {
  const host = document.createElement("div");
  host.id = "themed";
  const island = document.createElement("div");
  island.setAttribute("data-osechi-color-scheme", scheme);
  host.append(island);
  document.body.append(host);
  const dispose = render(
    () => (
      <OsechiProvider theme={theme} cssVariablesSelector="#themed">
        {children()}
      </OsechiProvider>
    ),
    island,
  );
  flush();
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const drawn = island.querySelector<HTMLElement>("[data-drawn]");
  if (drawn === null) throw new Error("nothing carries data-drawn");
  return drawn;
}

function rgbaOf(colour: string): number[] {
  const canvas = new OffscreenCanvas(1, 1).getContext("2d");
  if (canvas === null) throw new Error("the browser gives no 2d canvas");
  canvas.fillStyle = colour;
  canvas.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return [r, g, b, Math.round((a / 255) * 100) / 100];
}

const paintOf = (element: Element) => {
  const { backgroundColor, color } = getComputedStyle(element);
  return { background: rgbaOf(backgroundColor), text: rgbaOf(color) };
};

const black = [0, 0, 0, 1];
const white = [255, 255, 255, 1];
const clear = [0, 0, 0, 0];
const strongest = { light: black, dark: white } as const;
const opposite = { light: white, dark: black } as const;
const tint = { light: [0, 0, 0, 0.08], dark: [255, 255, 255, 0.12] } as const;

const button = (props: Library.ButtonProps) => () => (
  <Button data-drawn {...props}>
    Save
  </Button>
);

for (const scheme of schemes) {
  test(`color="monochrome" paints black in the light scheme and white in the dark, with its contrast, in ${scheme}`, () => {
    const painted = (variant: Library.ButtonProps["variant"]) =>
      paintOf(mounted(scheme, button({ color: "monochrome", variant })));
    expect(painted("filled")).toEqual({
      background: strongest[scheme],
      text: opposite[scheme],
    });
    expect(painted("light")).toEqual({ background: tint[scheme], text: strongest[scheme] });
    for (const variant of ["outline", "subtle", "transparent"] as const) {
      expect(painted(variant)).toEqual({ background: clear, text: strongest[scheme] });
    }
  });

  test(`a theme paints monochrome as its primary colour, and a virtual colour points at it, in ${scheme}`, () => {
    const filled = { background: strongest[scheme], text: opposite[scheme] };
    expect(paintOf(mounted(scheme, button({}), { primaryColor: "monochrome" }))).toEqual(filled);
    const ink = virtualColor({ name: "ink", light: "monochrome", dark: "monochrome" });
    const props = { color: "ink" } as unknown as Library.ButtonProps;
    expect(paintOf(mounted(scheme, button(props), { colors: { ink } }))).toEqual(filled);
  });

  test(`monochrome follows the white and the black of the theme, in ${scheme}`, () => {
    const theme = { white: "rgb(250, 240, 230)", black: "rgb(10, 20, 30)" };
    const [soft, ink] = [
      [250, 240, 230, 1],
      [10, 20, 30, 1],
    ];
    expect(paintOf(mounted(scheme, button({ color: "monochrome" }), theme))).toEqual(
      scheme === "light" ? { background: ink, text: soft } : { background: soft, text: ink },
    );
  });

  test(`Mark, Code, Progress and the text props take monochrome, in ${scheme}`, () => {
    for (const Drawn of [Mark, Code]) {
      const drawn = mounted(scheme, () => (
        <Drawn data-drawn color="monochrome">
          Save
        </Drawn>
      ));
      expect(paintOf(drawn)).toEqual({ background: strongest[scheme], text: opposite[scheme] });
    }
    expect(
      paintOf(
        mounted(scheme, () => (
          <Text data-drawn c="monochrome">
            Save
          </Text>
        )),
      ).text,
    ).toEqual(strongest[scheme]);
    const progress = mounted(scheme, () => (
      <Progress data-drawn aria-label="Upload" value={40} color="monochrome" />
    ));
    const section = progress.querySelector(".osechi-Progress-section");
    expect(section && paintOf(section).background).toEqual(strongest[scheme]);
  });
}
