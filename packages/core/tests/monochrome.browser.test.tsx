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
const tint = { light: [225, 225, 225, 1], dark: [35, 35, 37, 1] } as const;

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
    const ink = virtualColor({ name: "ink", light: "monochrome", dark: "monochrome" });
    const leading = virtualColor({ name: "leading", light: "primary", dark: "primary" });
    const theme = { primaryColor: "monochrome", colors: { ink, leading } } as const;
    for (const color of ["primary", "ink", "leading"] as unknown as Library.OsechiColor[]) {
      for (const Drawn of [Mark, Code]) {
        const drawn = mounted(
          scheme,
          () => (
            <Drawn data-drawn color={color}>
              Save
            </Drawn>
          ),
          theme,
        );
        expect(paintOf(drawn)).toEqual({ background: strongest[scheme], text: opposite[scheme] });
      }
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

  test(`Code stays readable on every shade of monochrome, in ${scheme}`, () => {
    const code = (color: Library.OsechiColor) =>
      paintOf(
        mounted(scheme, () => (
          <Code data-drawn color={color}>
            Save
          </Code>
        )),
      ).text;
    for (const shade of [0, 1, 2] as const) {
      expect(code(`monochrome.${shade}`)).toEqual(strongest[scheme]);
    }
    for (const shade of [3, 6, 7, 9] as const) {
      expect(code(`monochrome.${shade}`)).toEqual(opposite[scheme]);
    }
    expect(code("monochrome.contrast")).toEqual(strongest[scheme]);
  });

  test(`a theme that names white and black keeps the tints and the hover of monochrome, in ${scheme}`, () => {
    const theme = { white: "#fff", black: "#000" };
    for (const shade of [0, 1, 2, 3, 6, 7, 9, "contrast"] as const) {
      const box = (given: Library.OsechiTheme) =>
        paintOf(
          mounted(
            scheme,
            () => (
              <Text data-drawn bg={`monochrome.${shade}`}>
                Save
              </Text>
            ),
            given,
          ),
        ).background;
      const [own, followed] = [box({}), box(theme)];
      for (const [at, channel] of own.entries()) {
        expect(Math.abs(channel - (followed[at] ?? -1))).toBeLessThanOrEqual(3);
      }
    }
  });

  test(`a filled part on a tint of monochrome keeps readable text, in ${scheme}`, () => {
    for (const shade of [0, 1, 2] as const) {
      expect(paintOf(mounted(scheme, button({ color: `monochrome.${shade}` }))).text).toEqual(
        strongest[scheme],
      );
    }
  });

  test(`a monochrome primary colour follows the white and the black of a provider inside, in ${scheme}`, () => {
    const inner = { white: "rgb(250, 240, 230)", black: "rgb(10, 20, 30)" };
    const drawn = mounted(
      scheme,
      () => (
        <OsechiProvider theme={inner} cssVariablesSelector="#inside">
          <div id="inside">{button({})()}</div>
        </OsechiProvider>
      ),
      { primaryColor: "monochrome" },
    );
    expect(paintOf(drawn).background).toEqual(
      scheme === "light" ? [10, 20, 30, 1] : [250, 240, 230, 1],
    );
  });

  test(`a provider inside that points a monochrome name elsewhere paints that at the primaryShade outside, in ${scheme}`, () => {
    const violets = [250, 240, 230, 220, 210, 200, 190, 180, 170, 160].map(
      (blue) => `rgb(90, 60, ${blue})`,
    ) as unknown as Library.OsechiColorsTuple;
    const over = (name: string, target: string) =>
      virtualColor({ name, light: target, dark: target } as Parameters<typeof virtualColor>[0]);
    const colors = { leading: over("leading", "primary"), gray: over("gray", "monochrome") };
    const outer = { primaryShade: 1, primaryColor: "monochrome", colors } as const;
    for (const [color, inner] of [
      ["leading", { primaryColor: "brand", colors: { brand: violets } }],
      ["gray", { colors: { gray: over("gray", "brand"), brand: violets } }],
      ["gray", { colors: { gray: violets } }],
      ["primary", { primaryColor: "brand", colors: { brand: violets } }],
      ["monochrome", { colors: { monochrome: violets } }],
    ] as unknown as [Library.OsechiColor, Library.OsechiTheme][]) {
      const drawn = mounted(
        scheme,
        () => (
          <OsechiProvider theme={inner} cssVariablesSelector="#inside">
            <div id="inside">{button({ color })()}</div>
          </OsechiProvider>
        ),
        outer,
      );
      expect(paintOf(drawn).background).toEqual([90, 60, 240, 1]);
    }
  });

  test(`a virtual colour over the primary follows the palette behind it into a provider inside, in ${scheme}`, () => {
    const shadesOf = (red: number) =>
      Array.from({ length: 10 }, (_, shade) => `rgb(${red}, 60, ${shade * 10})`);
    const over = (name: string, target: string) =>
      virtualColor({ name, light: target, dark: target } as Parameters<typeof virtualColor>[0]);
    const leading = over("leading", "primary");
    for (const [outer, inner] of [
      [{ colors: { blue: shadesOf(10), leading } }, { colors: { blue: shadesOf(90) } }],
      [
        {
          primaryColor: "ink",
          colors: { ink: over("ink", "brand"), brand: shadesOf(10), leading },
        },
        { colors: { brand: shadesOf(90) } },
      ],
    ] as unknown as [Library.OsechiTheme, Library.OsechiTheme][]) {
      const props = { color: "leading" } as unknown as Library.ButtonProps;
      const drawn = mounted(
        scheme,
        () => (
          <OsechiProvider theme={inner} cssVariablesSelector="#inside">
            <div id="inside">{button(props)()}</div>
          </OsechiProvider>
        ),
        outer,
      );
      expect(paintOf(drawn).background).toEqual([90, 60, 60, 1]);
    }
  });

  test(`a theme's primaryShade leaves monochrome solid, under its own name, as the primary and as a virtual colour, in ${scheme}`, () => {
    const filled = { background: strongest[scheme], text: opposite[scheme] };
    const ink = virtualColor({ name: "ink", light: "monochrome", dark: "monochrome" });
    const leading = virtualColor({ name: "leading", light: "primary", dark: "primary" });
    for (const primaryShade of [0, 1, 2, 5] as const) {
      const theme = {
        primaryShade,
        primaryColor: "ink",
        colors: { ink, leading },
      } as unknown as Library.OsechiTheme;
      for (const color of [
        "monochrome",
        "primary",
        "ink",
        "leading",
      ] as unknown as Library.OsechiColor[]) {
        expect(paintOf(mounted(scheme, button({ color }), theme))).toEqual(filled);
        const code = mounted(
          scheme,
          () => (
            <Code data-drawn color={color}>
              Save
            </Code>
          ),
          theme,
        );
        expect(paintOf(code)).toEqual(filled);
      }
      const drawn = mounted(scheme, button({ color: "monochrome" }), theme);
      expect(getComputedStyle(drawn).getPropertyValue("--osechi-color-primary-contrast")).toBe(
        getComputedStyle(drawn).getPropertyValue("--osechi-color-monochrome-contrast"),
      );
    }
  });
}
