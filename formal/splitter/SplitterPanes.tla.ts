import {
  collapsedPane,
  expandedPane,
  fittedPanes,
  type PanesChange,
  panesAtEnd,
  reachOfHandle,
  resetPanes,
  resizedPanes,
} from "#/packages/primitives/src/internal-splitter-decisions.ts";
import type { SplitterPanel } from "#/packages/primitives/src/types.ts";

type PaneNumber = 1 | 2 | 3;
type Handle = 1 | 2;
type Delta = -6 | -2 | -1 | 1 | 2 | 6;
type End = "first" | "last";
type Triple<Value> = [Value, Value, Value];
type Told = { pane: PaneNumber; shut: boolean };

type Pane = {
  readonly size: number;
  readonly min: number;
  readonly max: number;
  readonly collapsible: boolean;
  readonly threshold: number;
};

const total = 6;

const pane = (
  size: number,
  min: number,
  max: number,
  collapsible: boolean,
  threshold: number,
): Pane => ({ size, min, max, collapsible, threshold });

const lists: Readonly<Record<PaneNumber, readonly [Pane, Pane, Pane]>> = {
  1: [pane(2, 1, 6, true, 1), pane(2, 1, 6, false, 1), pane(2, 1, 6, true, 1)],
  2: [pane(2, 1, 6, true, 2), pane(3, 1, 6, true, 2), pane(1, 0, 3, false, 0)],
  3: [pane(0, 2, 6, true, 2), pane(4, 3, 6, false, 3), pane(2, 2, 6, true, 2)],
};

const indexes = [0, 1, 2] as const;

const numbered = (index: number): PaneNumber => {
  if (index === 0) return 1;
  return index === 1 ? 2 : 3;
};

type Index = (typeof indexes)[number];

const eachOf = <Value>(of: (index: Index) => Value): Triple<Value> => [of(0), of(1), of(2)];

type Size = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const wholeSizes: readonly Size[] = [0, 1, 2, 3, 4, 5, 6];

const demand = (holds: boolean, rule: string) => {
  if (!holds) throw new Error(rule);
};

const wholeSize = (size: unknown): Size => {
  const whole = wholeSizes.find((each) => each === size);
  if (whole === undefined) throw new Error("eachPaneHasAWholeSizeInTheContainer");
  return whole;
};

let list!: PaneNumber;
let sharing!: "neighbours" | "nearest";
let sizes!: Triple<Size>;
let held: Triple<Size> = [0, 0, 0];
let takers: Triple<PaneNumber[]> = [[], [], []];
let told: Told[] = [];

const panesNow = () => lists[list];

if (!indexes.every((index) => sizes[index] === panesNow()[index].size)) process.exit();

const isShut = (index: Index) => panesNow()[index].collapsible && sizes[index] === 0;

const panelsNow = (): SplitterPanel[] =>
  panesNow().map(({ size, min, max, collapsible, threshold }) => ({
    defaultSize: size,
    min,
    max,
    collapsible,
    collapseThreshold: threshold,
  }));

const redistributeNow = () => (sharing === "nearest" ? "nearest" : undefined);

const at = (handle: Handle) => ({
  from: sizes,
  current: sizes,
  panels: panelsNow(),
  handle: handle - 1,
  ruler: undefined,
});

const sumOf = (of: readonly number[]) => of.reduce((sum, size) => sum + size, 0);

const roomToGrow = (index: Index) =>
  isShut(index) ? 0 : Math.max(0, panesNow()[index].max - sizes[index]);

const roomToGive = (index: Index) => Math.max(0, sizes[index] - panesNow()[index].min);

const canEmpty = (index: Index) =>
  sumOf(indexes.filter((other) => other !== index).map(roomToGrow)) >= sizes[index];

