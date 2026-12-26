import {
  declaredSizes,
  inUnitOf,
  isCollapsed,
  type PanesResize,
  resolvedPanel,
  resolvedSize,
  type Ruler,
  shownSizes,
  sizeTolerance,
  type SplitterSizes,
  zeroIn,
} from "#/src/internal-splitter-sizes.ts";
import type {
  SplitterPanel,
  SplitterPaneSize,
  SplitterRedistribute,
  SplitterResolvedPanel,
} from "#/src/types.ts";

export type PaneToggle = { readonly index: number; readonly collapsed: boolean };

export type PanesChange = {
  readonly sizes: SplitterSizes;
  readonly toggled: readonly PaneToggle[];
};

const shareTolerance = 0.001;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

type Resize = {
  readonly sizes: readonly number[];
  readonly panels: readonly SplitterResolvedPanel[];
  readonly handle: number;
  readonly delta: number;
};

function movedWithin(
  resize: Resize,
  before: SplitterResolvedPanel,
  after: SplitterResolvedPanel,
  total: number,
): readonly number[] {
  if (total < before.min + after.min - sizeTolerance) return resize.sizes;
  const size = clamp(
    resize.sizes[resize.handle] + resize.delta,
    Math.max(before.min, total - after.max),
    Math.min(before.max, total - after.min),
  );
  return resize.sizes.with(resize.handle, size).with(resize.handle + 1, total - size);
}

type Take = (room: readonly number[], wanted: number) => readonly number[];

const takenFromNearest: Take = (room, wanted) => {
  let given = 0;
  return room.map((most) => {
    const take = clamp(wanted - given, 0, most);
    given += take;
    return take;
  });
};

const takenEqually: Take = (room, wanted) => {
  const taken = room.map(() => 0);
  let given = 0;
  let givers = room.flatMap((most, at) => (most > 0 ? [at] : []));
  while (wanted - given > shareTolerance && givers.length > 0) {
    const share = (wanted - given) / givers.length;
    for (const at of givers) {
      const take = Math.min(room[at] - taken[at], share);
      taken[at] += take;
      given += take;
    }
    givers = givers.filter((at) => room[at] - taken[at] > shareTolerance);
  }
  return taken;
};

function totalOf(sizes: readonly number[]): number {
  return sizes.reduce((total, size) => total + size, 0);
}

function growerOf(resize: Resize): number {
  return resize.delta > 0 ? resize.handle : resize.handle + 1;
}

function giverOf(resize: Resize): number {
  return resize.delta > 0 ? resize.handle + 1 : resize.handle;
}

function askedGrowth(resize: Resize): number {
  const grower = growerOf(resize);
  return Math.max(Math.abs(resize.delta), resize.panels[grower].min - resize.sizes[grower]);
}

function borrowed(resize: Resize, take: Take): readonly number[] {
  if (resize.delta === 0) return resize.sizes;
  const indexes = Array.from(resize.sizes.keys());
  const grower = growerOf(resize);
  const givers =
    resize.delta > 0
      ? indexes.filter((index) => index > resize.handle)
      : indexes.filter((index) => index <= resize.handle).toReversed();
  const room = givers.map((index) => Math.max(0, resize.sizes[index] - resize.panels[index].min));
  const most = totalOf([resize.sizes[grower], ...room]);
  if (most < resize.panels[grower].min - sizeTolerance) return resize.sizes;
  const growable = resize.panels[grower].max - resize.sizes[grower];
  const taken = take(room, Math.min(askedGrowth(resize), growable));
  return resize.sizes.map((size, index) =>
    index === grower ? size + totalOf(taken) : size - (taken[givers.indexOf(index)] ?? 0),
  );
}

function collapsesAt(resize: Resize, index: number, to: number): boolean {
  return (
    resize.panels[index].collapsible &&
    to < resize.panels[index].collapseThreshold &&
    to < resize.sizes[index]
  );
}

function betweenNeighbours(resize: Resize, before: number, after: number): readonly number[] {
  const total = before + after;
  if (collapsesAt(resize, resize.handle, before + resize.delta)) {
    return resize.sizes.with(resize.handle, 0).with(resize.handle + 1, total);
  }
  if (collapsesAt(resize, resize.handle + 1, after - resize.delta)) {
    return resize.sizes.with(resize.handle, total).with(resize.handle + 1, 0);
  }
  return movedWithin(resize, resize.panels[resize.handle], resize.panels[resize.handle + 1], total);
}

function withGiverShut(resize: Resize, take: Take): readonly number[] | undefined {
  const grower = growerOf(resize);
  const giver = giverOf(resize);
  const both = resize.sizes[grower] + resize.sizes[giver];
  if (both > resize.panels[grower].max + sizeTolerance) return undefined;
  const panels = resize.panels.with(giver, { ...resize.panels[giver], min: 0 });
  const withoutMin = borrowed({ ...resize, panels }, take)[giver];
  if (!collapsesAt(resize, giver, withoutMin + sizeTolerance)) return undefined;
  const sizes = resize.sizes.with(grower, both).with(giver, 0);
  const left = askedGrowth(resize) - resize.sizes[giver];
  if (left <= 0) return sizes;
  return borrowed({ ...resize, sizes, delta: Math.sign(resize.delta) * left }, take);
}

