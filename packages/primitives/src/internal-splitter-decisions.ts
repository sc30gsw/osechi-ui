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
import type { SplitterPanel, SplitterRedistribute } from "#/src/types.ts";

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

function roomToGive(panes: ShownPanes, index: number): number {
  return Math.max(0, panes.sizes[index] - panes.panels[index].min);
}

function roomToGrow(panes: ShownPanes, index: number): number {
  return panes.collapsed[index] ? 0 : Math.max(0, panes.panels[index].max - panes.sizes[index]);
}

function withParts(
  sizes: readonly number[],
  indexes: readonly number[],
  parts: readonly number[],
  sign: 1 | -1,
): readonly number[] {
  return sizes.map((size, index) => size + sign * (parts[indexes.indexOf(index)] ?? 0));
}

function othersOf(panes: ShownPanes, index: number, first: readonly number[]): number[] {
  const byDistance = Array.from(panes.sizes.keys())
    .filter((other) => other !== index)
    .toSorted((one, other) => Math.abs(one - index) - Math.abs(other - index));
  return Array.from(new Set(first.concat(byDistance)));
}

function emptied(
  panes: ShownPanes,
  index: number,
  first: readonly number[],
): readonly number[] | undefined {
  const receivers = othersOf(panes, index, first);
  const parts = nearestFirst(
    receivers.map((receiver) => roomToGrow(panes, receiver)),
    panes.sizes[index],
  );
  const isHeld = totalOf(parts) >= panes.sizes[index] - sizeTolerance;
  if (receivers.length === 0 || !isHeld) return undefined;
  return withParts(panes.sizes, receivers, parts, 1).with(index, 0);
}

type Asked = { readonly index: number; readonly other: number; readonly to: number };

function neighboursAsked(panes: ShownPanes, move: Move): readonly Asked[] {
  return [
    { index: move.handle, other: move.handle + 1, to: panes.sizes[move.handle] + move.delta },
    { index: move.handle + 1, other: move.handle, to: panes.sizes[move.handle + 1] - move.delta },
  ];
}

function betweenNeighbours(panes: ShownPanes, move: Move): readonly number[] {
  const [before, after] = [panes.panels[move.handle], panes.panels[move.handle + 1]];
  const total = panes.sizes[move.handle] + panes.sizes[move.handle + 1];
  if (total < before.min + after.min - sizeTolerance) return panes.sizes;
  const size = clamp(
    panes.sizes[move.handle] + move.delta,
    Math.max(before.min, total - after.max),
    Math.min(before.max, total - after.min),
  );
  const next = panes.sizes.with(move.handle, size).with(move.handle + 1, total - size);
  const opens = next.some((to, index) => panes.collapsed[index] && to > 0);
  const breaksMin = next.some(
    (to, index) => to !== panes.sizes[index] && to < panes.panels[index].min - sizeTolerance,
  );
  return opens && breaksMin ? panes.sizes : next;
}

type Strategy = Exclude<SplitterRedistribute, (...args: never) => unknown> | undefined;

function borrowed(
  panes: ShownPanes,
  move: Move,
  strategy: NonNullable<Strategy>,
): readonly number[] {
  const indexes = Array.from(panes.sizes.keys());
  const [grower, givers] =
    move.delta > 0
      ? [move.handle, indexes.slice(move.handle + 1)]
      : [move.handle + 1, indexes.slice(0, move.handle + 1).toReversed()];
  const [held, { min, max }] = [panes.sizes[grower], panes.panels[grower]];
  const wanted = Math.min(Math.max(Math.abs(move.delta), min - held), max - held);
  const share = strategy === "nearest" ? nearestFirst : equally;
  const parts = share(
    givers.map((giver) => roomToGive(panes, giver)),
    wanted,
  );
  const grown = held + totalOf(parts);
  return grown < min - sizeTolerance
    ? panes.sizes
    : withParts(panes.sizes, givers, parts, -1).with(grower, grown);
}

function isUnderThreshold(panes: ShownPanes, index: number, size: number): boolean {
  return size < panes.panels[index].collapseThreshold - sizeTolerance;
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
  asked: Asked,
  strategy: NonNullable<Strategy>,
): readonly number[] | undefined {
  const both = panes.sizes[asked.index] + panes.sizes[asked.other];
  const sizes = panes.sizes.with(asked.index, 0).with(asked.other, both);
  const left = Math.abs(move.delta) - panes.sizes[asked.index];
  const delta = Math.sign(move.delta) * left;
  const shut = { sizes, panels: panes.panels, collapsed: panes.collapsed };
  const next = left > 0 ? borrowed(shut, { handle: move.handle, delta }, strategy) : sizes;
  return next[asked.other] < panes.panels[asked.other].min - sizeTolerance ? undefined : next;
}