const take = (change: PanesChange | undefined) => {
  const was = { sizes, shut: eachOf(isShut) };
  told = [];
  if (change === undefined) return;
  sizes = eachOf((index) => wholeSize(change.sizes[index]));
  const nextHeld = eachOf((index) => held[index]);
  const nextTakers = eachOf((index) => takers[index]);
  told = change.toggled.map((toggle) => {
    const index = indexes[toggle.index];
    if (toggle.collapsed) {
      nextHeld[index] = wholeSize(toggle.memory.from[index]);
      nextTakers[index] = toggle.memory.receivers.map(numbered);
      demand(toggle.memory.wasShown === was.sizes[index] > 0, "aShutPaneRemembersIfItWasShown");
    } else {
      nextHeld[index] = 0;
      nextTakers[index] = [];
    }
    return { pane: numbered(index), shut: toggle.collapsed };
  });
  demand(new Set(told.map((each) => each.pane)).size === told.length, "aPaneIsToldOnce");
  held = nextHeld;
  takers = nextTakers;
  for (const index of indexes) {
    const changed = isShut(index) !== was.shut[index];
    const isTold = told.some(
      (each) => each.pane === numbered(index) && each.shut === isShut(index),
    );
    demand(changed === isTold, "everyPaneThatShutsOrOpensIsTold");
    if (isShut(index) && changed) {
      const grown = indexes.filter((other) => sizes[other] > was.sizes[other]).map(numbered);
      demand(
        held[index] === was.sizes[index] && takers[index].join() === grown.join(),
        "aShutPaneRemembersItsSizeAndWhoTookIt",
      );
      expandsBack(index, was.sizes);
    }
    if (was.shut[index] && sizes[index] > 0) {
      demand(
        indexes.every((other) => other === index || sizes[other] <= was.sizes[other]),
        "aShutPaneOpensOnlyWithSpaceThatOthersGive",
      );
    }
  }
};

const memoryOf = (index: Index) => ({
  from: eachOf((other) => (other === index ? wantedSize(index) : sizes[other])),
  wasShown: true,
  receivers: takers[index].map((taker) => taker - 1),
});

const wantedSize = (index: Index) => (held[index] > 0 ? held[index] : panesNow()[index].size);

const expanded = (index: Index) =>
  expandedPane(sizes, panelsNow(), index, undefined, memoryOf(index));

const expandsBack = (index: Index, was: Triple<Size>) => {
  if (takers[index].length !== 1) return;
  const taker = indexes[takers[index][0] - 1];
  const [own, other] = [panesNow()[index], panesNow()[taker]];
  const isAlone = indexes.every(
    (each) => each === index || each === taker || sizes[each] === was[each],
  );
  const wasWithin = was[index] >= own.min && was[index] <= own.max && was[taker] >= other.min;
  if (!isAlone || !wasWithin) return;
  const back = expanded(index);
  demand(
    back !== undefined && indexes.every((each) => back.sizes[each] === was[each]),
    "anExpandGivesBackWhatAPaneHeld",
  );
};

const staysShutAt = (index: Index, to: number) =>
  isShut(index) && (to <= 0 ? sharing === "neighbours" : to < panesNow()[index].threshold);

const staysShut = (handle: Handle, delta: Delta) =>
  staysShutAt(indexes[handle - 1], sizes[handle - 1] + delta) ||
  staysShutAt(indexes[handle], sizes[handle] - delta);

const byDistanceFrom = (index: Index): readonly Index[] => {
  if (index === 0) return [1, 2];
  return index === 1 ? [0, 2] : [1, 0];
};

const inOrder = (first: readonly Index[], index: Index): readonly Index[] => [
  ...first,
  ...byDistanceFrom(index).filter((other) => !first.includes(other)),
];

const isServedInOrder = (
  order: readonly Index[],
  changed: (index: Index) => boolean,
  isSpent: (index: Index) => boolean,
) => order.every((index, at) => !changed(index) || order.slice(0, at).every(isSpent));

const theNearestTakesFirst = (
  order: readonly Index[],
  was: Triple<Size>,
  wasShut: Triple<boolean>,
) =>
  isServedInOrder(
    order,
    (index) => sizes[index] > was[index],
    (index) => wasShut[index] || sizes[index] === panesNow()[index].max,
  );

