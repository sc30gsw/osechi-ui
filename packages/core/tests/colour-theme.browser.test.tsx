import { createComponent, render } from "@solidjs/web";
import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { brandShades as brand, testColours } from "#/spec/fixtures.ts";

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

type Probe = {
  theme: unknown;
  scheme: "light" | "dark" | undefined;
  props?: Record<string, unknown>;
  probe?: string;
};

function childrenOf(props: Record<string, unknown>, buttons: number, probe: string | undefined) {
  const shown = Array.from({ length: buttons }, () =>
    createComponent(library.Button, { ...props, children: "Save" }),
  );
  if (probe === undefined) return shown;
  const span = document.createElement("span");
  span.dataset.probe = "";
  span.style.color = probe;
  return [...shown, span];
}

function readFrom(island: HTMLElement, probe: string | undefined, property: string): string {
  const read = island.querySelector(probe === undefined ? "button" : "[data-probe]") ?? island;
  return getComputedStyle(read).getPropertyValue(property);
}

function painted({ theme, scheme, props = {}, probe }: Probe, property: string): string {
  const host = document.createElement("div");
  host.id = "themed";
  const island = document.createElement("div");
  if (scheme !== undefined) island.setAttribute("data-osechi-color-scheme", scheme);
  host.append(island);
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.OsechiProvider, {
        theme: theme as Library.OsechiTheme,
        cssVariablesSelector: "#themed",
        get children() {
          return childrenOf(props, 1, probe);
        },
      }),
    island,
  );
  const value = readFrom(island, probe, property);
  dispose();
  host.remove();
  return value;
}

const background = "background-color";

function inSrgb(colour: string): string {
  const probe = document.createElement("div");
  probe.style.color = `color(from ${colour} srgb r g b / alpha)`;
  document.body.append(probe);
  const read = getComputedStyle(probe).color;
  probe.remove();
  return read;
}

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

test(
  "a theme's virtual colour paints a Button as its light palette in the light scheme and as its dark palette in the dark scheme",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const accent = library.virtualColor({ name: "accent", light: "blue", dark: "grape" });
    const theme = { colors: { accent } };
    for (const [scheme, palette] of [
      ["light", "blue"],
      ["dark", "grape"],
    ] as const) {
      for (const [color, as] of [
        ["accent", palette],
        ["accent.3", `${palette}.3`],
      ]) {
        for (const property of [background, "color"]) {
          expect(
            painted({ theme, scheme, props: { color } }, property),
            `${color} in ${scheme}`,
          ).toBe(painted({ theme: {}, scheme, props: { color: as } }, property));
        }
      }
    }
  },
);

test(
  "a virtual colour over virtual colours paints a Button as the palette at the end in each scheme, also as the primary and under a provider that replaces one on the way",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const over = (name: string, light: string, dark: string) =>
      library.virtualColor({ name, light, dark } as Parameters<typeof library.virtualColor>[0]);
    const middle = over("middle", "teal", "grape");
    const theme = { colors: { top: over("top", "middle", "middle"), middle } };
    for (const [scheme, palette] of [
      ["light", "teal"],
      ["dark", "grape"],
    ] as const) {
      for (const property of [background, "color"]) {
        const as = (color: string) => painted({ theme: {}, scheme, props: { color } }, property);
        expect(painted({ theme, scheme, props: { color: "top" } }, property)).toBe(as(palette));
        expect(painted({ theme, scheme, props: { color: "top.3" } }, property)).toBe(
          as(`${palette}.3`),
        );
        expect(
          painted({ theme: { ...theme, primaryColor: "top" }, scheme, props: {} }, property),
        ).toBe(as(palette));
      }
    }
    const inner = { colors: { middle: over("middle", "red", "orange") } };
    expect(
      paintedInside({ outer: theme, inner, props: { color: "top" }, scheme: null }, background),
    ).toBe(painted({ theme: {}, scheme: "light", props: { color: "red" } }, background));
    expect(
      paintedInside(
        { outer: { ...theme, primaryColor: "top" }, inner, props: {}, scheme: null },
        background,
      ),
    ).toBe(painted({ theme: {}, scheme: "light", props: { color: "red" } }, background));
  },
);

