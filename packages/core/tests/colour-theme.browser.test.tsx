import { createComponent, render } from "@solidjs/web";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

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

type Probe = { theme: unknown; scheme: "light" | "dark"; props?: Record<string, unknown> };

function painted({ theme, scheme, props = {} }: Probe, property: string): string {
  const host = document.createElement("div");
  host.id = "themed";
  const island = document.createElement("div");
  island.setAttribute("data-osechi-color-scheme", scheme);
  host.append(island);
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.OsechiProvider, {
        theme: theme as Library.OsechiTheme,
        cssVariablesSelector: "#themed",
        get children() {
          return createComponent(library.Button, { ...props, children: "Save" });
        },
      }),
    island,
  );
  const value = getComputedStyle(island.querySelector("button") ?? island).getPropertyValue(
    property,
  );
  dispose();
  host.remove();
  return value;
}

const background = "background-color";

test("a theme's primaryShade pair paints the filled Button in the nearest scheme's shade, as the shade given as color does", () => {
  const theme = { primaryShade: { light: 8, dark: 3 } };
  for (const [scheme, shade] of [
    ["light", "8"],
    ["dark", "3"],
  ] as const) {
    expect(painted({ theme, scheme }, background), scheme).toBe(
      painted({ theme: {}, scheme, props: { color: `blue.${shade}` } }, background),
    );
  }
});

test("a primaryShade that is no shade from 0 to 9, or a pair that lacks a scheme, writes nothing and leaves shade 6", () => {
  for (const primaryShade of [10, -1, 6.5, "8", { light: 8 }, null, [8, 8]]) {
    expect(painted({ theme: { primaryShade }, scheme: "light" }, background)).toBe(
      painted({ theme: {}, scheme: "light" }, background),
    );
  }
});

test("autoContrast={false} makes the text on a filled Button white, under a theme's primaryShade too", () => {
  for (const theme of [{}, { primaryShade: 2 }]) {
    expect(painted({ theme, scheme: "light", props: { autoContrast: false } }, "color")).toBe(
      "rgb(255, 255, 255)",
    );
  }
});

test("a theme's primaryShade paints the background and hover of a Button given autoContrast={false} as it does one without", () => {
  const theme = { primaryShade: 8 };
  for (const property of [background, "--osechic-shade-filled", "--osechic-shade-filled-hover"]) {
    expect(painted({ theme, scheme: "light", props: { autoContrast: false } }, property)).toBe(
      painted({ theme, scheme: "light" }, property),
    );
  }
});

test("a default gradient colour that would swallow the rest of the sheet leaves the theme's other rules in force", () => {
  for (const from of ["rgb(()", "rgb(0 /*)", "rgb(0 0 0)<"]) {
    expect(
      painted(
        { theme: { primaryShade: 8, defaultGradient: { from } }, scheme: "light" },
        background,
      ),
      from,
    ).toBe(painted({ theme: { primaryShade: 8 }, scheme: "light" }, background));
  }
});

test("the text on a filled Button given a transparent or half-transparent colour is opaque", () => {
  for (const color of ["transparent", "rgb(0 0 0 / 0.2)", "#00000033"]) {
    for (const scheme of ["light", "dark"] as const) {
      const text = painted({ theme: {}, scheme, props: { color } }, "color");
      expect(text, `${color} in ${scheme}`).not.toMatch(/\/\s*0(\.\d+)?\)$/);
      expect(text, `${color} in ${scheme}`).not.toBe("rgba(0, 0, 0, 0)");
    }
  }
});

test("a gradient with a colour that is none, or an angle that is no number, keeps the theme's value for it", () => {
  const theme = { defaultGradient: { from: "red", to: "lime", deg: 90 } };
  const given = painted(
    {
      theme,
      scheme: "light",
      props: { variant: "gradient", gradient: { from: "bleu", deg: "x" } },
    },
    "background-image",
  );
  expect(given).toBe(
    painted({ theme, scheme: "light", props: { variant: "gradient" } }, "background-image"),
  );
  expect(given).toMatch(/^linear-gradient\(90deg, /);
});
