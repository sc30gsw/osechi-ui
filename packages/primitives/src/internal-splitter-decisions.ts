import {
  declaredSizes,
  isCollapsed,
  isFixed,
  type PanesResize,
  resolvedPanel,
  resolvedSize,
  shrinkToFit,
  type Ruler,
  shownSizes,
  sizeTolerance,
  type SplitterSizes,
  totalOf,
  zeroIn,
} from "#/src/internal-splitter-sizes.ts";
import type { SplitterPanel, SplitterRedistribute, SplitterResolvedPanel } from "#/src/types.ts";

export type PaneToggle = { readonly index: number; readonly collapsed: boolean };

export type PaneMemory = {
  readonly pane: number;
  readonly from: SplitterSizes;
  readonly pixels: number | undefined;
  readonly taker: number;
};

export type PanesChange = {
  readonly sizes: SplitterSizes;
  readonly toggled: readonly PaneToggle[];
  readonly remembered: readonly PaneMemory[];
};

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
  while (wanted - given > sizeTolerance && givers.length > 0) {
    const share = (wanted - given) / givers.length;
    for (const at of givers) {
      const take = Math.min(room[at] - taken[at], share);
      taken[at] += take;
      given += take;
    }
    givers = givers.filter((at) => room[at] - taken[at] > sizeTolerance);
  }
  return taken;
};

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

function betweenNeighbours(resize: Resize): readonly number[] {
  const total = resize.sizes[resize.handle] + resize.sizes[resize.handle + 1];
  if (collapsesAt(resize, resize.handle, resize.sizes[resize.handle] + resize.delta)) {
    return resize.sizes.with(resize.handle, 0).with(resize.handle + 1, total);
  }
  if (collapsesAt(resize, resize.handle + 1, resize.sizes[resize.handle + 1] - resize.delta)) {
    return resize.sizes.with(resize.handle, total).with(resize.handle + 1, 0);
  }
  return movedWithin(resize, resize.panels[resize.handle], resize.panels[resize.handle + 1], total);
}

function withGiverShut(resize: Resize, take: Take): readonly number[] | undefined {
  const grower = growerOf(resize);
  const giver = giverOf(resize);
  const both = resize.sizes[grower] + resize.sizes[giver];
  if (both > resize.panels[grower].max + sizeTolerance) return undefined;
  const panels = resize.panels.map((panel, index) =>
    index === giver ? { ...panel, min: 0 } : panel,
  );
  const withoutMin = borrowed(
    { sizes: resize.sizes, panels, handle: resize.handle, delta: resize.delta },
    take,
  )[giver];
  if (!collapsesAt(resize, giver, withoutMin + sizeTolerance)) return undefined;
  const sizes = resize.sizes.with(grower, both).with(giver, 0);
  const left = askedGrowth(resize) - resize.sizes[giver];
  if (left <= 0) return sizes;
  const delta = Math.sign(resize.delta) * left;
  return borrowed({ sizes, panels: resize.panels, handle: resize.handle, delta }, take);
}

function borrowingFrom(resize: Resize, take: Take): readonly number[] {
  return withGiverShut(resize, take) ?? borrowed(resize, take);
}

