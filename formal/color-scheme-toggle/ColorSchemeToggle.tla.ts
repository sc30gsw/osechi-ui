import { TLA } from "tla";
import {
  handsPressOn,
  noSchemeChange,
  schemeChangeAfter,
  type SchemeChangeEvent,
} from "#/packages/animated/src/internal-scheme-change.ts";

const mostPresses = 4;

let presses = 0;
let waiting = 0;
let growing = false;
let dark = false;
let wantsDark = false;
let covered = false;

const take = (event: SchemeChangeEvent) => {
  const next = schemeChangeAfter({ waiting, growing }, event);
  waiting = next.waiting;
  growing = next.growing;
};

const pressCounts = (animated: boolean) => {
  presses += 1;
  wantsDark = !wantsDark;
  if (!animated) {
    dark = !dark;
    return;
  }
  covered = false;
  take("press");
};

export const key = (animated: boolean) => {
  if (presses === mostPresses) return;
  pressCounts(animated);
};

export const pointer = (animated: boolean) => {
  if (presses === mostPresses) return;
  const handedOn = handsPressOn({ waiting, growing }, covered ? "cover" : "button");
  if (covered && !handedOn) throw new Error("aPressOnTheCoverReachesTheButton");
  if (!covered && handedOn) throw new Error("aPressOnTheButtonCountsOnce");
  pressCounts(animated);
};

export const capture = () => {
  if (waiting === 0) return;
  dark = !dark;
  take("capture");
  covered = waiting === 0;
};
TLA.fair(capture);

export const end = () => {
  if (!covered) return;
  covered = false;
  take("end");
  if (growing) throw new Error("aCircleThatEndedIsOver");
};
TLA.fair(end);

export const theLastPressWins = () => waiting > 0 || dark === wantsDark;
export const aCircleGrowsOnlyOnItsCover = () => growing === covered;
export const atRestNothingIsHeard = () =>
  waiting > 0 || covered || !handsPressOn({ waiting, growing }, "cover");
export const itStartsAtRest = () => noSchemeChange.waiting === 0 && !noSchemeChange.growing;

const isSettled = () => waiting === 0 && dark === wantsDark;
export const theLastPressIsShown = TLA.leadsTo(() => !isSettled(), isSettled);