test(
  "an inner provider that replaces the palette at the end of two virtual colours repaints the one on top",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const over = (name: string, under: string) =>
      library.virtualColor({ name, light: under, dark: under } as Parameters<
        typeof library.virtualColor
      >[0]);
    const outer = {
      colors: {
        top: over("top", "middle"),
        middle: over("middle", "deep"),
        deep: over("deep", "teal"),
      },
    };
    const inner = { colors: { deep: over("deep", "red") } };
    expect(paintedInside({ outer, inner, props: { color: "top" }, scheme: null }, background)).toBe(
      painted({ theme: {}, scheme: "light", props: { color: "red" } }, background),
    );
  },
);

test(
  "a Button keeps the library's colour of a palette that virtual colours put in the place of each other",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const swapped = {
      colors: {
        teal: library.virtualColor({ name: "teal", light: "red", dark: "red" }),
        red: library.virtualColor({ name: "red", light: "teal", dark: "teal" }),
      },
    };
    const as = (theme: object) =>
      painted({ theme, scheme: "light", props: { color: "teal" } }, background);
    expect(as(swapped)).toBe(as({}));
  },
);

test(
  "a theme's primaryColor may name a palette of its colors, and a palette of its colors may take the place of the library's",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const named = { colors: { brand }, primaryColor: "brand" };
    const replaced = { colors: { blue: brand } };
    for (const scheme of ["light", "dark"] as const) {
      for (const property of [background, "color"]) {
        const brandButton = painted(
          { theme: { colors: { brand } }, scheme, props: { color: "brand" } },
          property,
        );
        expect(painted({ theme: named, scheme }, property), `primary in ${scheme}`).toBe(
          brandButton,
        );
        expect(
          painted({ theme: replaced, scheme, props: { color: "blue" } }, property),
          `blue in ${scheme}`,
        ).toBe(brandButton);
      }
    }
    expect(
      painted({ theme: replaced, scheme: "light", props: { color: "blue" } }, background),
    ).toBe(testColours.salmon);
  },
);

test(
  "a theme palette's text is the theme's black on a light shade 6 and its white with autoContrast off, and a shade given after the palette takes the text of the same colour given as it is",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const theme = { colors: { brand }, white: "rgb(1, 2, 3)", black: "rgb(4, 5, 6)" };
    const textWith = (props: Record<string, unknown>) =>
      painted({ theme, scheme: "light", props }, "color");
    expect(textWith({ color: "brand" })).toBe("rgb(4, 5, 6)");
    expect(textWith({ color: "brand", autoContrast: false })).toBe("rgb(1, 2, 3)");
    expect(textWith({ color: "brand.9" })).toBe(textWith({ color: brand[9] }));
  },
);

test(
  "the text on a filled Button of a colour a hair under the crossover, given as it is, as a theme palette or as that palette's shade, is the same white",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const theme = { colors: { hair: library.colorsTuple("#006dfb") } };
    const white = inSrgb(
      painted({ theme: {}, scheme: "light", props: { color: "#006dfb" } }, "color"),
    );
    expect(white).toBe(
      inSrgb(painted({ theme: {}, scheme: "light", props: { color: "#000000" } }, "color")),
    );
    for (const color of ["hair", "hair.6"]) {
      expect(inSrgb(painted({ theme, scheme: "light", props: { color } }, "color")), color).toBe(
        white,
      );
    }
  },
);

type Nested = {
  outer: unknown;
  inner: unknown;
  props?: Record<string, unknown>;
  buttons?: number;
  scheme?: "light" | null;
  probe?: string;
};