function resizedBy(
  resize: Resize,
  redistribute: SplitterRedistribute | undefined,
): readonly number[] {
  if (redistribute === undefined) return betweenNeighbours(resize);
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

function neighbourOf(index: number): number {
  return index === 0 ? 1 : index - 1;
}

function withoutResidue(sizes: readonly number[], shown: readonly number[]): readonly number[] {
  const isResidue = (size: number) => Math.abs(size) <= sizeTolerance;
  const residue = totalOf(sizes.filter(isResidue));
  const growth = sizes.map((size, index) => size - shown[index]);
  const grower = growth.indexOf(Math.max(...growth));
  return sizes.map((size, index) => {
    const kept = isResidue(size) ? 0 : size;
    return index === grower ? kept + residue : kept;
  });
}

type Laid = {
  readonly from: SplitterSizes;
  readonly current: SplitterSizes;
  readonly shown: readonly number[];
  readonly ruler: Ruler | undefined;
};

function changeTo(asked: readonly number[], laid: Laid): PanesChange {
  const next = withoutResidue(asked, laid.shown);
  const sizes = declaredSizes(next, laid.shown, laid.from, laid.ruler);
  const toggled = togglesBetween(laid.current, sizes);
  const takers = next.flatMap((size, index) => (size > laid.shown[index] ? [index] : []));
  const shut = toggled.filter(
    ({ index, collapsed }) => collapsed && !isCollapsed(laid.from[index]),
  );
  return {
    sizes,
    toggled,
    remembered:
      takers.length === 0
        ? []
        : shut.map(({ index }) => ({
            pane: index,
            from: laid.from,
            pixels: laid.ruler && laid.shown[index],
            taker: takers.length === 1 ? takers[0] : neighbourOf(index),
          })),
  };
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
  return changeTo(next, {
    from: resize.from,
    current: resize.current,
    shown,
    ruler: resize.ruler,
  });
}

export function collapsedPane(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  index: number,
  ruler: Ruler | undefined,
): PanesChange | undefined {
  if (!panels[index]?.collapsible || isCollapsed(sizes[index])) return undefined;
  const shown = shownSizes(sizes, ruler);
  const taker = neighbourOf(index);
  if (shown[taker] === undefined) return undefined;
  const isMeasured = ruler?.container !== 0;
  const next = shown.with(taker, shown[taker] + shown[index]).with(index, 0);
  const pixels = isMeasured && ruler ? shown[index] : undefined;
  return {
    sizes: (isMeasured ? declaredSizes(next, shown, sizes, ruler) : sizes).with(
      index,
      zeroIn(sizes[index]),
    ),
    toggled: [{ index, collapsed: true }],
    remembered: [{ pane: index, from: sizes, pixels, taker }],
  };
}

function sizeToRestore(
  sizes: SplitterSizes,
  index: number,
  ruler: Ruler | undefined,
  memory: PaneMemory,
  unused: number,
): number {
  const share = shownSizes(memory.from, ruler)[index];
  if (ruler === undefined) return share;
  if (isFixed(sizes[index]))
    return resolvedSize(memory.from[index], ruler) * shrinkToFit(sizes, ruler);
  const isLentByFixed = memory.pixels !== undefined && isFixed(sizes[memory.taker]);
  return isLentByFixed ? Math.min(share, memory.pixels + unused) : share;
}

export function expandedPane(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  index: number,
  ruler: Ruler | undefined,
  memory: PaneMemory | undefined,
): PanesChange | undefined {
  if (!panels[index]?.collapsible || !isCollapsed(sizes[index])) return undefined;
  if (ruler?.container === 0) {
    const alone = sizes.with(index, memory?.from[index] ?? panels[index].defaultSize);
    return { sizes: alone, toggled: togglesBetween(sizes, alone), remembered: [] };
  }
  const shown = shownSizes(sizes, ruler);
  const resolved = panels.map((panel) => resolvedPanel(panel, ruler));
  const { defaultSize, min, max } = resolved[index];
  const takesUnused = ruler !== undefined && !isFixed(sizes[index]);
  const unused = takesUnused ? Math.max(0, ruler.container - totalOf(shown)) : 0;
  const held =
    memory === undefined || memory.pixels === 0
      ? defaultSize
      : sizeToRestore(sizes, index, ruler, memory, unused);
  const wanted = clamp(held, min, max);
  const next = shown.with(index, Math.min(unused, wanted));
  for (const lender of [memory?.taker ?? neighbourOf(index), index - 1, index + 1]) {
    if (resolved[lender] === undefined) continue;
    const taken = clamp(wanted - next[index], 0, Math.max(0, next[lender] - resolved[lender].min));
    next[index] += taken;
    next[lender] -= taken;
  }
  if (next[index] <= 0 || next[index] < min - sizeTolerance) return undefined;
  return changeTo(next, { from: sizes, current: sizes, shown, ruler });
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
