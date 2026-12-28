import {
  collapsedPanes,
  declaredSizes,
  type HandleEnd,
  isCollapsed,
  isFixed,
  type PanesResize,
  resolvedSize,
  type Ruler,
  type ShownPanes,
  shownPanes,
  shownSizes,
  sizeTolerance,
  type SplitterSizes,
  totalOf,
  zeroIn,
} from "#/src/internal-splitter-sizes.ts";
import type { SplitterPanel, SplitterRedistribute, SplitterResolvedPanel } from "#/src/types.ts";

export type PaneMemory = {
  readonly from: SplitterSizes;
  readonly wasShown: boolean;
  readonly receivers: readonly number[];
};

export type PaneToggle =
  | { readonly index: number; readonly collapsed: false }
  | { readonly index: number; readonly collapsed: true; readonly memory: PaneMemory };

export type PanesChange = {
  readonly sizes: SplitterSizes;
  readonly toggled: readonly PaneToggle[];
};

type Move = { readonly handle: number; readonly delta: number };

type Share = (room: readonly number[], wanted: number) => readonly number[];

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

const nearestFirst: Share = (room, wanted) => {
  let shared = 0;
  return room.map((most) => {
    const part = clamp(wanted - shared, 0, most);
    shared += part;
    return part;
  });
};

const equally: Share = (room, wanted) => {
  const parts = room.map(() => 0);
  let shared = 0;
  let open = room.flatMap((most, at) => (most > 0 ? [at] : []));
  while (wanted - shared > sizeTolerance && open.length > 0) {
    const share = (wanted - shared) / open.length;
    for (const at of open) {
      const part = Math.min(room[at] - parts[at], share);
      parts[at] += part;
      shared += part;
    }
    open = open.filter((at) => room[at] - parts[at] > sizeTolerance);
  }
  return parts;
};

function roomToGive({ sizes, panels }: ShownPanes, index: number): number {
  return Math.max(0, sizes[index] - panels[index].min);
}

function roomToGrow({ sizes, panels, collapsed }: ShownPanes, index: number): number {
  return collapsed[index] ? 0 : Math.max(0, panels[index].max - sizes[index]);
}

function withParts(
  sizes: readonly number[],
  indexes: readonly number[],
  parts: readonly number[],
  sign: 1 | -1,
): readonly number[] {
  return sizes.map((size, index) => size + sign * (parts[indexes.indexOf(index)] ?? 0));
}

function othersOf({ sizes }: ShownPanes, index: number, first: readonly number[]): number[] {
  const byDistance = Array.from(sizes.keys())
    .filter((other) => other !== index)
    .toSorted((one, other) => Math.abs(one - index) - Math.abs(other - index));
  return [...new Set([...first, ...byDistance])];
}

function emptied(
  panes: ShownPanes,
  index: number,
  first: readonly number[],
): readonly number[] | undefined {
  const receivers = othersOf(panes, index, first);
  const freed = panes.sizes[index];
  const parts = nearestFirst(
    receivers.map((receiver) => roomToGrow(panes, receiver)),
    freed,
  );
  if (receivers.length === 0 || totalOf(parts) < freed - sizeTolerance) return undefined;
  return withParts(panes.sizes, receivers, parts, 1).with(index, 0);
}

function neighboursAsked({ sizes }: ShownPanes, { handle, delta }: Move) {
  return [
    { index: handle, other: handle + 1, to: sizes[handle] + delta },
    { index: handle + 1, other: handle, to: sizes[handle + 1] - delta },
  ];
}

function betweenNeighbours({ sizes, panels }: ShownPanes, move: Move): readonly number[] {
  const [before, after] = [panels[move.handle], panels[move.handle + 1]];
  const total = sizes[move.handle] + sizes[move.handle + 1];
  if (total < before.min + after.min - sizeTolerance) return sizes;
  const size = clamp(
    sizes[move.handle] + move.delta,
    Math.max(before.min, total - after.max),
    Math.min(before.max, total - after.min),
  );
  return sizes.with(move.handle, size).with(move.handle + 1, total - size);
}

type Strategy = Exclude<SplitterRedistribute, (...args: never) => unknown> | undefined;

