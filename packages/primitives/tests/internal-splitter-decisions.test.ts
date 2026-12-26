import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  collapsedPane,
  expandedPane,
  gripAfter,
  type PaneMemory,
  type PaneToggle,
  resizedPanes,
} from "#/src/internal-splitter-decisions.ts";
import type { SplitterPanel, SplitterPaneSize, SplitterRedistribute } from "#/src/types.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const free: SplitterPanel = { defaultSize: 25 };

function resized(
  sizes: readonly SplitterPaneSize[],
  panels: readonly SplitterPanel[],
  delta: number,
  settings: { handle?: number; redistribute?: SplitterRedistribute; container?: number } = {},
) {
  const { handle = 0, redistribute, container } = settings;
  const ruler = container === undefined ? undefined : { container, rem: 16 };
  const { sizes: next, toggled } = resizedPanes(
    { from: sizes, current: sizes, panels, handle, ruler },
    delta,
    redistribute,
  );
  return { sizes: next, toggled };
}

test("a handle moves space between its two panes, within the min and the max of both", () => {
  const panels = [{ defaultSize: 50, min: 20, max: 70 }, { defaultSize: 50, min: 40 }, free];

  expect(resized([50, 30, 20], [free, free, free], 5).sizes).toEqual([55, 25, 20]);
  expect(resized([50, 50, 0], panels, 30).sizes).toEqual([60, 40, 0]);
  expect(resized([50, 50, 0], panels, -40).sizes).toEqual([20, 80, 0]);
});

test("a pane collapses under its threshold, gives its space to its neighbour, and opens at its min", () => {
  const panels = [{ defaultSize: 30, min: 20, collapsible: true, collapseThreshold: 10 }, free];

  expect(resized([30, 70], panels, -15)).toEqual({ sizes: [20, 80], toggled: [] });
  expect(resized([30, 70], panels, -21)).toEqual({
    sizes: [0, 100],
    toggled: [{ index: 0, collapsed: true }],
  });
  expect(resized([0, 100], panels, 1)).toEqual({
    sizes: [20, 80],
    toggled: [{ index: 0, collapsed: false }],
  });
});

test("nearest takes from the neighbour first and then from the pane behind it, and equal from both alike", () => {
  const panels = [free, { defaultSize: 25, min: 20 }, { defaultSize: 25, min: 10 }];
  const sizes = [50, 25, 25];

  expect(resized(sizes, panels, 8, { redistribute: "nearest" }).sizes).toEqual([58, 20, 22]);
  expect(resized(sizes, panels, 8, { redistribute: "equal" }).sizes).toEqual([58, 21, 21]);
  expect(resized(sizes, panels, 16, { redistribute: "equal" }).sizes).toEqual([66, 20, 14]);
  expect(resized(sizes, panels, 90, { redistribute: "equal" }).sizes).toEqual([70, 20, 10]);
  expect(resized(sizes, panels, -30, { redistribute: "nearest", handle: 1 }).sizes).toEqual([
    25, 20, 55,
  ]);
});

test("nearest and equal shut a collapsible neighbour asked for space under its threshold, and take the rest from the panes behind it", () => {
  const [side, middle] = [
    { defaultSize: 30, min: 10 },
    { defaultSize: 40, min: 20, collapsible: true },
  ];
  const panels = [side, middle, side];
  const to = (redistribute: SplitterRedistribute, delta: number, panes: SplitterPanel[] = panels) =>
    resized([30, 40, 30], panes, delta, { redistribute }).sizes;

  expect(resized([30, 40, 30], panels, 25, { redistribute: "nearest" })).toEqual({
    sizes: [70, 0, 30],
    toggled: [{ index: 1, collapsed: true }],
  });
  expect(to("nearest", 20)).toEqual([50, 20, 30]);
  expect(to("nearest", 55)).toEqual([85, 0, 15]);
  expect(to("equal", 50)).toEqual([80, 0, 20]);
  expect(to("nearest", 25, [{ ...side, max: 60 }, middle, side])).toEqual([55, 20, 25]);
  expect(to("nearest", 25, [side, { ...middle, collapseThreshold: 10 }, side])).toEqual([
    55, 20, 25,
  ]);
  expect(
    resized([40, 60], [{ defaultSize: 40, min: 5, collapsible: true }, side], -36, {
      redistribute: "nearest",
    }).sizes,
  ).toEqual([0, 100]);
});

