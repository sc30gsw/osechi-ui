import { TLA } from "tla";
import { askedAfter, type HoverRequest } from "#/packages/core/src/delayed-hover-states.ts";

type Maybe = HoverRequest | "none";

let openDelays!: boolean;
let closeDelays!: boolean;
let waiting: Maybe = "none";
let last: Maybe = "none";
let told: Maybe = "none";
let called: Maybe = "none";
let live = true;

const delays = (request: HoverRequest) => (request === "open" ? openDelays : closeDelays);

const ask = (request: HoverRequest) => {
  called = "none";
  if (!live) return;
  const { runs, waits } = askedAfter(request, delays(request) ? 100 : 0);
  last = request;
  waiting = waits ?? "none";
  called = runs ?? "none";
  if (runs !== undefined) told = runs;
};

export const askOpen = () => ask("open");

export const askClose = () => ask("close");

export const delayEnds = () => {
  if (!live || waiting === "none") return;
  called = waiting;
  told = waiting;
  waiting = "none";
};
TLA.fair(delayEnds);

export const dropWhatWaits = () => {
  if (!live) return;
  waiting = "none";
  last = told;
  called = "none";
};

export const switchOpenDelay = () => {
  if (!live) return;
  openDelays = !openDelays;
  called = "none";
};

export const switchCloseDelay = () => {
  if (!live) return;
  closeDelays = !closeDelays;
  called = "none";
};

export const leave = () => {
  if (!live) return;
  live = false;
  waiting = "none";
  called = "none";
};

export const onlyTheLastAskedWaits = () => waiting === "none" || waiting === last;

export const onceNothingWaitsTheLastAskedHasRun = () =>
  !(live && waiting === "none") || told === last;

export const nothingWaitsOnceItLeft = () => live || waiting === "none";

export const aCallIsForTheLastAsked = () => called === "none" || called === last;

export const aChangedDelayLeavesWhatWaits = TLA.always(
  (before: { openDelays: boolean; closeDelays: boolean; waiting: Maybe }) =>
    (before.openDelays === openDelays && before.closeDelays === closeDelays) ||
    before.waiting === waiting,
);

export const aWaitStartsOnlyWithADelay = TLA.always(
  (before: { waiting: Maybe; last: Maybe }) =>
    waiting === "none" || (before.waiting === waiting && before.last === last) || delays(waiting),
);

export const aCallWithADelayRunsOnlyOnceItEnds = TLA.always(
  (before: { waiting: Maybe }) => called === "none" || before.waiting === called || !delays(called),
);

const nothingWaits = () => waiting === "none";

export const whatWaitsEnds = TLA.leadsTo(() => !nothingWaits(), nothingWaits);
