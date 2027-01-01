import { type JSX, render } from "@solidjs/web";
import { createComponent } from "solid-js";
import { afterAll, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { fixtures } from "#/tests/fixtures.ts";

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

type Themed = Library.OsechiTheme;

type WithResolver = ((props: object) => JSX.Element) & {
  varsResolver: (
    theme: Themed,
    props: object,
    context: unknown,
  ) => Record<string, CustomProperties>;
};

type CustomProperties = Readonly<Record<string, string>>;

const painted = Object.entries(library as Record<string, unknown>).flatMap(([name, part]) => {
  const { varsResolver } = (typeof part === "function" ? part : {}) as Partial<WithResolver>;
  const root = varsResolver?.({}, { color: "red", variant: "filled" }, {})["root"] ?? {};
  return Object.values(root).some((value) => value.includes("-color-red-")) ? [name] : [];
});

const colors = [undefined, "red", "red.3", "gold", "#123456", "black", "brand", "monochrome"];
const variants = [
  undefined,
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
  "default",
  "dot",
  "rail",
];

const brand = library.colorsTuple("#7c3aed");

const themes = {
  none: {},
  "its own": {
    colors: { brand },
    primaryColor: "grape",
    primaryShade: { light: 4, dark: 9 },
    autoContrast: false,
    white: "#fffdf5",
  },
} as Record<string, Library.OsechiTheme>;

function inOneColorSpace(color: string, probe: HTMLElement): string {
  probe.style.backgroundColor = `color-mix(in oklab, ${color}, ${color})`;
  return getComputedStyle(probe).backgroundColor.replaceAll(/-?\d*\.\d+(?:e-\d+)?/g, (number) =>
    String(Math.abs(Math.round(Number(number) * 500)) / 500),
  );
}

function shownIn(element: HTMLElement, value: string, isLine: boolean): string {
  const probe = document.createElement("i");
  element.append(probe);
  probe.style.setProperty(isLine ? "border" : "background-color", value);
  const { backgroundColor, borderTopColor } = getComputedStyle(probe);
  const shown = inOneColorSpace(isLine ? borderTopColor : backgroundColor, probe);
  probe.remove();
  return shown;
}

const internalProperty = /--osechic-(?!in-(?:light|dark)\b)[\w-]+/;

const cases = Object.entries(themes).flatMap(([name, theme]) =>
  (["light", "dark"] as const).map((scheme) => ({ name, theme, scheme })),
);

test.each(painted.flatMap((component) => cases.map((given) => ({ component, ...given }))))(
  "the varsResolver of $component gives the colours that it paints, with the theme: $name, in the $scheme scheme",
  ({ component, theme, scheme }) => {
    const part = (library as Record<string, unknown>)[component] as WithResolver;
    const host = document.createElement("div");
    host.className = "themed";
    host.dataset["osechiColorScheme"] = scheme;
    document.body.append(host);
    const given = colors.flatMap((color) =>
      variants.map((variant) => ({
        ...(color === undefined ? {} : { color }),
        ...(variant === undefined ? {} : { variant }),
      })),
    );
    const { props: needed } = fixtures[component as keyof typeof fixtures];
    const dispose = render(
      () => (
        <library.OsechiProvider theme={theme} cssVariablesSelector=".themed">
          {given.map((props) => (
            <div data-case>{createComponent(part, { ...needed, ...props })}</div>
          ))}
        </library.OsechiProvider>
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
    });

    const shown = [...host.querySelectorAll<HTMLElement>("[data-case]")].map((row, at) => {
      const root = row.querySelector<HTMLElement>(`.osechi-${component}-root`);
      if (root === null) throw new Error(`${component} drew no root`);
      const resolved = part.varsResolver(theme, given[at] ?? {}, undefined)["root"] ?? {};
      expect(Object.values(resolved).filter((value) => internalProperty.test(value))).toEqual([]);
      return Object.entries(resolved).map(([property, value]) => {
        const isLine = value.startsWith("0.0625rem solid");
        return {
          given: given[at],
          property,
          drawn: shownIn(root, `var(${property}, #010203)`, isLine),
          resolved: shownIn(root, value, isLine),
        };
      });
    });
    expect(shown).toHaveLength(given.length);
    const different = shown.flat().filter(({ drawn, resolved }) => drawn !== resolved);
    expect(different.slice(0, 5)).toEqual([]);
    expect(shown.flat().length).toBeGreaterThan(given.length / 2);
  },
);