function borrowed(
  panes: ShownPanes,
  move: Move,
  strategy: NonNullable<Strategy>,
): readonly number[] {
  const { sizes, panels } = panes;
  const indexes = Array.from(sizes.keys());
  const [grower, givers] =
    move.delta > 0
      ? [move.handle, indexes.slice(move.handle + 1)]
      : [move.handle + 1, indexes.slice(0, move.handle + 1).toReversed()];
  const { min, max } = panels[grower];
  const wanted = Math.min(Math.max(Math.abs(move.delta), min - sizes[grower]), max - sizes[grower]);
  const share = strategy === "nearest" ? nearestFirst : equally;
  const parts = share(
    givers.map((giver) => roomToGive(panes, giver)),
    wanted,
  );
  const grown = sizes[grower] + totalOf(parts);
  return grown < min - sizeTolerance
    ? sizes
    : withParts(sizes, givers, parts, -1).with(grower, grown);
}

function isUnderThreshold({ panels }: ShownPanes, index: number, size: number): boolean {
  return size < panels[index].collapseThreshold - sizeTolerance;
}

function staysShut(panes: ShownPanes, move: Move, strategy: Strategy): boolean {
  return neighboursAsked(panes, move).some(({ index, to }) => {
    if (!panes.collapsed[index]) return false;
    return to <= 0 ? strategy === undefined : isUnderThreshold(panes, index, to);
  });
}

function shutAndBorrowed(
  panes: ShownPanes,
  move: Move,
  { index, other }: { readonly index: number; readonly other: number },
  strategy: NonNullable<Strategy>,
): readonly number[] | undefined {
  const freed = panes.sizes[index];
  const sizes = panes.sizes.with(index, 0).with(other, panes.sizes[other] + freed);
  const left = Math.abs(move.delta) - freed;
  const delta = Math.sign(move.delta) * left;
  const next =
    left > 0 ? borrowed({ ...panes, sizes }, { handle: move.handle, delta }, strategy) : sizes;
  return next[other] < panes.panels[other].min - sizeTolerance ? undefined : next;
}

function snappedShut(
  panes: ShownPanes,
  move: Move,
  strategy: Strategy,
): readonly number[] | undefined {
  const { sizes, panels, collapsed } = panes;
  for (const asked of neighboursAsked(panes, move)) {
    const { index, other, to } = asked;
    const shuts =
      panels[index].collapsible &&
      !collapsed[index] &&
      to < sizes[index] &&
      isUnderThreshold(panes, index, to);
    if (!shuts) continue;
    if (strategy && sizes[index] + sizes[other] <= panels[other].max + sizeTolerance) {
      return shutAndBorrowed(panes, move, asked, strategy);
    }
    const next = emptied(panes, index, [other]);
    if (next) return next;
  }
  return undefined;
}

function slid(panes: ShownPanes, move: Move, strategy: Strategy): readonly number[] {
  const { sizes, panels, collapsed } = panes;
  if (staysShut(panes, move, strategy)) return sizes;
  const next =
    strategy === undefined ? betweenNeighbours(panes, move) : borrowed(panes, move, strategy);
  const isOpened = next.map((size, index) => collapsed[index] && size > 0);
  const breaksMin = next.some(
    (size, index) =>
      size < panels[index].min - sizeTolerance && (isOpened[index] || size < sizes[index]),
  );
  return isOpened.includes(true) && breaksMin ? sizes : next;
}

function slidToEnd(
  panes: ShownPanes,
  handle: number,
  end: HandleEnd,
  strategy: Strategy,
): readonly number[] {
  const total = totalOf(panes.sizes);
  return slid(panes, { handle, delta: end === "last" ? total : -total }, strategy);
}

function movedBy(
  panes: ShownPanes,
  move: Move,
  redistribute: SplitterRedistribute | undefined,
): readonly number[] {
  if (move.delta === 0) return panes.sizes;
  if (typeof redistribute === "function") {
    return redistribute({
      sizes: Array.from(panes.sizes),
      panels: panes.panels,
      handleIndex: move.handle,
      delta: move.delta,
    });
  }
  const shut = staysShut(panes, move, redistribute)
    ? undefined
    : snappedShut(panes, move, redistribute);
  return shut ?? slid(panes, move, redistribute);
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
  readonly panels: readonly SplitterPanel[];
  readonly shown: readonly number[];
  readonly ruler: Ruler | undefined;
};

