import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  collapsedPane,
  expandedPane,
  fittedPanes,
  gripAfter,
  type GripSignal,
  type PaneMemory,
  type PaneToggle,
  panesAtEnd,
  reachOfHandle,
  resetPanes,
  resizedPanes,
} from "#/src/internal-splitter-decisions.ts";
import type { HandleEnd } from "#/src/internal-splitter-sizes.ts";
import type { SplitterPanel, SplitterPaneSize, SplitterRedistribute } from "#/src/types.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const free: SplitterPanel = { defaultSize: 25 };

const states = (toggled: readonly PaneToggle[]) =>
  toggled.map(({ index, collapsed }) => ({ index, collapsed }));

const rulerOf = (container: number | undefined) =>
  container === undefined ? undefined : { container, rem: 16 };

function resized(
  sizes: readonly SplitterPaneSize[],
  panels: readonly SplitterPanel[],
  delta: number,
  settings: { handle?: number; redistribute?: SplitterRedistribute; container?: number } = {},
) {
  const { handle = 0, redistribute, container } = settings;
  const { sizes: next, toggled } = resizedPanes(
    { from: sizes, current: sizes, panels, handle, ruler: rulerOf(container) },
    delta,
    redistribute,
  );
  return { sizes: next, toggled: states(toggled) };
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
  expect(resized([0, 100], panels, 9)).toEqual({ sizes: [0, 100], toggled: [] });
  expect(resized([0, 100], panels, -5)).toEqual({ sizes: [0, 100], toggled: [] });
  expect(resized([0, 100], panels, 10)).toEqual({
    sizes: [20, 80],
    toggled: [{ index: 0, collapsed: false }],
  });
});

test("a pane that collapses gives its space to the nearest panes, each up to its max, and stays open when they cannot hold it", () => {
  const closable: SplitterPanel = { defaultSize: 20, min: 10, collapsible: true };
  const panels = (max: number) => [
    { defaultSize: 40, max: 50 },
    closable,
    { defaultSize: 40, max },
  ];
  const collapsed = (max: number) => collapsedPane([40, 20, 40], panels(max), 1, undefined)?.sizes;

  expect(resized([40, 20, 40], panels(100), 50).sizes).toEqual([50, 0, 50]);
  expect(collapsed(100)).toEqual([50, 0, 50]);
  expect(resized([40, 20, 40], panels(40), 50).sizes).toEqual([50, 10, 40]);
  expect(collapsed(40)).toBeUndefined();
  expect(collapsedPane([0, 50, 50], [closable, closable, free], 1, undefined)?.sizes).toEqual([
    0, 0, 100,
  ]);
});

