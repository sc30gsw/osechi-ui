import { TLA } from "tla";
import {
  atRest,
  type CollapseMotion,
  holdsContent,
  isSettledBy,
  motionAfter,
  reportsEnd,
} from "#/packages/core/src/collapse-states.ts";

type Wait = "current" | "stale";
type Heard = "nothing" | "start" | "end";

const waitOrder: readonly Wait[] = ["current", "stale"];

let expanded!: boolean;
let moving = false;
let shown!: boolean;
let waits = new Set<Wait>();
let kept!: boolean;
let content!: boolean;
let onPage = true;
let heard: Heard = "nothing";

if (shown !== expanded || content !== (kept || expanded)) process.exit();

const show = (now: boolean) => {
  shown = now;
  content = holdsContent(kept, expanded, shown);
};

const waitsWithout = (wait: Wait) =>
  new Set(waitOrder.filter((each) => each !== wait && waits.has(each)));

const endOf = (wait: Wait) => {
  const change: CollapseMotion = { expanded, moving };
  const underWay = wait === "current" ? change : { ...change };
  if (!reportsEnd(underWay, change, !onPage)) return;
  const rest = atRest(change);
  expanded = rest.expanded;
  moving = rest.moving;
  heard = "end";
};

export const change = () => {
  if (!onPage) return;
  const asked = !expanded;
  const next = motionAfter({ expanded, moving }, asked);
  if (next.expanded !== asked || !next.moving) throw new Error("everyChangeStarts");
  expanded = next.expanded;
  moving = next.moving;
  heard = "start";
  waits = new Set(waits.size === 0 ? [] : ["stale"]);
  show(true);
};

export const settle = () => {
  const motion = { expanded, moving };
  if (isSettledBy(motion, !expanded)) throw new Error("onlyItsOwnSizeSettlesAChange");
  if (!moving && isSettledBy(motion, expanded)) throw new Error("aCollapseAtRestSettlesNothing");
  if (!onPage || waits.has("current") || !isSettledBy(motion, expanded)) return;
  waits = new Set(waitOrder.filter((each) => each === "current" || waits.has(each)));
  show(expanded);
};
TLA.fair(settle);

export const finish = () => {
  if (!waits.has("current")) return;
  waits = waitsWithout("current");
  endOf("current");
};
TLA.fair(finish);

export const finishStale = () => {
  if (!waits.has("stale")) return;
  waits = waitsWithout("stale");
  endOf("stale");
};
TLA.fair(finishStale);

export const switchKeep = () => {
  if (!onPage) return;
  const motion = { expanded, moving };
  if (motionAfter(motion, expanded) !== motion) throw new Error("expandedLeftAloneStartsNothing");
  kept = !kept;
  show(shown);
};

export const remove = () => {
  if (!onPage) return;
  onPage = false;
};

export const mount = () => {
  if (onPage || waits.size > 0) return;
  const first = motionAfter(undefined, expanded);
  if (first.expanded !== expanded) throw new Error("aNewCollapseShowsWhatExpandedSays");
  moving = first.moving;
  onPage = true;
  heard = "nothing";
  show(expanded);
};

export const itMovesExactlyFromAStartToItsEnd = () => moving === (heard === "start");

export const contentStaysWhileExpandedOrShown = () => !(expanded || shown) || content;

export const contentIsGoneOnceCollapsedUnlessKept = () => shown || content === (kept || expanded);

export const atRestItShowsExactlyWhatExpandedSays = () => moving || shown === expanded;

type Before = {
  expanded: boolean;
  moving: boolean;
  waits: Set<Wait>;
  onPage: boolean;
  heard: Heard;
};

const theSizeArrived = (before: Before) => before.waits.has("current") && !waits.has("current");

export const anEndComesOnlyFromTheChangeUnderWay = TLA.always(
  (before: Before) =>
    heard !== "end" || before.heard === "end" || (theSizeArrived(before) && !moving),
);

export const aRemovedCollapseReportsNothing = TLA.always(
  (before: Before) => before.onPage || onPage || heard === before.heard,
);

export const anArrivedSizeEndsItsChangeUnlessAnotherComesOrItIsGone = TLA.always(
  (before: Before) => !theSizeArrived(before) || !moving || expanded !== before.expanded || !onPage,
);

const theSizeIsHereOrTheCollapseIsNot = () => waits.has("current") || !moving || !onPage;

export const theSizeOfAChangeArrives = TLA.leadsTo(
  () => !theSizeIsHereOrTheCollapseIsNot(),
  theSizeIsHereOrTheCollapseIsNot,
);

const noArrivedSizeWaits = () => !waits.has("current");

export const anArrivedSizeStopsWaiting = TLA.leadsTo(
  () => !noArrivedSizeWaits(),
  noArrivedSizeWaits,
);