const isAsBefore = (was: Triple<Size>) => indexes.every((index) => sizes[index] === was[index]);

const giversOf = (handle: Handle, isTowardsLast: boolean): readonly Index[] => {
  if (isTowardsLast) return handle === 1 ? [1, 2] : [2];
  return handle === 1 ? [0] : [1, 0];
};

const canOpen = (grower: Index, giver: Index, givers: readonly Index[], shuts: boolean) => {
  const { min, max } = panesNow()[grower];
  if (shuts) return sharing === "nearest" && sizes[giver] >= min && sizes[giver] <= max;
  const lenders = sharing === "nearest" ? givers : [giver];
  return sumOf(lenders.map(roomToGive)) >= min;
};

export const resize = (handle: Handle, delta: Delta) => {
  const giver = indexes[delta > 0 ? handle : handle - 1];
  const grower = indexes[delta > 0 ? handle - 1 : handle];
  const givers = giversOf(handle, delta > 0);
  const { collapsible, threshold } = panesNow()[giver];
  const was = sizes;
  const wasShut = eachOf(isShut);
  const distance = Math.abs(delta);
  const stays = staysShut(handle, delta);
  const left = sizes[giver] - distance;
  const snaps = collapsible && sizes[giver] > 0 && left < threshold;
  const both = sizes[giver] + sizes[grower];
  const { min, max } = panesNow()[grower];
  const canHandOver = sharing === "nearest" && both >= min && both <= max;
  const shuts = !stays && snaps && (canHandOver || (left <= 0 && canEmpty(giver)));
  const opens = !stays && wasShut[grower] && canOpen(grower, giver, givers, snaps);
  const asked = Math.max(distance, min - sizes[grower]);
  take(resizedPanes(at(handle), delta, redistributeNow()));
  if (stays) demand(isAsBefore(was), "aShutPaneBesideAHandleThatHardlyMovesStaysShut");
  if (shuts) demand(sizes[giver] === 0, "aPaneAskedForAllItsSpaceShuts");
  if (opens) demand(sizes[grower] > 0, "aShutPaneAskedForEnoughOpens");
  if (left > 0 && left >= threshold) demand(sizes[giver] > 0, "aPaneShutsOnlyUnderItsThreshold");
  const isGiverShut = sizes[giver] === 0 && was[giver] > 0;
  demand(
    sizes[grower] - was[grower] <= (isGiverShut ? Math.max(asked, was[giver]) : asked),
    "aHandleMovesNoFartherThanItIsAsked",
  );
  if (isGiverShut) {
    demand(
      theNearestTakesFirst(inOrder([grower], giver), was, wasShut),
      "aPaneThatShutsGivesItsSpaceToTheHandlesOtherPaneFirst",
    );
  }
};

export const toEnd = (handle: Handle, end: End) => {
  const { min, max } = reachOfHandle(
    {
      sizes,
      panels: panesNow().map((each) => ({
        defaultSize: each.size,
        min: each.min,
        max: each.max,
        collapsible: each.collapsible,
        collapseThreshold: each.threshold,
      })),
      collapsed: eachOf(isShut),
    },
    handle - 1,
    redistributeNow(),
  );
  const isTowardsLast = end === "last";
  const was = sizes[handle - 1];
  const wasBefore = sizes;
  const grower = indexes[isTowardsLast ? handle - 1 : handle];
  const givers = giversOf(handle, isTowardsLast);
  const isStuck =
    staysShutAt(indexes[handle - 1], isTowardsLast ? sizes[handle - 1] + total : 0) ||
    staysShutAt(indexes[handle], isTowardsLast ? 0 : sizes[handle] + total) ||
    (isShut(grower) && !canOpen(grower, givers[0], givers, false));
  take(panesAtEnd(at(handle), end, redistributeNow()));
  const now = sizes[handle - 1];
  demand(now === (end === "first" ? min : max), "aHandleGoesToTheEndItTells");
  demand(end === "first" ? now <= was : now >= was, "aHandleGoesTowardsTheEndItIsSentTo");
  if (now === was) demand(isAsBefore(wasBefore), "aHandleThatCannotMoveMovesNoPane");
  if (isStuck) return;
  const isOnlyOneAsked = sharing === "neighbours" || (!isTowardsLast && now === was);
  const lenders = isOnlyOneAsked ? givers.slice(0, 1) : givers;
  demand(
    roomToGrow(grower) === 0 || lenders.every((each) => roomToGive(each) === 0),
    "aHandleGoesAsFarAsItCan",
  );
};