test("every pane that a resize shuts or opens is told, in the order of the panes", () => {
  const panels = [free, free, free];
  const told = (redistribute: SplitterRedistribute) =>
    resized([30, 30, 40], panels, 70, { redistribute });
  const expected = {
    sizes: [100, 0, 0],
    toggled: [
      { index: 1, collapsed: true },
      { index: 2, collapsed: true },
    ],
  };

  expect(told("nearest")).toEqual(expected);
  expect(told(() => [100, 0, 0])).toEqual(expected);
  expect(resized([50, 0, 50], panels, 1, { redistribute: () => [0, 40, 60] }).toggled).toEqual([
    { index: 0, collapsed: true },
    { index: 1, collapsed: false },
  ]);
});

test("a pane that a resize leaves only a rounding error is shut and told, and the panes still fill the container", () => {
  const thirds = [33.333333333333336, 25, "41.666666666666664%"] as const;
  const panels = thirds.map((defaultSize) => ({ defaultSize, collapsible: true }));
  const equal = resized(thirds, panels, -70, { handle: 1, redistribute: "equal" });

  expect(equal).toEqual({
    sizes: [0, 0, "100%"],
    toggled: [
      { index: 0, collapsed: true },
      { index: 1, collapsed: true },
    ],
  });
  const nearlyEqual = [33.333, 33.333, 33.334];
  expect(resized(nearlyEqual, panels, 100, { redistribute: "equal" })).toEqual({
    sizes: [100, 0, 0],
    toggled: [
      { index: 1, collapsed: true },
      { index: 2, collapsed: true },
    ],
  });
  expect(resized([30, 70], [free, free], -30 + 1e-7)).toEqual({
    sizes: [0, 100],
    toggled: [{ index: 0, collapsed: true }],
  });
  const fixed = ["25rem", "600px"] as const;
  expect(resized(fixed, [free, free], -400 + 1e-7, { container: 1000 })).toEqual({
    sizes: ["0rem", "1000px"],
    toggled: [{ index: 0, collapsed: true }],
  });
});

test("a flexible pane that fixed ones leave no room keeps its weight, and is not told as collapsed", () => {
  const panels = [{ defaultSize: "600px" }, { defaultSize: "600px" }, free] as const;

  expect(resized(["600px", "600px", 25], panels, 50, { container: 1000 }).toggled).toEqual([]);
});

test.each(["nearest", "equal"] as const)(
  "%s takes nothing from a collapsed pane behind the neighbour, and opens a pane at its min or not at all",
  (redistribute) => {
    const closable = { defaultSize: 25, min: 20, collapsible: true };

    expect(resized([50, 50, 0], [free, free, closable], 5, { redistribute }).sizes).toEqual([
      55, 45, 0,
    ]);
    expect(resized([0, 50, 50], [closable, free, free], 1, { redistribute }).sizes[0]).toBe(20);
    const full = { defaultSize: 50, min: 45 };
    expect(resized([0, 50, 50], [closable, full, full], 1, { redistribute })).toEqual({
      sizes: [0, 50, 50],
      toggled: [],
    });
  },
);

test("a collapsed pane stays closed when its neighbour has no space to open it with", () => {
  const panels = [
    { defaultSize: 20, min: 20, collapsible: true },
    { defaultSize: 80, min: 85 },
  ];

  expect(resized([0, 100], panels, 5)).toEqual({ sizes: [0, 100], toggled: [] });
});

test("a function gets copies of the sizes and the resolved panes, and its answer is taken", () => {
  const seen: unknown[] = [];
  const { sizes } = resized([50, 50], [{ defaultSize: 50, min: 10 }, free], 5, {
    redistribute: (input) => {
      seen.push(structuredClone(input));
      input.sizes[0] = 1;
      return [60, 40];
    },
  });

  expect(sizes).toEqual([60, 40]);
  expect(seen).toEqual([
    {
      sizes: [50, 50],
      panels: [
        { defaultSize: 50, min: 10, max: 100, collapsible: false, collapseThreshold: 10 },
        { defaultSize: 25, min: 0, max: 100, collapsible: false, collapseThreshold: 0 },
      ],
      handleIndex: 0,
      delta: 5,
    },
  ]);
});

type Ask = { collapse: number } | { expand: number } | { handle: number; by: number };

function afterAll(
  panels: readonly SplitterPanel[],
  asks: readonly Ask[],
  { container, sizes }: { container?: number; sizes?: readonly SplitterPaneSize[] } = {},
) {
  const ruler = container === undefined ? undefined : { container, rem: 16 };
  const memories = new Map<number, PaneMemory>();
  let current = sizes ?? panels.map(({ defaultSize }) => defaultSize);
  let toggled: readonly PaneToggle[] = [];
  const answerTo = (ask: Ask) => {
    if ("collapse" in ask) return collapsedPane(current, panels, ask.collapse, ruler);
    if ("expand" in ask) {
      return expandedPane(current, panels, ask.expand, ruler, memories.get(ask.expand));
    }
    const resize = { from: current, current, panels, handle: ask.handle, ruler };
    return resizedPanes(resize, ask.by, undefined);
  };
  for (const ask of asks) {
    const change = answerTo(ask);
    for (const memory of change?.remembered ?? []) memories.set(memory.pane, memory);
    current = change?.sizes ?? current;
    toggled = change?.toggled ?? [];
  }
  return { sizes: current, toggled };
}

