import { expect, test } from "vite-plus/test";
import {
  declaredSizes,
  collapsedPanes,
  isCollapsed,
  type KeySettings,
  keyOnHandle,
  paneStyle,
  resolvedSize,
  shownPanes,
  shownSizes,
  usesPixels,
  zeroIn,
} from "#/src/internal-splitter-sizes.ts";
import type { SplitterPanel } from "#/src/types.ts";

const ruler = { container: 1000, rem: 20 };

test("a splitter is in pixels when any size of a pane, or a size beside the panes, is in px or rem", () => {
  const percent: SplitterPanel = { defaultSize: 50, min: "10%", max: 90, collapseThreshold: 5 };

  expect(usesPixels([percent], [1, "10%", undefined])).toBe(false);
  expect(usesPixels([percent], ["10px"])).toBe(true);
  for (const name of ["defaultSize", "min", "max", "collapseThreshold"] as const) {
    expect(usesPixels([percent, { ...percent, [name]: "2rem" }], [])).toBe(true);
  }
});

test("a size resolves to a percentage without a ruler and to pixels with one", () => {
  expect([30, "30%"].map((size) => resolvedSize(size as number, undefined))).toEqual([30, 30]);
  expect(([30, "30%", "30px", "3rem"] as const).map((size) => resolvedSize(size, ruler))).toEqual([
    300, 300, 30, 60,
  ]);
});

test("a pane with no min, max or threshold gets 0, the whole container and its min", () => {
  expect(shownPanes([50, "200px"], [{ defaultSize: 50 }, { defaultSize: "200px" }], ruler)).toEqual(
    {
      sizes: [800, 200],
      collapsed: [false, false],
      panels: [
        {
          defaultSize: 800,
          min: 0,
          max: 1000,
          collapsible: false,
          collapseThreshold: 0,
        },
        { defaultSize: 200, min: 0, max: 1000, collapsible: false, collapseThreshold: 0 },
      ],
    },
  );
  expect(
    shownPanes([50], [{ defaultSize: 50, min: 10 }], undefined).panels[0].collapseThreshold,
  ).toBe(10);
});

test("fixed panes keep their pixels, flexible ones share the rest by weight, and fixed ones shrink to fit", () => {
  expect(shownSizes(["200px", 1, 3], ruler)).toEqual([200, 200, 600]);
  expect(shownSizes(["1500px", "500px", 1], ruler)).toEqual([750, 250, 0]);
  expect(shownSizes(["200px", 0], ruler)).toEqual([200, 0]);
  expect(shownSizes([30, "70%"], undefined)).toEqual([30, 70]);
});

test("panes of no size in a container of no size have no size", () => {
  const panels = [{ defaultSize: "0px" }, { defaultSize: 100 }] as const;

  expect(shownPanes(["0px", 100], panels, { container: 0, rem: 16 }).sizes).toEqual([0, 0]);
});

test("a changed size goes back to the unit its pane was declared in, and an unchanged one stays as it was", () => {
  expect(declaredSizes([300, 200, 500], [200, 300, 500], ["200px", "15rem", 1], ruler)).toEqual([
    "300px",
    "10rem",
    1,
  ]);
  expect(declaredSizes([40, 60], [30, 70], ["30%", 70], undefined)).toEqual(["40%", 60]);
  expect(declaredSizes([250, 750], [500, 500], [1, "1%"], ruler)).toEqual([25, "75%"]);
});

test("in pixels a changed flexible pane has all flexible ones written together, so each is shown at the size the resize gave", () => {
  const next = [200, 500, 100, 200];
  const written = declaredSizes(next, [200, 400, 200, 200], ["200px", 50, 25, "25%"], ruler);

  expect(written).toEqual(["200px", 50, 10, "20%"]);
  expect(shownSizes(written, ruler)).toEqual(next);
  const narrow = declaredSizes([995, 2, 3], [990, 5, 5], ["990px", 1, 1], ruler);
  expect(narrow).toEqual(["995px", 0.4, 0.6]);
  expect(declaredSizes([1000, 1e-14, 0], [600, 200, 200], ["600px", 1, 1], ruler)).toEqual([
    "1000px",
    0,
    0,
  ]);
});

test("panes shrunk to fit keep their full size when a handle moves, until the resize makes them fit", () => {
  const sizes = ["1500px", "500px", 1] as const;

  expect(declaredSizes([700, 300, 0], [750, 250, 0], sizes, ruler)).toEqual(["1400px", "600px", 1]);
  expect(declaredSizes([750, 150, 100], [750, 250, 0], sizes, ruler)).toEqual([
    "750px",
    "150px",
    10,
  ]);
});

test("a pane is collapsed at a size of 0 in any unit", () => {
  const units = [5, "5%", "5px", "5rem"] as const;

  expect(units.map(zeroIn)).toEqual([0, "0%", "0px", "0rem"]);
  expect(units.map((size) => isCollapsed(zeroIn(size)))).toEqual([true, true, true, true]);
  expect(units.map(isCollapsed)).toEqual([false, false, false, false]);
});

