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

function rootOf(part: "tab list" | "track", given: Given) {
  using page = shown(() =>
    part === "tab list" ? (
      <Tabs data-testid="root" defaultValue="tea" {...given}>
        <Tabs.List>
          <Tabs.Tab value="tea">Tea</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    ) : (
      <Slider data-testid="root" aria-label="Sweet" {...given} />
    ),
  );
  const root = page.get("root");
  const names =
    part === "tab list"
      ? ["--tabs-color", "--tabs-text-color"]
      : ["--slider-color", "--slider-contrast-color"];
  return {
    colors: names.map((name) => root.style.getPropertyValue(name)),
    drawn: names.map((name) => getComputedStyle(root).getPropertyValue(name)),
  };
}

test.each(["tab list", "track"] as const)(
  "the color of a %s gives its filled shade, and the text that is read on it",
  (part) => {
    for (const color of ["red", "red.4", "#123456"] as const) {
      const { colors } = rootOf(part, { color });
      expect(colors, color).toEqual([
        expect.stringMatching(/^var\(--.+-filled\)$/),
        expect.stringMatching(/^var\(--.+-contrast\)$/),
      ]);
    }
    expect(rootOf(part, {}).colors).toEqual(["", ""]);
  },
);

test.each(["tab list", "track"] as const)(
  "autoContrast={false} of a %s changes the text on its color and keeps the palette",
  (part) => {
    const [fill, text] = rootOf(part, { color: "yellow" }).drawn;
    const [sameFill, white] = rootOf(part, { color: "yellow", autoContrast: false }).drawn;
    expect(sameFill).toBe(fill);
    expect(white).not.toBe(text);
  },
);

test("a color that is none is told, with what the component does instead", () => {
  const said = warnings();
  const color = "rde" as never;
  rootOf("tab list", {});
  rootOf("track", {});
  rootOf("tab list", { color: "red" });
  expect(said()).toEqual([]);
  expect(rootOf("tab list", { color }).colors).toEqual(["", ""]);
  expect(said().length).toBeGreaterThan(0);
  for (const each of said()) {
    expect(each).toMatch(/color="rde" is neither a palette.+The component writes no colour\./);
  }
  const before = said().length;
  rootOf("track", { color });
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
          <Tabs.Tab value="tea" color="yellow" data-testid="tab">
            Tea
          </Tabs.Tab>
          <Tabs.Indicator data-testid="indicator" />
        </Tabs.List>
      </Tabs>
    ));
    return {
      color: page.get("indicator").style.getPropertyValue("--tabs-color"),
      text: getComputedStyle(page.get("tab")).getPropertyValue("--tabs-text-color"),
    };
  };
  const usual = drawn();
  expect(usual.color).toMatch(/^var\(--.+-filled\)$/);
  expect(drawn(false).text).not.toBe(usual.text);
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