function paintedInside(
  { outer, inner, props = {}, buttons = 1, scheme = "light", probe }: Nested,
  property: string,
): string {
  const host = document.createElement("div");
  host.id = "themed";
  const island = document.createElement("div");
  island.id = "inner";
  if (scheme !== null) island.setAttribute("data-osechi-color-scheme", scheme);
  host.append(island);
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.OsechiProvider, {
        theme: outer as Library.OsechiTheme,
        cssVariablesSelector: "#themed",
        get children() {
          return createComponent(library.OsechiProvider, {
            theme: inner as Library.OsechiTheme,
            cssVariablesSelector: "#inner",
            get children() {
              return childrenOf(props, buttons, probe);
            },
          });
        },
      }),
    island,
  );
  const value = readFrom(island, probe, property);
  dispose();
  host.remove();
  return value;
}

test(
  "an inner provider's virtual colour over a palette of the outer provider's colors paints a Button as that palette",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const outer = { colors: { brand } };
    const inner = {
      colors: { accent: library.virtualColor({ name: "accent", light: "brand", dark: "blue" }) },
    };
    for (const property of [background, "color"]) {
      expect(paintedInside({ outer, inner, props: { color: "accent" } }, property), property).toBe(
        paintedInside({ outer, inner: {}, props: { color: "brand" } }, property),
      );
    }
    expect(paintedInside({ outer, inner, props: { color: "accent" } }, background)).toBe(
      testColours.salmon,
    );
  },
);

test(
  "a theme's colors entry that is no palette warns once, however many Buttons and providers read the theme",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      paintedInside(
        {
          outer: { colors: { bad: ["#fff"], brand } },
          inner: { colors: { ocean: brand } },
          buttons: 3,
          props: { color: "ocean" },
        },
        background,
      );
      const aboutBad = warn.mock.calls.filter(([message]) =>
        String(message).includes("theme.colors.bad"),
      );
      expect(aboutBad).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  },
);

test(
  "a filled Button given white or black as its color paints the theme's white or black, and the CSS colour where the theme gives none",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const theme = { white: testColours.olive, black: testColours.salmon };
    for (const [color, themed, plain] of [
      ["white", testColours.olive, "rgb(255, 255, 255)"],
      ["black", testColours.salmon, "rgb(0, 0, 0)"],
    ] as const) {
      expect(painted({ theme, scheme: "light", props: { color } }, background), color).toBe(themed);
      expect(painted({ theme: {}, scheme: "light", props: { color } }, background), color).toBe(
        plain,
      );
    }
  },
);

test(
  "a theme's colors entry whose class would be one of the library's own writes nothing, so a Button keeps its colour",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    for (const name of ["shade", "custom", "white-text"]) {
      const theme = { colors: { [name]: brand } };
      for (const props of [
        { color: "red", autoContrast: false },
        { color: "red.3" },
        { color: "#123456" },
      ]) {
        for (const property of [background, "color"]) {
          expect(
            painted({ theme, scheme: "light", props }, property),
            `${name} ${JSON.stringify(props)} ${property}`,
          ).toBe(painted({ theme: {}, scheme: "light", props }, property));
        }
      }
    }
  },
);

test(
  "a theme palette that replaces the one the primary or a virtual colour points at repaints them under the provider's selector, with no colour-scheme element below it",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const replaced = { colors: { blue: brand } };
    for (const props of [{}, { color: "primary" }, { color: "blue" }]) {
      expect(
        painted({ theme: replaced, scheme: undefined, props }, background),
        JSON.stringify(props),
      ).toBe(testColours.salmon);
    }
    const outer = {
      colors: { accent: library.virtualColor({ name: "accent", light: "teal", dark: "grape" }) },
    };
    const inner = { colors: { teal: brand } };
    for (const color of ["accent", "teal"]) {
      expect(
        paintedInside({ outer, inner, props: { color }, scheme: null }, background),
        color,
      ).toBe(testColours.salmon);
    }
  },
);