function borrowingFrom(resize: Resize, take: Take): readonly number[] {
  return withGiverShut(resize, take) ?? borrowed(resize, take);
}

function resizedBy(
  resize: Resize,
  redistribute: SplitterRedistribute | undefined,
): readonly number[] {
  if (redistribute === undefined) {
    return betweenNeighbours(resize, resize.sizes[resize.handle], resize.sizes[resize.handle + 1]);
  }
  if (redistribute === "nearest") return borrowingFrom(resize, takenFromNearest);
  if (redistribute === "equal") return borrowingFrom(resize, takenEqually);
  return redistribute({
    sizes: Array.from(resize.sizes),
    panels: resize.panels,
    handleIndex: resize.handle,
    delta: resize.delta,
  });
}

function togglesBetween(from: SplitterSizes, to: SplitterSizes): readonly PaneToggle[] {
  return to
    .map((size, index) => ({ index, collapsed: isCollapsed(size) }))
    .filter(({ index, collapsed }) => collapsed !== isCollapsed(from[index]));
}

export function resizedPanes(
  resize: PanesResize,
  delta: number,
  redistribute: SplitterRedistribute | undefined,
): PanesChange {
  const shown = shownSizes(resize.from, resize.ruler);
  const next = resizedBy(
    {
      sizes: shown,
      panels: resize.panels.map((panel) => resolvedPanel(panel, resize.ruler)),
      handle: resize.handle,
      delta,
    },
    redistribute,
  );
  const sizes = declaredSizes(next, shown, resize.from, resize.ruler);
  return { sizes, toggled: togglesBetween(resize.current, sizes) };
}

function neighbourOf(index: number): number {
  return index === 0 ? 1 : index - 1;
}

export function collapsedPane(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  index: number,
  ruler: Ruler | undefined,
): SplitterSizes | undefined {
  if (!panels[index]?.collapsible || isCollapsed(sizes[index])) return undefined;
  if (ruler?.container === 0) return sizes.with(index, zeroIn(sizes[index]));
  const shown = shownSizes(sizes, ruler);
  const neighbour = neighbourOf(index);
  return shown
    .with(neighbour, shown[neighbour] + shown[index])
    .with(index, 0)
    .map((size, at) => inUnitOf(sizes[at], size, ruler));
}

function sizeToRestore(
  declared: SplitterPaneSize,
  beforeCollapse: SplitterPaneSize | undefined,
): SplitterPaneSize {
  return beforeCollapse === undefined || isCollapsed(beforeCollapse) ? declared : beforeCollapse;
}

export function expandedPane(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  index: number,
  ruler: Ruler | undefined,
  beforeCollapse: SplitterPaneSize | undefined,
): SplitterSizes | undefined {
  if (!panels[index]?.collapsible || !isCollapsed(sizes[index])) return undefined;
  const wanted = sizeToRestore(panels[index].defaultSize, beforeCollapse);
  if (ruler?.container === 0) return sizes.with(index, wanted);
  const shown = shownSizes(sizes, ruler);
  const neighbour = neighbourOf(index);
  const spare = shown[neighbour] - resolvedPanel(panels[neighbour], ruler).min;
  const size = Math.min(resolvedSize(wanted, ruler), spare);
  if (size <= 0) return undefined;
  return shown
    .with(neighbour, shown[neighbour] - size)
    .with(index, size)
    .map((next, at) => inUnitOf(sizes[at], next, ruler));
}

export type Grip = { readonly pointer: number; readonly moved: boolean };

export type GripSignal =
  | { readonly kind: "press"; readonly pointer: number }
  | { readonly kind: "move"; readonly pointer: number }
  | { readonly kind: "release"; readonly pointer: number }
  | { readonly kind: "cancel"; readonly pointer: number }
  | { readonly kind: "frame" }
  | { readonly kind: "letGo" };

type GripStep = {
  readonly grip: Grip | undefined;
  readonly ends: boolean;
  readonly starts: boolean;
  readonly resizesTo: "nothing" | "lastMove" | "thisEvent";
};

const nothingHappens = Object.freeze({ ends: false, starts: false, resizesTo: "nothing" } as const);

const dragEnds = Object.freeze({ grip: undefined, ends: true, starts: false });

export function gripAfter(grip: Grip | undefined, signal: GripSignal): GripStep {
  const stays: GripStep = { grip, ...nothingHappens };
  if (signal.kind === "press") {
    if (grip !== undefined && grip.pointer !== signal.pointer) return stays;
    return {
      grip: { pointer: signal.pointer, moved: false },
      ends: grip !== undefined,
      starts: true,
      resizesTo: "nothing",
    };
  }
  if (grip === undefined) return stays;
  if (signal.kind === "letGo") return { ...dragEnds, resizesTo: "nothing" };
  if (signal.kind === "frame") {
    if (!grip.moved) return stays;
    return { ...stays, grip: { pointer: grip.pointer, moved: false }, resizesTo: "lastMove" };
  }
  if (signal.pointer !== grip.pointer) return stays;
  if (signal.kind === "move") return { ...stays, grip: { pointer: grip.pointer, moved: true } };
  if (signal.kind === "release") return { ...dragEnds, resizesTo: "thisEvent" };
  return { ...dragEnds, resizesTo: grip.moved ? "lastMove" : "nothing" };
}