function toggledTo(sizes: SplitterSizes, next: readonly number[], laid: Laid): PaneToggle[] {
  const receivers = next.flatMap((size, index) =>
    size > laid.shown[index] + sizeTolerance ? [index] : [],
  );
  const wasCollapsed = collapsedPanes(laid.panels, laid.current);
  return collapsedPanes(laid.panels, sizes).flatMap((collapsed, index): PaneToggle[] => {
    if (collapsed === wasCollapsed[index]) return [];
    if (!collapsed) return [{ index, collapsed }];
    const from = isCollapsed(laid.from[index]) ? laid.current : laid.from;
    const wasShown = laid.shown[index] > 0;
    return [{ index, collapsed, memory: { from, wasShown, receivers } }];
  });
}

function changeTo(asked: readonly number[], laid: Laid): PanesChange {
  const next = withoutResidue(asked, laid.shown);
  const sizes = declaredSizes(next, laid.shown, laid.from, laid.ruler);
  return { sizes, toggled: toggledTo(sizes, next, laid) };
}

function laidOut({ from, current, panels, ruler }: Omit<PanesResize, "handle">) {
  const panes = shownPanes(from, panels, ruler);
  return { panes, laid: { from, current, panels, shown: panes.sizes, ruler } };
}

export function resizedPanes(
  resize: PanesResize,
  delta: number,
  redistribute: SplitterRedistribute | undefined,
): PanesChange {
  const { panes, laid } = laidOut(resize);
  return changeTo(movedBy(panes, { handle: resize.handle, delta }, redistribute), laid);
}

export function reachOfHandle(
  panes: ShownPanes,
  handle: number,
  redistribute: SplitterRedistribute | undefined,
): { readonly min: number; readonly max: number } {
  const current = panes.sizes[handle] ?? 0;
  const before: SplitterResolvedPanel | undefined = panes.panels[handle];
  if (before === undefined || panes.panels[handle + 1] === undefined) {
    return { min: current, max: current };
  }
  const [min, max] =
    typeof redistribute === "function"
      ? [before.min, before.max]
      : (["first", "last"] as const).map(
          (end) => slidToEnd(panes, handle, end, redistribute)[handle],
        );
  return { min: Math.min(min, current), max: Math.max(max, current) };
}

export function panesAtEnd(
  resize: PanesResize,
  end: HandleEnd,
  redistribute: SplitterRedistribute | undefined,
): PanesChange {
  const { panes, laid } = laidOut(resize);
  const { handle } = resize;
  if (typeof redistribute === "function") {
    const { min, max } = reachOfHandle(panes, handle, redistribute);
    const delta = (end === "last" ? max : min) - panes.sizes[handle];
    return changeTo(movedBy(panes, { handle, delta }, redistribute), laid);
  }
  const next = slidToEnd(panes, handle, end, redistribute);
  const growth = next[handle] - panes.sizes[handle];
  const isTowardsEnd = end === "last" ? growth > 0 : growth < 0;
  return changeTo(isTowardsEnd ? next : panes.sizes, laid);
}

export function resetPanes(resize: PanesResize): PanesChange {
  const { panes, laid } = laidOut(resize);
  const { handle } = resize;
  const [before, after] = [panes.panels[handle], panes.panels[handle + 1]];
  const total = panes.sizes[handle] + panes.sizes[handle + 1];
  if (total > before.max + after.max + sizeTolerance) return changeTo(panes.sizes, laid);
  const defaults = before.defaultSize + after.defaultSize;
  const share = defaults === 0 ? 1 / 2 : before.defaultSize / defaults;
  const delta = total * share - panes.sizes[handle];
  return changeTo(betweenNeighbours(panes, { handle, delta }), laid);
}