test(
  "a theme palette under an outer provider's primaryShade paints that shade and its text, as getThemeColor and getContrastColor say under the merged theme",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const outer = { primaryShade: 4 } as const;
    const inner = { colors: { brand } };
    const merged = { ...outer, ...inner };
    const button = (property: string) =>
      paintedInside({ outer, inner, props: { color: "brand" } }, property);
    expect(inSrgb(button(background))).toBe(
      inSrgb(library.parseThemeColor({ color: "brand", theme: merged }).value),
    );
    expect(button(background)).toBe(
      paintedInside({ outer, inner, props: { color: "brand.4" } }, background),
    );
    expect(inSrgb(button("color"))).toBe(
      inSrgb(
        paintedInside(
          { outer, inner, probe: library.getContrastColor({ color: "brand", theme: merged }) },
          "color",
        ),
      ),
    );
    expect(inSrgb(button("color"))).toBe(
      inSrgb(paintedInside({ outer, inner, props: { color: "brand.4" } }, "color")),
    );
  },
);

test(
  "an inner provider's black, white and luminanceThreshold reach the text of a palette of the outer provider's colors",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const outer = { colors: { brand } };
    const text = (inner: object, props: Record<string, unknown> = { color: "brand" }) =>
      paintedInside({ outer, inner, props }, "color");
    expect(text({ black: testColours.olive })).toBe(testColours.olive);
    expect(text({ white: testColours.olive, luminanceThreshold: 0.5 })).toBe(testColours.olive);
  },
);

test(
  "a theme palette of a colour the colour functions cannot read takes the text the browser picks for it, as a Button given that colour does and as getContrastColor says",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const onYellow = (theme: object, color: string) =>
      inSrgb(painted({ theme, scheme: "light", props: { color } }, "color"));
    expect(onYellow({ colors: { brand: library.colorsTuple("yellow") } }, "brand")).toBe(
      onYellow({}, "#ffff00"),
    );
    for (const colour of [
      "gold",
      "navy",
      "lab(90 0 80)",
      "oklab(0.3 0 -0.1)",
      "hwb(60 0% 0%)",
      "color-mix(in srgb, yellow 80%, white)",
      "oklch(0.95 0.1 100)",
    ]) {
      const theme = { colors: { brand: library.colorsTuple(colour) } };
      const given = inSrgb(
        painted({ theme: {}, scheme: "light", props: { color: colour } }, "color"),
      );
      expect(
        inSrgb(painted({ theme, scheme: "light", props: { color: "brand" } }, "color")),
        colour,
      ).toBe(given);
      expect(inSrgb(library.getContrastColor({ color: colour, theme: {} })), colour).toBe(given);
    }
  },
);

test(
  "a gradient's stops and a theme's defaultGradient may name a palette of the theme's colors, which paints its shade 6",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const props = { variant: "gradient", gradient: { from: "brand", to: "#000000", deg: 90 } };
    const expected = "linear-gradient(90deg, rgb(250, 128, 114), rgb(0, 0, 0))";
    expect(
      painted({ theme: { colors: { brand } }, scheme: "light", props }, "background-image"),
    ).toBe(expected);
    expect(
      painted(
        {
          theme: { colors: { brand }, defaultGradient: props.gradient },
          scheme: "light",
          props: { variant: "gradient" },
        },
        "background-image",
      ),
    ).toBe(expected);
  },
);

test(
  "a palette as a gradient's stop, given or the theme's default, paints the shade the theme's primaryShade gives it in the nearest scheme",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const palettes = { from: "red", to: "blue", deg: 90 };
    for (const [scheme, shade] of [
      ["light", 4],
      ["dark", 8],
    ] as const) {
      const primaryShade = { light: 4, dark: 8 };
      const shaded = { from: `red.${shade}`, to: `blue.${shade}`, deg: 90 };
      const image = (theme: object, gradient?: object) =>
        painted(
          { theme, scheme, props: { variant: "gradient", ...(gradient && { gradient }) } },
          "background-image",
        );
      const expected = image({}, shaded);
      expect(image({ primaryShade }, palettes), `given, ${scheme}`).toBe(expected);
      expect(
        image({ primaryShade, defaultGradient: palettes }),
        `the theme's default, ${scheme}`,
      ).toBe(expected);
    }
  },
);