test("a collapsed pane does not open by taking a pane under its min", () => {
  const panels = [
    { defaultSize: 20, min: 12, max: 50 },
    { defaultSize: 32, min: 10, collapsible: true },
    { defaultSize: 48, min: 10 },
  ];

  expect(resized([20, 0, 80], panels, -15).sizes).toEqual([20, 0, 80]);
  expect(resized([30, 0, 70], panels, -10).sizes).toEqual([20, 10, 70]);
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

test("nearest and equal shut a collapsible neighbour asked to go under its threshold, and take what is still asked from the panes behind it", () => {
  const [side, middle] = [
    { defaultSize: 30, min: 10 },
    { defaultSize: 40, min: 20, collapsible: true },
  ];
  const panels = [side, middle, side];
  const to = (redistribute: SplitterRedistribute, delta: number, panes: SplitterPanel[] = panels) =>
    resized([30, 40, 30], panes, delta, { redistribute }).sizes;

  for (const redistribute of ["nearest", "equal"] as const) {
    expect(resized([30, 40, 30], panels, 25, { redistribute })).toEqual({
      sizes: [70, 0, 30],
      toggled: [{ index: 1, collapsed: true }],
    });
    expect(to(redistribute, 55)).toEqual([85, 0, 15]);
  }
  expect(to("nearest", 20)).toEqual([50, 20, 30]);
  expect(to("nearest", 25, [{ ...side, max: 60 }, middle, side])).toEqual([60, 0, 40]);
  expect(to("nearest", 25, [side, { ...middle, collapseThreshold: 10 }, side])).toEqual([
    55, 20, 25,
  ]);
});

test("nearest and equal open a shut neighbour at its min, and go on past it when the handle asks it for space", () => {
  const panels = [
    free,
    { defaultSize: 30, min: 15, collapsible: true },
    { defaultSize: 30, min: 10 },
  ];
  const shut = [50, 0, 50];
  for (const redistribute of ["nearest", "equal"] as const) {
    expect(resized(shut, panels, 20, { redistribute }).sizes).toEqual([70, 0, 30]);
    expect(resized(shut, panels, -10, { redistribute }).sizes).toEqual(shut);
    expect(resized(shut, panels, -15, { redistribute }).sizes).toEqual([35, 15, 50]);
  }
  expect(resized(shut, panels, 20).sizes).toEqual(shut);
});

test("every pane that a resize shuts or opens is told, in the order of the panes", () => {
  const panels = [free, free, free].map((panel) => ({ ...panel, collapsible: true }));
  const told = (redistribute: SplitterRedistribute) =>
    resized([30, 30, 40], panels, 70, { redistribute });
  const expected = {
    sizes: [100, 0, 0],
    toggled: [
      { index: 1, collapsed: true },
      { index: 2, collapsed: true },
    ],
  };

  const shutsBehind = resized([40, 30, 30], [free, { defaultSize: 30, min: 10 }, panels[2]], 60, {
    redistribute: "nearest",
  });

  expect(shutsBehind).toEqual({ sizes: [90, 10, 0], toggled: [{ index: 2, collapsed: true }] });
  expect(told(() => [100, 0, 0])).toEqual(expected);
  expect(resized([50, 0, 50], panels, 1, { redistribute: () => [0, 40, 60] }).toggled).toEqual([
    { index: 0, collapsed: true },
    { index: 1, collapsed: false },
  ]);
});

test("a pane that a resize leaves only a rounding error is shut and told, and the panes still fill the container", () => {
  const thirds = [33.333333333333336, 25, "41.666666666666664%"] as const;
  const open = thirds.map((defaultSize) => ({ defaultSize }));
  const [first, , last] = open;
  const closable = { defaultSize: 25, collapsible: true };

  expect(
    resized(thirds, [{ ...first, collapsible: true }, open[1], last], -70, {
      handle: 1,
      redistribute: "equal",
    }),
  ).toEqual({ sizes: [0, 0, "100%"], toggled: [{ index: 0, collapsed: true }] });
  expect(
    resized([33.333, 33.333, 33.334], [free, free, closable], 100, { redistribute: "equal" }),
  ).toEqual({ sizes: [100, 0, 0], toggled: [{ index: 2, collapsed: true }] });
  expect(resized([30, 70], [closable, free], -30 + 1e-7)).toEqual({
    sizes: [0, 100],
    toggled: [{ index: 0, collapsed: true }],
  });
  const fixed = ["25rem", "600px"] as const;
  expect(resized(fixed, [closable, free], -400 + 1e-7, { container: 1000 })).toEqual({
    sizes: ["0rem", "1000px"],
    toggled: [{ index: 0, collapsed: true }],
  });
});

test("a flexible pane that fixed ones leave no room keeps its weight, and is not told as collapsed", () => {
  const closable = { ...free, collapsible: true };
  const panels = [{ defaultSize: "600px" }, { defaultSize: "600px" }, closable] as const;

  expect(resized(["600px", "600px", 25], panels, 50, { container: 1000 }).toggled).toEqual([]);
});

test.each(["nearest", "equal"] as const)(
  "%s takes nothing from a collapsed pane behind the neighbour, and opens a pane at its min or not at all",
  (redistribute) => {
    const closable = { defaultSize: 25, min: 20, collapsible: true };

    expect(resized([50, 50, 0], [free, free, closable], 5, { redistribute }).sizes).toEqual([
      55, 45, 0,
    ]);
    expect(resized([0, 50, 50], [closable, free, free], 20, { redistribute }).sizes[0]).toBe(20);
    expect(resized([0, 50, 50], [closable, free, free], 19, { redistribute }).sizes[0]).toBe(0);
    const full = { defaultSize: 50, min: 45 };
    expect(resized([0, 50, 50], [closable, full, full], 20, { redistribute })).toEqual({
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

  expect(resized([0, 100], panels, 25)).toEqual({ sizes: [0, 100], toggled: [] });
});

test("a neighbour that shuts to open a pane gives its space to the pane on its other side", () => {
  const panels = [
    { defaultSize: 0, collapsible: true },
    { defaultSize: 25, collapsible: true, min: 20 },
    { defaultSize: 75 },
  ];

  expect(resized([0, 25, 75], panels, 10)).toEqual({
    sizes: [0, 0, 100],
    toggled: [{ index: 1, collapsed: true }],
  });
});

test("a collapsed pane whose min in pixels is past its max in shares stays closed", () => {
  const panels = [
    { defaultSize: "200px", min: "200px", max: 30, collapsible: true },
    { defaultSize: 70 },
  ] as const;
  const shut = ["0px", 100] as const;
  const ruler = { container: 400, rem: 16 };
  const resize = { from: shut, current: shut, panels, handle: 0, ruler };

  for (const redistribute of [undefined, "nearest", "equal"] as const) {
    expect(resizedPanes(resize, 220, redistribute)).toEqual({ sizes: shut, toggled: [] });
    expect(panesAtEnd(resize, "last", redistribute)).toEqual({ sizes: shut, toggled: [] });
  }
  expect(expandedPane(shut, panels, 0, ruler, undefined)).toBeUndefined();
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
  const ruler = rulerOf(container);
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
    for (const toggle of change?.toggled ?? []) {
      if (toggle.collapsed) memories.set(toggle.index, toggle.memory);
      else memories.delete(toggle.index);
    }
    current = change?.sizes ?? current;
    toggled = change?.toggled ?? [];
  }
  return { sizes: current, toggled: states(toggled) };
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
  expect(afterAll([closable(20), closable(0, 20), { defaultSize: 80 }], [{ expand: 1 }])).toEqual({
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
  ).toEqual(["400px", 60]);
});

test("a size remembered with no container to measure is given back once there is one", () => {
  const panels = [closable("240px"), { defaultSize: 60 }];
  const sizes = ["300px", 60] as const;
  const shut = collapsedPane(sizes, panels, 0, { container: 0, rem: 16 })?.toggled[0];
  const memory = shut?.collapsed ? shut.memory : undefined;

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

test("the reach of a handle is where its neighbours, or with sharing the panes behind them, let it go, and Home and End go there", () => {
  const panels = [30, 30, 40].map((defaultSize) => ({ defaultSize, min: 10 }));
  const reached = (redistribute: SplitterRedistribute | undefined, handle: number) => {
    const sizes = [30, 30, 40];
    const { min, max } = reachOfHandle(
      { sizes, panels: panels.map(resolved), collapsed: [false, false, false] },
      handle,
      redistribute,
    );
    const at = (end: HandleEnd) =>
      panesAtEnd(
        { from: sizes, current: sizes, panels, handle, ruler: undefined },
        end,
        redistribute,
      ).sizes[handle];
    expect([at("first"), at("last")]).toEqual([min, max]);
    return [min, max];
  };
  const resolved = ({ defaultSize, min }: { defaultSize: number; min: number }) => ({
    defaultSize,
    min,
    max: 100,
    collapsible: false,
    collapseThreshold: min,
  });

  expect(reached(undefined, 0)).toEqual([10, 50]);
  expect(reached("nearest", 0)).toEqual([10, 80]);
  expect(reached("equal", 1)).toEqual([10, 60]);
});

test("Home does not collapse a pane or open one, and a function is asked for the end of the pane's own range", () => {
  const panels = [{ defaultSize: 30, min: 20, collapsible: true }, free];
  const at = (from: number[], end: HandleEnd, redistribute?: SplitterRedistribute) =>
    panesAtEnd({ from, current: from, panels, handle: 0, ruler: undefined }, end, redistribute)
      .sizes;
  const asked: number[] = [];

  expect(at([30, 70], "first")).toEqual([20, 80]);
  expect(at([0, 100], "first")).toEqual([0, 100]);
  expect(at([0, 100], "last")).toEqual([100, 0]);
  for (const end of ["first", "last"] as const) {
    at([30, 70], end, ({ sizes, delta }) => {
      asked.push(delta);
      return sizes;
    });
  }
  expect(asked).toEqual([-10, 70]);
});

test("a reset shares what the two panes have in the ratio of their defaults, and does nothing when they cannot hold it", () => {
  const reset = (from: number[], panels: readonly SplitterPanel[]) =>
    resetPanes({ from, current: from, panels, handle: 0, ruler: undefined }).sizes;
  const [thirty, ten, sixty] = [30, 10, 60].map((defaultSize) => ({ defaultSize }));

  expect(reset([20, 60, 20], [thirty, ten, sixty])).toEqual([60, 20, 20]);
  expect(reset([20, 60, 20], [{ defaultSize: 0 }, { defaultSize: 0 }, sixty])).toEqual([
    40, 40, 20,
  ]);
  const capped = { defaultSize: 50, max: 30 };
  expect(reset([40, 60], [capped, capped])).toEqual([40, 60]);
});

test("panes that a smaller container puts past their limits take or give the space of the others, but for a collapsed one", () => {
  const fitted = (sizes: SplitterPaneSize[], panels: readonly SplitterPanel[], container: number) =>
    fittedPanes(sizes, panels, { container, rem: 16 });
  const capped = { defaultSize: "240px", min: "160px", max: "50%" } as const;

  expect(fitted(["240px", 100], [capped, { defaultSize: 100 }], 400)).toEqual(["200px", 50]);
  expect(fitted(["240px", 100], [capped, { defaultSize: 100 }], 1000)).toEqual(["240px", 100]);
  const least = { defaultSize: 100, min: "100px" } as const;
  expect(fitted(["300px", 100], [{ defaultSize: "300px" }, least], 300)[0]).toBe("200px");
  expect(
    fitted(["240px", 0], [capped, { defaultSize: 50, min: 40, collapsible: true }], 400),
  ).toEqual(["200px", 0]);
});

test("a container that shrinks past every min and widens again leaves the sizes it found there", () => {
  const side = { defaultSize: "240px", min: "160px" } as const;
  const panels = [side, { defaultSize: 100 }, side];
  let sizes: readonly SplitterPaneSize[] = ["240px", 100, "240px"];
  for (let container = 400; container >= 240; container -= 1) {
    sizes = fittedPanes(sizes, panels, { container, rem: 16 });
  }
  expect(sizes.map(String).map(Number.parseFloat)).toEqual([240, 100, 240]);
});

test("a drag belongs to the pointer that pressed, and resizes from the first event away from the press", () => {
  const held = { pointer: 1, resizing: true, waits: true };
  const nothing = { starts: false, resizes: false, ends: false };
  const after = (grip: typeof held | undefined, kind: GripSignal["kind"], isAway = true) =>
    gripAfter(grip, { kind, pointer: 1, isAway });
  const pressed = { ...held, resizing: false };

  expect(after(undefined, "press")).toEqual({
    ...nothing,
    grip: { pointer: 1, resizing: false, waits: false },
  });
  for (const kind of ["press", "move", "release", "cancel"] as const) {
    expect(gripAfter(held, { kind, pointer: 2, isAway: true })).toEqual({ ...nothing, grip: held });
  }
  expect(after(pressed, "release", false)).toEqual({ ...nothing, grip: undefined });
  expect(after(pressed, "release")).toEqual({
    grip: undefined,
    starts: true,
    resizes: true,
    ends: true,
  });
  expect(after(held, "release", false)).toEqual({
    grip: undefined,
    starts: false,
    resizes: true,
    ends: true,
  });
  for (const kind of ["cancel", "letGo"] as const) {
    expect(after(held, kind)).toEqual({ ...nothing, grip: undefined, ends: true });
    expect(after(pressed, kind)).toEqual({ ...nothing, grip: undefined });
  }
});

const pane = fc.record({
  min: fc.integer({ min: 0, max: 20 }),
  collapsible: fc.boolean(),
  weight: fc.integer({ min: 0, max: 30 }),
});

test("a resize keeps the container full, takes no pane under its min unless it collapses, and leaves the panes behind an open one alone", async (context) => {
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
        const isOpened = panels[grower].collapsible && sizes[grower] === 0;
        if (!isOpened) expect(kept(after)).toEqual(kept(sizes));
        expect(after[grower]).toBeGreaterThan(sizes[grower] - 0.01);
        const isShut = (index: number) => panels[index].collapsible && after[index] === 0;
        expect(next.toggled).toEqual(
          panels.flatMap((panel, index) =>
            panel.collapsible && isShut(index) !== (sizes[index] === 0)
              ? [{ index, collapsed: isShut(index) }]
              : [],
          ),
        );
      },
    ),
  );
});

test("a collapse gives the space to the nearest pane, before the ones behind it", () => {
  const panels = [free, free, { ...free, collapsible: true }, free];

  expect(collapsedPane([25, 25, 25, 25], panels, 2, undefined)?.sizes).toEqual([25, 50, 0, 25]);
});

test("a handle between two panes that have less than their mins together moves nothing", () => {
  const panels = [{ defaultSize: 10, min: 20 }, { defaultSize: 10, min: 20 }, free];

  expect(resized([10, 10, 80], panels, 5).sizes).toEqual([10, 10, 80]);
});

test("nearest does not shut a neighbour whose space leaves the growing pane under its min", () => {
  const panels = [
    { defaultSize: 5, min: 20 },
    { defaultSize: 5, min: 5, collapsible: true, collapseThreshold: 5 },
    { defaultSize: 90 },
  ];

  expect(resized([5, 5, 90], panels, 5, { redistribute: "nearest" })).toEqual({
    sizes: [20, 5, 75],
    toggled: [],
  });
});

test("a pane under its threshold that a handle makes larger does not collapse", () => {
  const panels = [{ defaultSize: 8, collapsible: true, collapseThreshold: 10 }, free];

  expect(resized([8, 92], panels, 1)).toEqual({ sizes: [9, 91], toggled: [] });
});

test("a function is not asked for a handle that did not move", () => {
  const asked: number[] = [];
  const redistribute: SplitterRedistribute = ({ sizes, delta }) => {
    asked.push(delta);
    return sizes;
  };

  expect(resized([50, 50], [free, free], 0, { redistribute }).sizes).toEqual([50, 50]);
  expect(asked).toEqual([]);
});

test("the reach of a handle is the first pane's own range with a function, and its size when no pane follows", () => {
  const pane = { defaultSize: 50, max: 90, collapsible: false, collapseThreshold: 0 };
  const panes = {
    sizes: [40, 60],
    panels: [
      { ...pane, min: 5 },
      { ...pane, min: 30 },
    ],
    collapsed: [false, false],
  };

  expect(reachOfHandle(panes, 0, ({ sizes }) => sizes)).toEqual({ min: 5, max: 90 });
  expect(reachOfHandle(panes, 0, undefined)).toEqual({ min: 10, max: 70 });
  expect(reachOfHandle(panes, 1, undefined)).toEqual({ min: 60, max: 60 });
});

test("a pane that is not there does not collapse or expand", () => {
  expect(collapsedPane([50, 50], [free, free], 2, undefined)).toBeUndefined();
  expect(expandedPane([50, 50], [free, free], 2, undefined, undefined)).toBeUndefined();
});

test("with no container to measure, an expand is told", () => {
  const panels: readonly SplitterPanel[] = [{ defaultSize: "200px", collapsible: true }, free];

  expect(expandedPane(["0px", 25], panels, 0, rulerOf(0), undefined)?.toggled).toEqual([
    { index: 0, collapsed: false },
  ]);
});

test("a flexible pane that shut while fixed ones left it no room opens at its default size", () => {
  const panels: readonly SplitterPanel[] = [
    { defaultSize: "500px" },
    { defaultSize: 50, collapsible: true },
  ];
  const shut = collapsedPane(["1000px", 50], panels, 1, rulerOf(1000));
  const toggle = shut?.toggled[0];
  if (!shut || !toggle?.collapsed) throw new Error("the pane did not shut");

  expect(expandedPane(shut.sizes, panels, 1, rulerOf(1000), toggle.memory)?.sizes[0]).toBe("500px");
});

test("a pane less than a hundredth of a pixel past its limit keeps the sizes as they were given", () => {
  const sizes = ["200px", 100] as const;
  const panels: readonly SplitterPanel[] = [{ defaultSize: "200px", min: "200.005px" }, free];

  expect(fittedPanes(sizes, panels, { container: 1000, rem: 16 })).toBe(sizes);
});

test("a handle opens a shut pane while a pane it does not touch is shut", () => {
  const side: SplitterPanel = { defaultSize: 0, min: 10, collapsible: true };

  expect(resized([0, 100, 0], [side, free, side], 20)).toEqual({
    sizes: [20, 80, 0],
    toggled: [{ index: 0, collapsed: false }],
  });
});

test("panes with exactly the space of their mins, or of their maxes, still move to them", () => {
  const least = [
    { defaultSize: 0, min: 20 },
    { defaultSize: 100, min: 80 },
  ];
  const most = [{ defaultSize: 0, max: 0 }, { defaultSize: 100 }];
  const reset = (from: number[], panels: readonly SplitterPanel[]) =>
    resetPanes({ from, current: from, panels, handle: 0, ruler: undefined }).sizes;

  expect(resized([0, 100], least, 30).sizes).toEqual([20, 80]);
  expect(reset([10, 90], most)).toEqual([0, 100]);
});

const endsThatStay: readonly [
  string,
  HandleEnd,
  number[],
  readonly SplitterPanel[],
  SplitterRedistribute?,
][] = [
  ["the pane before it is empty", "first", [30, 0, 70], [free, free, free], "nearest"],
  [
    "Home would make the pane before it larger",
    "first",
    [20, 80],
    [{ defaultSize: 50, min: 40 }, free],
  ],
  [
    "End would make the pane before it smaller",
    "last",
    [30, 70],
    [free, { defaultSize: 50, min: 80 }],
  ],
];

for (const [what, end, from, panels, redistribute] of endsThatStay) {
  test(`a handle asked for its end stays where ${what}`, () => {
    const handle = from.length - 2;
    const resize = { from, current: from, panels, handle, ruler: undefined };

    expect(panesAtEnd(resize, end, redistribute).sizes).toEqual(from);
  });
}

test("a handle takes a pane whose min is past its max to the max, whether or not a pane is shut", () => {
  const panels = [
    { defaultSize: 50, collapsible: true },
    { defaultSize: 40, min: 35, max: 25 },
    { defaultSize: 0 },
  ];

  expect(resized([10, 10, 80], panels, -80, { handle: 1 }).sizes).toEqual([10, 25, 65]);
  expect(resized([0, 10, 90], panels, -90, { handle: 1 }).sizes).toEqual([0, 25, 75]);
});

test("nearest shuts a neighbour whose whole space the handle asks for, where the other pane then has exactly its min or its max", () => {
  const half: SplitterPanel = { defaultSize: 50, min: 10, collapsible: true };
  const second = (min: number) =>
    resized([50, 50], [{ defaultSize: 50, min }, half], 50, { redistribute: "nearest" });
  const shut = { sizes: [100, 0], toggled: [{ index: 1, collapsed: true }] };

  expect(second(0)).toEqual(shut);
  expect(second(100)).toEqual(shut);
});

test("nearest opens a shut pane with all the space of its neighbour, and shuts that one", () => {
  const panels = [
    { defaultSize: 40, collapsible: true },
    { defaultSize: 60, min: 25, collapsible: true },
  ];

  expect(resized([0, 100], panels, 100, { redistribute: "nearest" })).toEqual({
    sizes: [100, 0],
    toggled: [
      { index: 0, collapsed: false },
      { index: 1, collapsed: true },
    ],
  });
});

test("panes whose mins fill the container exactly are put on them", () => {
  const panels: readonly SplitterPanel[] = [
    { defaultSize: "400px", min: "200px" },
    { defaultSize: "400px", min: "300px" },
  ];

  expect(fittedPanes(["400px", 80], panels, { container: 500, rem: 16 })).toEqual(["200px", 60]);
});

test("a pane that shut in a wide container and has no room in a narrow one stays shut there", () => {
  const panels: readonly SplitterPanel[] = [
    { defaultSize: 25, collapsible: true },
    { defaultSize: "100px" },
  ];
  const shut = collapsedPane([80, "400px"], panels, 0, rulerOf(1000));
  const toggle = shut?.toggled[0];
  if (!shut || !toggle?.collapsed) throw new Error("the pane did not shut");

  expect(expandedPane(shut.sizes, panels, 0, rulerOf(400), toggle.memory)).toBeUndefined();
});

test("a function that answers with a size for a pane that is not there resizes the ones that are", () => {
  const redistribute = () => [50, 50, 0];

  expect(resized([20, 80], [free, free], 30, { redistribute }).sizes.slice(0, 2)).toEqual([50, 50]);
});