export function collapsedPane(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  index: number,
  ruler: Ruler | undefined,
): PanesChange | undefined {
  if (!panels[index]?.collapsible || isCollapsed(sizes[index])) return undefined;
  const { panes, laid } = laidOut({ from: sizes, current: sizes, panels, ruler });
  const next = emptied(panes, index, []);
  if (next === undefined) return undefined;
  const shut = declaredSizes(next, panes.sizes, sizes, ruler).with(index, zeroIn(sizes[index]));
  return { sizes: shut, toggled: toggledTo(shut, next, laid) };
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
    return { sizes: alone, toggled: [{ index, collapsed: false }] };
  }
  const { panes, laid } = laidOut({ from: sizes, current: sizes, panels, ruler });
  const { defaultSize, min, max } = panes.panels[index];
  const held = memory ? shownSizes(memory.from, ruler)[index] : defaultSize;
  const isForgotten = held === 0 && memory?.wasShown === false;
  const wanted = clamp(
    isForgotten ? resolvedSize(panels[index].defaultSize, ruler) : held,
    min,
    max,
  );
  const takesUnused = ruler !== undefined && !isFixed(sizes[index]);
  const unused = takesUnused ? Math.max(0, ruler.container - totalOf(panes.sizes)) : 0;
  const lenders = othersOf(panes, index, memory?.receivers ?? []);
  const parts = nearestFirst(
    lenders.map((lender) => roomToGive(panes, lender)),
    wanted - Math.min(unused, wanted),
  );
  const size = Math.min(unused, wanted) + totalOf(parts);
  if (size <= sizeTolerance || size < min - sizeTolerance) return undefined;
  const next = withParts(panes.sizes, lenders, parts, -1).with(index, size);
  return changeTo(next, laid);
}

export function fittedPanes(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  ruler: Ruler,
): SplitterSizes {
  const { panes, laid } = laidOut({ from: sizes, current: sizes, panels, ruler });
  const least = panes.panels.map(({ min }, index) => (panes.collapsed[index] ? 0 : min));
  if (totalOf(least) > ruler.container + sizeTolerance) return sizes;
  const clamped = panes.sizes.map((size, index) =>
    panes.collapsed[index] ? size : clamp(size, panes.panels[index].min, panes.panels[index].max),
  );
  const left = totalOf(panes.sizes) - totalOf(clamped);
  const within = { ...panes, sizes: clamped };
  const roomOf = left > 0 ? roomToGrow : roomToGive;
  const indexes = Array.from(clamped.keys());
  const parts = equally(
    indexes.map((index) => roomOf(within, index)),
    Math.abs(left),
  );
  const next = withParts(clamped, indexes, parts, left > 0 ? 1 : -1);
  const isFitting = next.every((size, index) => Math.abs(size - panes.sizes[index]) < 0.01);
  return isFitting ? sizes : changeTo(next, laid).sizes;
}

export type Grip = {
  readonly pointer: number;
  readonly resizing: boolean;
  readonly waits: boolean;
};

export type GripSignal = {
  readonly kind: "press" | "move" | "frame" | "release" | "cancel" | "letGo";
  readonly pointer: number;
  readonly isAway: boolean;
};

type GripStep = {
  readonly grip: Grip | undefined;
  readonly starts: boolean;
  readonly resizes: boolean;
  readonly ends: boolean;
};

const nothingHappens = Object.freeze({ starts: false, resizes: false, ends: false });

export function gripAfter(grip: Grip | undefined, { kind, pointer, isAway }: GripSignal): GripStep {
  const stays: GripStep = { grip, ...nothingHappens };
  if (kind === "press") {
    if (grip !== undefined && grip.pointer !== pointer) return stays;
    const pressed = { pointer, resizing: false, waits: false };
    return { ...nothingHappens, grip: pressed, ends: grip?.resizing ?? false };
  }
  if (grip === undefined) return stays;
  if (kind === "letGo") return { ...nothingHappens, grip: undefined, ends: grip.resizing };
  if (pointer !== grip.pointer) return stays;
  if (kind === "move") return { ...stays, grip: { ...grip, waits: true } };
  if (kind === "cancel") return { ...nothingHappens, grip: undefined, ends: grip.resizing };
  const resizing = grip.resizing || isAway;
  const starts = resizing && !grip.resizing;
  return kind === "frame"
    ? { grip: { pointer, resizing, waits: false }, starts, resizes: resizing, ends: false }
    : { grip: undefined, starts, resizes: resizing, ends: resizing };
}