test(
  "a gradient's stop may be dimmed or bright, which paint as the style props paint them",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    for (const [scheme, bright] of [
      ["light", testColours.olive],
      ["dark", testColours.salmon],
    ] as const) {
      const theme = { black: testColours.olive, white: testColours.salmon };
      const gradient = { from: "bright", to: "dimmed", deg: 90 };
      const muted = painted({ theme, scheme, probe: "var(--osechi-color-muted)" }, "color");
      expect(
        painted({ theme, scheme, props: { variant: "gradient", gradient } }, "background-image"),
        scheme,
      ).toBe(`linear-gradient(90deg, ${bright}, ${muted})`);
    }
  },
);

test(
  "a theme palette named dimmed or bright is that palette to a virtual colour over it, to color and to a gradient, and c keeps the text colour of that name",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const theme = {
      colors: {
        bright: library.colorsTuple("#90ee90"),
        dimmed: library.colorsTuple("#ff8c00"),
        v: library.virtualColor({ name: "v", light: "bright" as "blue", dark: "blue" }),
      },
    };
    const light = (props: Record<string, unknown>, property: string, given: object = theme) =>
      painted({ theme: given, scheme: "light", props }, property);
    for (const color of ["bright", "v"]) {
      expect(light({ color }, background), color).toBe("rgb(144, 238, 144)");
      expect(inSrgb(light({ color }, "color")), `the text on ${color}`).toBe("color(srgb 0 0 0)");
    }
    const gradient = { from: "dimmed", to: "bright", deg: 90 };
    expect(light({ variant: "gradient", gradient }, "background-image")).toBe(
      "linear-gradient(90deg, rgb(255, 140, 0), rgb(144, 238, 144))",
    );
    for (const c of ["dimmed", "bright"]) {
      expect(light({ c }, "color"), `c ${c}`).toBe(light({ c }, "color", {}));
    }
  },
);

test(
  "an outer theme's defaultGradient follows the white, black, palettes, primaryColor and primaryShade an inner theme gives",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    for (const [stops, inner] of [
      ["red primary", { primaryShade: 3 }],
      ["red primary", { primaryColor: "lime" }],
      ["red primary", { colors: { red: brand } }],
      ["white bright", { white: testColours.salmon }],
      ["white bright", { black: testColours.olive }],
    ] as const) {
      const [from, to] = stops.split(" ");
      const outer = { defaultGradient: { from, to, deg: 90 } };
      expect(
        paintedInside(
          { outer, inner, props: { variant: "gradient" }, scheme: null },
          "background-image",
        ),
        JSON.stringify(inner),
      ).toBe(
        paintedInside(
          {
            outer: {},
            inner,
            props: { variant: "gradient", gradient: outer.defaultGradient },
            scheme: null,
          },
          "background-image",
        ),
      );
    }
  },
);

test(
  "a theme palette's text is the theme's black under the same theme's primaryShade too",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    for (const primaryShade of [6, { light: 6, dark: 3 }]) {
      const theme = { colors: { brand }, black: testColours.olive, primaryShade };
      expect(
        painted({ theme, scheme: "light", props: { color: "brand" } }, "color"),
        JSON.stringify(primaryShade),
      ).toBe(testColours.olive);
    }
  },
);

test(
  "under a theme's primaryShade a palette's text is its own contrast token, the text getContrastColor and getPrimaryContrastColor give, and the default shade given as primaryShade paints the text it paints when not given",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const black = "rgb(4, 5, 6)";
    const accent = library.virtualColor({ name: "accent", light: "brand", dark: "brand" });
    const cases = [
      { theme: { colors: { blue: brand }, black }, color: "blue" },
      { theme: { colors: { brand }, primaryColor: "brand", black }, color: undefined },
      { theme: { colors: { brand, accent }, black }, color: "accent" },
    ] as const;
    for (const { theme, color } of cases) {
      for (const given of [theme, { ...theme, primaryShade: 6 as const }]) {
        const label = JSON.stringify({ color, given });
        const props = color === undefined ? {} : { color };
        const said =
          color === undefined
            ? library.getPrimaryContrastColor(given, "light")
            : library.getContrastColor({ color, theme: given });
        expect.soft(painted({ theme: given, scheme: "light", props }, "color"), label).toBe(black);
        expect
          .soft(painted({ theme: given, scheme: "light", probe: said }, "color"), label)
          .toBe(black);
      }
    }
    const outer = { colors: { brand }, black };
    for (const inner of [{}, { primaryShade: 6 as const }]) {
      const label = JSON.stringify(inner);
      const said = library.getContrastColor({ color: "brand", theme: { ...outer, ...inner } });
      expect
        .soft(paintedInside({ outer, inner, props: { color: "brand" } }, "color"), label)
        .toBe(black);
      expect.soft(paintedInside({ outer, inner, probe: said }, "color"), label).toBe(black);
    }
  },
);