test("only a collapsible pane is collapsed at a size of 0", () => {
  const closable = { defaultSize: 50, collapsible: true };

  expect(collapsedPanes([closable, { defaultSize: 50 }, closable], ["0rem", 0, 5])).toEqual([
    true,
    false,
    false,
  ]);
});

test("the style of a pane is a share of the container, or in pixels a length of its own or a share of the rest", () => {
  const free = { "min-width": "0", "min-height": "0" };
  expect([30, "70%"].map((size) => paneStyle(size as number, false))).toEqual([
    { ...free, "flex-basis": "30%" },
    { ...free, "flex-basis": "70%" },
  ]);
  expect((["200px", "40%"] as const).map((size) => paneStyle(size, true))).toEqual([
    { ...free, "flex-grow": 0, "flex-shrink": 1, "flex-basis": "200px" },
    { ...free, "flex-grow": 40, "flex-shrink": 1, "flex-basis": "0" },
  ]);
});

const across: KeySettings = { key: "", step: 5, horizontal: true, rtl: false };

function onHandle(settings: Partial<KeySettings>, panels: readonly Partial<SplitterPanel>[] = []) {
  const [before, after] = panels;
  return keyOnHandle(
    { ...across, ...settings },
    {
      from: [40, 60],
      current: [40, 60],
      panels: [
        { defaultSize: 50, min: 10, max: 80, ...before },
        { defaultSize: 50, ...after },
      ],
      handle: 0,
      ruler: undefined,
    },
  );
}

test("an arrow along the axis moves the handle by a step, rtl turns the horizontal ones round, and one across is left to the page", () => {
  const delta = (settings: Partial<KeySettings>) => onHandle(settings);

  expect(delta({ key: "ArrowRight" })).toEqual({ kind: "resize", delta: 5 });
  expect(delta({ key: "ArrowLeft" })).toEqual({ kind: "resize", delta: -5 });
  expect(delta({ key: "ArrowRight", rtl: true })).toEqual({ kind: "resize", delta: -5 });
  expect(delta({ key: "ArrowLeft", rtl: true })).toEqual({ kind: "resize", delta: 5 });
  expect(delta({ key: "ArrowDown" })).toBeUndefined();
  expect(delta({ key: "ArrowDown", horizontal: false, rtl: true })).toEqual({
    kind: "resize",
    delta: 5,
  });
  expect(delta({ key: "ArrowUp", horizontal: false })).toEqual({ kind: "resize", delta: -5 });
  expect(delta({ key: "ArrowRight", horizontal: false })).toBeUndefined();
  expect(delta({ key: "a" })).toBeUndefined();
});

test("Home and End ask for the ends of the handle's reach", () => {
  expect(onHandle({ key: "Home" })).toEqual({ kind: "end", end: "first" });
  expect(onHandle({ key: "End" })).toEqual({ kind: "end", end: "last" });
});

test("an arrow that grows a collapsed pane goes far enough to open it, and the other one stays a step", () => {
  const panels: readonly SplitterPanel[] = [
    { defaultSize: 30, min: 20, collapsible: true },
    { defaultSize: 70 },
  ];
  const delta = (key: string, step: number) =>
    keyOnHandle(
      { ...across, key, step },
      { from: [0, 100], current: [0, 100], panels, handle: 0, ruler: undefined },
    );

  expect(delta("ArrowRight", 5)).toEqual({ kind: "resize", delta: 20 });
  expect(delta("ArrowRight", 25)).toEqual({ kind: "resize", delta: 25 });
  expect(delta("ArrowLeft", 5)).toEqual({ kind: "resize", delta: -5 });
  expect(
    keyOnHandle(
      { ...across, key: "ArrowLeft", step: 5 },
      {
        from: [100, 0],
        current: [100, 0],
        panels: panels.toReversed(),
        handle: 0,
        ruler: undefined,
      },
    ),
  ).toEqual({ kind: "resize", delta: -20 });
});

test("Enter toggles the first of two collapsible panes of one size", () => {
  const closable = { defaultSize: 50, collapsible: true };
  const panes = { panels: [closable, closable], handle: 0, ruler: undefined };

  expect(
    keyOnHandle({ ...across, key: "Enter" }, { from: [50, 50], current: [50, 50], ...panes }),
  ).toEqual({ kind: "toggle", index: 0 });
});

test("Enter toggles the collapsible pane beside the handle, and the smaller one of two", () => {
  const closable = { defaultSize: 50, collapsible: true };
  const open = { defaultSize: 50 };

  expect(onHandle({ key: "Enter" })).toBeUndefined();
  expect(onHandle({ key: "Enter" }, [closable, open])).toEqual({ kind: "toggle", index: 0 });
  expect(onHandle({ key: "Enter" }, [open, closable])).toEqual({ kind: "toggle", index: 1 });
  expect(onHandle({ key: "Enter" }, [closable, closable])).toEqual({ kind: "toggle", index: 0 });
  expect(
    keyOnHandle(
      { ...across, key: "Enter" },
      {
        from: [60, 40],
        current: [60, 40],
        panels: [closable, closable],
        handle: 0,
        ruler: undefined,
      },
    ),
  ).toEqual({ kind: "toggle", index: 1 });
});