const closable = (defaultSize: SplitterPaneSize, min?: SplitterPaneSize): SplitterPanel => ({
  defaultSize,
  min,
  collapsible: true,
});

test("a collapse gives the space to the pane before, or to the one after the first, and an expand takes it back", () => {
  const panels = [closable(30, 10), { defaultSize: 40, min: 25 }, closable(30, 10)];
  const sizesAfter = (...asks: Ask[]) => afterAll(panels, asks).sizes;

  expect(sizesAfter({ collapse: 0 })).toEqual([0, 70, 30]);
  expect(sizesAfter({ collapse: 2 })).toEqual([30, 70, 0]);
  expect(sizesAfter({ collapse: 0 }, { expand: 0 })).toEqual([30, 40, 30]);
  expect(collapsedPane([30, 40, 30], panels, 1, undefined)).toBeUndefined();
  expect(collapsedPane([0, 70, 30], panels, 0, undefined)).toBeUndefined();
  expect(expandedPane([30, 40, 30], panels, 0, undefined, undefined)).toBeUndefined();
  expect(expandedPane([0, 70, 30], panels, 0, undefined, undefined)?.sizes).toEqual([30, 40, 30]);
});

test("a pane with no other pane to take its space does not collapse", () => {
  expect(collapsedPane([100], [closable(100)], 0, undefined)).toBeUndefined();
  expect(collapsedPane([100], [closable(100)], 0, { container: 1000, rem: 16 })).toBeUndefined();
});

test("an expand takes the space first from the pane that got it, and then from both neighbours", () => {
  const panels = [{ defaultSize: 30, min: 10 }, closable(40, 20), { defaultSize: 30, min: 10 }];
  const close: Ask = { handle: 1, by: -30 };

  expect(afterAll(panels, [close]).sizes).toEqual([30, 0, 70]);
  expect(afterAll(panels, [close, { expand: 1 }]).sizes).toEqual([30, 40, 30]);
  expect(afterAll(panels, [close, { handle: 0, by: 25 }, { expand: 1 }]).sizes).toEqual([
    30, 40, 30,
  ]);
});

test("an expanded pane is between its min and its max, and stays shut when its min does not fit", () => {
  const side = (defaultSize: number, min = 0) => ({ defaultSize, min });

  expect(afterAll([side(50), closable(0, 20), side(50)], [{ expand: 1 }]).sizes).toEqual([
    30, 20, 50,
  ]);
  expect(
    afterAll([{ ...closable(30, 10), max: 35 }, side(70)], [{ collapse: 0 }, { expand: 0 }], {
      sizes: [50, 50],
    }).sizes,
  ).toEqual([35, 65]);
  expect(afterAll([side(20, 15), closable(0, 20), side(80, 70)], [{ expand: 1 }])).toEqual({
    sizes: [20, 0, 80],
    toggled: [],
  });
});

test("each pane keeps its own size from before it shut, and an expand tells every pane it shuts", () => {
  const panels = [closable(30, 10), { defaultSize: 40, min: 10 }, closable(30, 10)];

  expect(
    afterAll(panels, [{ handle: 0, by: -10 }, { collapse: 0 }, { collapse: 2 }, { expand: 0 }])
      .sizes,
  ).toEqual([20, 80, 0]);
  expect(
    afterAll([{ defaultSize: 20 }, closable(0, 20), { defaultSize: 80 }], [{ expand: 1 }]),
  ).toEqual({
    sizes: [0, 20, 80],
    toggled: [
      { index: 0, collapsed: true },
      { index: 1, collapsed: false },
    ],
  });
});

test("in pixels a collapse and an expand give every pane back what it declared", () => {
  const back = (panels: readonly SplitterPanel[], pane: number) =>
    afterAll(panels, [{ collapse: pane }, { expand: pane }], { container: 1000 }).sizes;

  expect(back([closable("800px"), { defaultSize: "800px" }], 0)).toEqual(["800px", "800px"]);
  expect(
    back([{ defaultSize: "200px" }, closable(50), { defaultSize: 25 }, { defaultSize: 25 }], 1),
  ).toEqual(["200px", 40, 20, 20]);
});

