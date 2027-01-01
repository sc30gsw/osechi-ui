import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { createTheme, OsechiProvider, Slider, Tabs } = library;

function warnings() {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  onTestFinished(() => warn.mockRestore());
  return () => warn.mock.calls.map(([said]) => String(said));
}

type Given = Pick<Library.TabsProps, "color" | "autoContrast">;

function rootOf(component: "Tabs" | "Slider", given: Given) {
  using page = shown(() =>
    component === "Tabs" ? (
      <Tabs data-testid="root" defaultValue="tea" {...given}>
        <Tabs.List>
          <Tabs.Tab value="tea">Tea</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    ) : (
      <Slider data-testid="root" aria-label="Sweet" {...given} />
    ),
  );
  const { style, className } = page.get("root");
  const names = component === "Tabs" ? ["color", "text-color"] : ["color", "contrast-color"];
  return {
    colors: names.map((name) =>
      style.getPropertyValue(`--${component.toLowerCase()}-${name}`).trim(),
    ),
    className,
  };
}

test.each(["Tabs", "Slider"] as const)(
  "a color of %s gives its filled shade, and the text that is read on it",
  (component) => {
    for (const color of ["red", "red.4", "#123456"] as const) {
      const { colors } = rootOf(component, { color });
      expect(colors, color).toEqual([
        expect.stringMatching(/^var\(--.+-filled\)$/),
        expect.stringMatching(/^var\(--.+-contrast\)$/),
      ]);
    }
    expect(rootOf(component, {}).colors).toEqual(["", ""]);
  },
);

test.each(["Tabs", "Slider"] as const)(
  "autoContrast={false} of %s changes the text on its color and keeps the palette",
  (component) => {
    const classes = (given: Given) => rootOf(component, given).className.split(" ");
    const usual = classes({ color: "red" });
    const white = classes({ color: "red", autoContrast: false });
    expect(white).toEqual(expect.arrayContaining(usual));
    expect(white.length).toBe(usual.length + 1);
  },
);

test("a color that is none is told once, with what the component does instead", () => {
  const said = warnings();
  const color = "rde" as never;
  rootOf("Tabs", {});
  rootOf("Slider", {});
  rootOf("Tabs", { color: "red" });
  expect(said()).toEqual([]);
  expect(rootOf("Tabs", { color }).colors).toEqual(["", ""]);
  expect(said().length).toBeGreaterThan(0);
  for (const each of said()) {
    expect(each).toMatch(/color="rde" is neither a palette.+The component writes no colour\./);
  }
  const before = said().length;
  rootOf("Slider", { color });
  expect(said().length).toBeGreaterThan(before);
  for (const each of said().slice(before)) {
    expect(each).toMatch(/color="rde" is neither a palette.+The component takes the .+ palette\./);
  }
});

test("a palette of the theme gives as many shades as it has", () => {
  const said = warnings();
  const eleven = Array.from({ length: 11 }, (_, shade) => `#1234${shade + 10}`) as never;
  const theme = createTheme({ colors: { brand: eleven } });
  const colorOf = (color: string) => {
    using page = shown(() => (
      <OsechiProvider theme={theme}>
        <Tabs data-testid="root" defaultValue="tea" color={color as never} />
      </OsechiProvider>
    ));
    return page.get("root").style.getPropertyValue("--tabs-color");
  };
  expect(colorOf("brand.10")).not.toBe("");
  expect(said()).toEqual([]);
  expect(colorOf("brand.11")).toBe("");
  expect(said()).toContainEqual(expect.stringContaining('color="brand.11" is neither'));
});

test("Tabs.Indicator takes the color of the selected tab, and a tab the autoContrast of its Tabs", () => {
  const drawn = (autoContrast?: boolean) => {
    using page = shown(() => (
      <Tabs defaultValue="tea" autoContrast={autoContrast}>
        <Tabs.List>
          <Tabs.Tab value="tea" color="red" data-testid="tab">
            Tea
          </Tabs.Tab>
          <Tabs.Indicator data-testid="indicator" />
        </Tabs.List>
      </Tabs>
    ));
    return {
      color: page.get("indicator").style.getPropertyValue("--tabs-color"),
      classes: page.get("tab").classList.length,
    };
  };
  const usual = drawn();
  expect(usual.color).toMatch(/^var\(--.+-filled\)$/);
  expect(drawn(false).classes).toBe(usual.classes + 1);
});

type ThemeOverride = Parameters<typeof createTheme>[0];

function saidAbout(theme: ThemeOverride) {
  const said = warnings();
  using _page = shown(() => <OsechiProvider theme={createTheme(theme)}>Tea</OsechiProvider>);
  return said();
}

test.each<[string, ThemeOverride, RegExp]>([
  ["primaryColor", { primaryColor: "rde" as never }, /theme\.primaryColor="rde" is not a pal/],
  ["primaryShade", { primaryShade: 12 as never }, /theme\.primaryShade=12 is neither a whole/],
  ["scale", { scale: 0 }, /theme\.scale=0 is no number over 0/],
])("a theme whose %s it cannot use says so in a development build", (_, theme, says) => {
  expect(saidAbout(theme)).toContainEqual(expect.stringMatching(says));
});

test("a theme that it can use says nothing", () => {
  expect(saidAbout({ primaryColor: "red", primaryShade: 4, scale: 1.2 })).toEqual([]);
});