export const reset = (handle: Handle) => {
  const [one, other] = [panesNow()[handle - 1], panesNow()[handle]];
  const both = sizes[handle - 1] + sizes[handle];
  if ((both * one.size) % (one.size + other.size) !== 0) return;
  const was = sizes;
  take(resetPanes(at(handle)));
  const share = (both * one.size) / (one.size + other.size);
  const fits =
    share >= one.min && share <= one.max && both - share >= other.min && both - share <= other.max;
  if (fits) demand(sizes[handle - 1] === share, "aResetSharesAsTheDefaultsDo");
  demand(
    indexes.every((each) => each === handle - 1 || each === handle || sizes[each] === was[each]),
    "aResetMovesOnlyTheTwoPanesOfItsHandle",
  );
};

const pixels = (size: number) => `${size}px` as const;

export const fit = () => {
  const inPixels = panesNow().map(({ size, min, max, collapsible }) => ({
    defaultSize: pixels(size),
    min: pixels(min),
    max: pixels(max),
    collapsible,
  }));
  const fitted = fittedPanes(sizes.map(pixels), inPixels, { container: total, rem: 16 });
  told = [];
  demand(
    indexes.every((index) => Number.parseFloat(String(fitted[index])) === sizes[index]),
    "panesThatFitKeepTheirSizes",
  );
};

export const collapse = (pane: PaneNumber) => {
  const index = indexes[pane - 1];
  const shuts = panesNow()[index].collapsible && sizes[index] !== 0 && canEmpty(index);
  const was = sizes;
  const wasShut = eachOf(isShut);
  take(collapsedPane(sizes, panelsNow(), index, undefined));
  demand(shuts ? isShut(index) : isAsBefore(was), "aCollapseShutsAPaneThatOthersCanHold");
  demand(
    theNearestTakesFirst(inOrder([], index), was, wasShut),
    "theNearestPaneTakesTheSpaceFirst",
  );
};

export const expand = (pane: PaneNumber) => {
  const index = indexes[pane - 1];
  const { min, max } = panesNow()[index];
  const room = sumOf(
    indexes
      .filter((other) => other !== index)
      .map((other) => Math.max(0, sizes[other] - panesNow()[other].min)),
  );
  const wanted = Math.min(Math.max(wantedSize(index), min), max);
  const size = Math.min(wanted, room);
  const opens = isShut(index) && size > 0 && size >= min;
  const was = sizes;
  const lenders = inOrder(
    takers[index].map((taker) => indexes[taker - 1]),
    index,
  );
  take(expanded(index));
  demand(
    opens ? sizes[index] === size : isAsBefore(was),
    "anExpandOpensAShutPaneThatOthersCanGiveItsSize",
  );
  demand(
    isServedInOrder(
      lenders,
      (each) => sizes[each] < was[each],
      (each) => roomToGive(each) === 0,
    ),
    "thePaneThatTookTheSpaceGivesItBackFirst",
  );
};

export const theContainerStaysFull = () => sumOf(sizes) === total;

export const noPaneGoesPastItsMax = () =>
  indexes.every((index) => sizes[index] <= panesNow()[index].max);

export const noOpenPaneIsUnderItsMin = () =>
  indexes.every((index) => isShut(index) || sizes[index] >= panesNow()[index].min);

export const toldIsTrue = () => told.every(({ pane, shut }) => isShut(indexes[pane - 1]) === shut);
