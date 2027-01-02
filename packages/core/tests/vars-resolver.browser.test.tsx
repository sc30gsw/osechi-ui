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

const colors = [
  undefined,
  "red",
  "red.3",
  "gold",
  "#123456",
  "black",
  "brand",
  "monochrome",
  "bright",
];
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
  "its own white": { white: "#ffe0e0", black: "#201000" },
} as Record<string, Library.OsechiTheme>;

function inAGroupWithWideBorders(host: HTMLElement) {
  for (const property of ["--button-border-width", "--ai-border-width"]) {
    host.style.setProperty(property, "3px");
  }
}

const isALine = (value: string) => value.includes(" solid ");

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
  const { backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(probe);
  const color = inOneColorSpace(isLine ? borderTopColor : backgroundColor, probe);
  const shown = isLine ? `${borderTopWidth} ${color}` : color;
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
    inAGroupWithWideBorders(host);
    document.body.append(host);
    const given = colors.flatMap((color) =>
      variants.map((variant) => ({
        ...(color === undefined ? {} : { color }),
        ...(variant === undefined ? {} : { variant }),
      })),
    );
    const dispose = render(
      () => (
        <library.OsechiProvider theme={theme} cssVariablesSelector=".themed">
          {given.map((props) => (
            <div data-case>{drawnInItsParent(component, props)}</div>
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
        const isLine = isALine(value);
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
    const filledWithoutAColour = given.filter(
      (props, at) =>
        CSS.supports("color", props.color ?? "") &&
        props.variant === "filled" &&
        shown[at]?.length === 0,
    );
    expect(filledWithoutAColour).toEqual([]);
  },
);

const withAResolver = Object.entries(fixtures).filter(([name]) =>
  Object.hasOwn(Object(Reflect.get(library, name)), "varsResolver"),
);

function drawnInItsParent(name: string, props: object): JSX.Element {
  const part = (library as Record<string, unknown>)[name] as WithResolver;
  const { props: needed, carrier, carrierProps } = fixtures[name as keyof typeof fixtures];
  const draw = () => createComponent(part, { ...needed, ...props });
  return carrier === undefined
    ? draw()
    : createComponent(Reflect.get(library, carrier) as WithResolver, {
        ...carrierProps,
        get children() {
          return draw();
        },
      });
}

const isAColor = (value: string) => CSS.supports("color", value) || isALine(value);

test.runIf("computedStyleMap" in document.body).each(withAResolver)(
  "the varsResolver of %s leaves out no colour that its root writes: with the ones for red, a blue one is red",
  (name) => {
    const part = (library as Record<string, unknown>)[name] as WithResolver;
    const host = document.createElement("div");
    inAGroupWithWideBorders(host);
    document.body.append(host);
    const inRed = (variant: string | undefined) =>
      part.varsResolver({}, { color: "red", variant }, {})["root"];
    const dispose = render(
      () => (
        <library.OsechiProvider>
          {variants.map((variant) => (
            <>
              <div data-case>{drawnInItsParent(name, { color: "red", variant })}</div>
              <div data-case>
                {drawnInItsParent(name, {
                  color: "#123456",
                  variant,
                  vars: () => ({ root: inRed(variant) }),
                })}
              </div>
            </>
          ))}
        </library.OsechiProvider>
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
    });

    const colorsOf = (row: Element | undefined) => {
      const root = row?.querySelector<HTMLElement>(`.osechi-${name}-root`);
      if (root === null || root === undefined) throw new Error(`${name} drew no root`);
      const computed = getComputedStyle(root);
      return Object.fromEntries(
        [...root.computedStyleMap().keys()].flatMap((property) => {
          const value = computed.getPropertyValue(property);
          return property.startsWith("--") && !/^--(?:osechi|sx-)/.test(property) && isAColor(value)
            ? [[property, value]]
            : [];
        }),
      );
    };
    const rows = [...host.querySelectorAll("[data-case]")];
    for (const at of variants.keys()) {
      const red = colorsOf(rows[at * 2]);
      const repainted = colorsOf(rows[at * 2 + 1]);
      const left = Object.entries(red).filter(([property, value]) => {
        const isLine = isALine(value);
        return shownIn(host, value, isLine) !== shownIn(host, repainted[property] ?? "", isLine);
      });
      expect(left, variants[at]).toEqual([]);
    }
  },
);