test("a flexible pane takes the space no pane uses before it takes from a fixed one", () => {
  const panels = [{ defaultSize: "400px" }, closable(50)] as const;

  expect(
    expandedPane(["400px", 0], panels, 1, { container: 1000, rem: 16 }, undefined)?.sizes,
  ).toEqual(["400px", 50]);
});

test("a size remembered with no container to measure is given back once there is one", () => {
  const panels = [closable("240px"), { defaultSize: 60 }];
  const sizes = ["300px", 60] as const;
  const memory = collapsedPane(sizes, panels, 0, { container: 0, rem: 16 })?.remembered[0];

  expect(expandedPane(["0px", 60], panels, 0, { container: 1000, rem: 16 }, memory)?.sizes[0]).toBe(
    "300px",
  );
});

test("with no container to measure, only the pane itself collapses and expands", () => {
  const ruler = { container: 0, rem: 16 };
  const panels = [
    { defaultSize: "10rem", collapsible: true },
    { defaultSize: "200px", collapsible: true },
    { defaultSize: "50%", collapsible: true },
    { defaultSize: 50, collapsible: true },
  ] as const;
  const sizes = panels.map(({ defaultSize }) => defaultSize);

  expect(panels.map((_panel, index) => collapsedPane(sizes, panels, index, ruler)?.sizes)).toEqual([
    ["0rem", "200px", "50%", 50],
    ["10rem", "0px", "50%", 50],
    ["10rem", "200px", "0%", 50],
    ["10rem", "200px", "50%", 0],
  ]);
  expect(expandedPane(["0rem", "200px", 50, 50], panels, 0, ruler, undefined)?.sizes).toEqual([
    "10rem",
    "200px",
    50,
    50,
  ]);
});

test("a drag belongs to the pointer that pressed, and takes the release position or the last move", () => {
  const held = { pointer: 1, moved: true };
  const nothing = { ends: false, starts: false, resizesTo: "nothing" };

  expect(gripAfter(undefined, { kind: "press", pointer: 1 })).toEqual({
    grip: { pointer: 1, moved: false },
    ends: false,
    starts: true,
    resizesTo: "nothing",
  });
  for (const kind of ["press", "move", "release", "cancel"] as const) {
    expect(gripAfter(held, { kind, pointer: 2 })).toEqual({ grip: held, ...nothing });
  }
  expect(gripAfter(held, { kind: "release", pointer: 1 }).resizesTo).toBe("thisEvent");
  expect(gripAfter(held, { kind: "cancel", pointer: 1 }).resizesTo).toBe("lastMove");
  expect(gripAfter(held, { kind: "letGo" })).toEqual({
    ...nothing,
    grip: undefined,
    ends: true,
  });
});

const pane = fc.record({
  min: fc.integer({ min: 0, max: 20 }),
  collapsible: fc.boolean(),
  weight: fc.integer({ min: 0, max: 30 }),
});

test("a resize keeps the container full, takes no pane under its min unless it collapses, and leaves the other side of the handle alone", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.array(pane, { minLength: 2, maxLength: 5 }),
      fc.nat(),
      fc.integer({ min: -100, max: 100 }),
      fc.constantFrom(undefined, "nearest", "equal"),
      fc.option(fc.integer({ min: 100, max: 2000 }), { nil: undefined }),
      (drawn, at, delta, redistribute, container) => {
        const total = drawn.reduce((sum, { min, weight }) => sum + min + weight, 0);
        fc.pre(total > 0);
        const percent = (size: number) => (size / total) * 100;
        const panels = drawn.map(({ min, weight, collapsible }) => ({
          defaultSize: percent(min + weight),
          min: percent(min),
          collapsible,
        }));
        const sizes = panels.map(({ defaultSize }) => defaultSize);
        const handle = at % (panels.length - 1);
        const scale = container === undefined ? 1 : container / 100;
        const next = resized(sizes, panels, delta * scale, { handle, redistribute, container });
        const after = next.sizes.map(Number);

        expect(after.reduce((sum, size) => sum + size, 0)).toBeCloseTo(100, 6);
        for (const [index, size] of after.entries()) {
          if (size !== 0) expect(size).toBeGreaterThan(panels[index].min - 0.01);
          else expect(panels[index].collapsible || panels[index].min < 0.01).toBe(true);
        }
        const grower = delta > 0 ? handle : handle + 1;
        const kept = (all: readonly number[]) =>
          all
            .filter((_size, index) => (delta > 0 ? index < handle : index > handle + 1))
            .map((size) => (container === undefined ? size : Number(size.toFixed(6))));
        expect(kept(after)).toEqual(kept(sizes));
        expect(after[grower]).toBeGreaterThan(sizes[grower] - 0.01);
      },
    ),
  );
});