test(
  "a theme's colors entry that is no palette warns once for providers given that theme one after another, and the colour functions reading it add no warning",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const theme = { colors: { bad: ["#fff"], brand } } as unknown as Library.OsechiTheme;
      for (const scheme of ["light", "dark"] as const) {
        painted({ theme, scheme, props: { color: "brand" } }, background);
      }
      library.getThemeColor("bad", theme);
      library.getContrastColor({ color: "brand", theme });
      const aboutBad = warn.mock.calls.filter(([message]) =>
        String(message).includes("theme.colors.bad"),
      );
      expect(aboutBad).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  },
);

test(
  "a provider with withCssVariables off writes no sheet for a theme's colors entry that is no palette, so it gives no warning",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () =>
        createComponent(library.OsechiProvider, {
          theme: { colors: { bad: ["#fff"], brand } } as unknown as Library.OsechiTheme,
          withCssVariables: false,
          get children() {
            return childrenOf({ color: "brand" }, 1, undefined);
          },
        }),
      host,
    );
    try {
      const aboutBad = warn.mock.calls.filter(([message]) =>
        String(message).includes("theme.colors.bad"),
      );
      expect(aboutBad).toHaveLength(0);
    } finally {
      dispose();
      host.remove();
      warn.mockRestore();
    }
  },
);

test(
  "the text on a theme palette of an hsl() grey just over the crossover is the theme's black, on the side the browser picks for the same colour given as it is",
  { tags: ["rule:theme-colour-keys", "rule:colour-functions-reference"] },
  () => {
    const grey = "hsl(0 0% 46.05%)";
    const black = testColours.olive;
    expect(inSrgb(painted({ theme: {}, scheme: "light", props: { color: grey } }, "color"))).toBe(
      inSrgb("rgb(0, 0, 0)"),
    );
    const theme = { colors: { ash: library.colorsTuple(grey) }, black };
    expect(painted({ theme, scheme: "light", props: { color: "ash" } }, "color")).toBe(black);
    expect(library.getContrastColor({ color: grey, theme })).toBe(
      library.getContrastColor({ color: "#ffffff", theme }),
    );
  },
);

test(
  "a virtual colour whose name is not its key in the theme's colors writes nothing and warns once, so a Button that names it paints the primary",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const other = library.virtualColor({ name: "other", light: "teal", dark: "grape" });
      const theme = { colors: { accent: other } };
      const props = { color: "accent" };
      expect(painted({ theme, scheme: "light", props }, background)).toBe(
        painted({ theme: {}, scheme: "light", props }, background),
      );
      const aboutAccent = warn.mock.calls.filter(([message]) =>
        String(message).includes("theme.colors.accent"),
      );
      expect(aboutAccent).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  },
);

test(
  "an inner provider's colors entry that is no palette hides the outer provider's palette of the same name below it, so a Button that names it paints the primary",
  { tags: ["rule:theme-colour-keys"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const props = { color: "brand" };
      expect(
        paintedInside(
          { outer: { colors: { brand } }, inner: { colors: { brand: ["#fff"] } }, props },
          background,
        ),
      ).toBe(paintedInside({ outer: {}, inner: {}, props }, background));
    } finally {
      warn.mockRestore();
    }
  },
);