function snaps(panes: ShownPanes, asked: Asked): boolean {
  return (
    panes.panels[asked.index].collapsible &&
    !panes.collapsed[asked.index] &&
    asked.to < panes.sizes[asked.index] &&
    isUnderThreshold(panes, asked.index, asked.to)
  );
}

function snappedShut(
  panes: ShownPanes,
  move: Move,
  strategy: Strategy,
): readonly number[] | undefined {
  for (const asked of neighboursAsked(panes, move)) {
    const { index, other } = asked;
    if (!snaps(panes, asked)) continue;
    const both = panes.sizes[index] + panes.sizes[other];
    if (strategy && both <= panes.panels[other].max + sizeTolerance) {
      return shutAndBorrowed(panes, move, asked, strategy);
    }
    const next = emptied(panes, index, [other]);
    if (next) return next;
  }
  return undefined;
}

function slid(panes: ShownPanes, move: Move, strategy: Strategy): readonly number[] {
  if (staysShut(panes, move, strategy)) return panes.sizes;
  return strategy === undefined ? betweenNeighbours(panes, move) : borrowed(panes, move, strategy);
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

function laidOut(resize: Omit<PanesResize, "handle">) {
  const panes = shownPanes(resize.from, resize.panels, resize.ruler);
  const laid: Laid = {
    from: resize.from,
    current: resize.current,
    panels: resize.panels,
    shown: panes.sizes,
    ruler: resize.ruler,
  };
  return { panes, laid };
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
  const [current = 0, next] = panes.sizes.slice(handle, handle + 2);
  if (next === undefined) return { min: current, max: current };
  const [min, max] =
    typeof redistribute === "function"
      ? [panes.panels[handle].min, panes.panels[handle].max]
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
  if (typeof redistribute === "function") {
    const { min, max } = reachOfHandle(panes, resize.handle, redistribute);
    const delta = (end === "last" ? max : min) - panes.sizes[resize.handle];
    return changeTo(movedBy(panes, { handle: resize.handle, delta }, redistribute), laid);
  }
  const next = slidToEnd(panes, resize.handle, end, redistribute);
  const growth = next[resize.handle] - panes.sizes[resize.handle];
  const isTowardsEnd = end === "last" ? growth > 0 : growth < 0;
  return changeTo(isTowardsEnd ? next : panes.sizes, laid);
}

export function resetPanes(resize: PanesResize): PanesChange {
  const { panes, laid } = laidOut(resize);
  const [before, after] = [panes.panels[resize.handle], panes.panels[resize.handle + 1]];
  const total = panes.sizes[resize.handle] + panes.sizes[resize.handle + 1];
  if (total > before.max + after.max + sizeTolerance) return changeTo(panes.sizes, laid);
  const defaults = before.defaultSize + after.defaultSize;
  const share = defaults === 0 ? 1 / 2 : before.defaultSize / defaults;
  const delta = total * share - panes.sizes[resize.handle];
  return changeTo(betweenNeighbours(panes, { handle: resize.handle, delta }), laid);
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

function isResizing(grip: Grip, signal: GripSignal): boolean {
  return grip.resizing || signal.isAway;
}

export function gripAfter(grip: Grip | undefined, signal: GripSignal): GripStep {
  const stays: GripStep = { grip, ...nothingHappens };
  if (signal.kind === "press") {
    if (grip !== undefined && grip.pointer !== signal.pointer) return stays;
    const pressed = { pointer: signal.pointer, resizing: false, waits: false };
    return { ...nothingHappens, grip: pressed, ends: grip?.resizing ?? false };
  }
  if (grip === undefined) return stays;
  if (signal.kind === "letGo") return { ...nothingHappens, grip: undefined, ends: grip.resizing };
  if (signal.pointer !== grip.pointer) return stays;
  if (signal.kind === "move")
    return { ...stays, grip: { pointer: grip.pointer, resizing: grip.resizing, waits: true } };
  if (signal.kind === "cancel") return { ...nothingHappens, grip: undefined, ends: grip.resizing };
  const resizing = isResizing(grip, signal);
  const starts = resizing && !grip.resizing;
  return signal.kind === "frame"
    ? {
        grip: { pointer: grip.pointer, resizing, waits: false },
        starts,
        resizes: resizing,
        ends: false,
      }
    : { grip: undefined, starts, resizes: resizing, ends: resizing };
}
