import { TLA } from "tla";
import {
  coveredPressAfter,
  type CoveredPressEvent,
  hearsPresses,
  noCoveredPress,
} from "#/packages/animated/src/internal-covered-press.ts";

const mostPresses = 4;

let presses = 0;
let waiting = 0;
let pictured = false;
let dark = false;
let wantsDark = false;
let down: "up" | "over the button" | "elsewhere" = "up";
let covered: boolean = noCoveredPress.covered;
let held: boolean = noCoveredPress.held;

const take = (event: CoveredPressEvent) => {
  const next = coveredPressAfter({ covered, held }, event);
  covered = next.covered;
  held = next.held;
};
const isHeard = () => hearsPresses({ covered, held });

const change = (animated: boolean) => {
  if (!animated) {
    dark = !dark;
    return;
  }
  take("cover");
  pictured = false;
  waiting += 1;
};

export const key = (animated: boolean) => {
  if (presses === mostPresses) return;
  if (down !== "up" && !isHeard()) return;
  presses += 1;
  wantsDark = !wantsDark;
  change(animated);
};

export const pointerDown = (over: boolean) => {
  if (presses === mostPresses || down !== "up") return;
  presses += 1;
  down = over ? "over the button" : "elsewhere";
  if (isHeard()) take(over ? "down" : "down elsewhere");
};

export const pointerUp = (over: boolean, animated: boolean) => {
  if (down === "up") return;
  const isAPress = down === "over the button" && over;
  const counts = isHeard() ? held && over : isAPress && !pictured;
  if (isHeard()) take("release");
  if (isAPress) wantsDark = !wantsDark;
  down = "up";
  if (counts) change(animated);
};

export const capture = () => {
  if (waiting === 0) return;
  waiting -= 1;
  dark = !dark;
  pictured = waiting === 0;
};
TLA.fair(capture);

export const circleEnds = () => {
  if (!pictured) return;
  pictured = false;
  take("uncover");
};
TLA.fair(circleEnds);

export const theLastPressWins = () => waiting > 0 || dark === wantsDark;
export const theCoverIsKnown = () => covered === (waiting > 0 || pictured);
export const onlyAPressOverTheButtonIsHeld = () => held === false || down === "over the button";
export const aHeldPressIsHeard = () => !held || isHeard();
export const atRestNothingIsHeard = () => waiting > 0 || pictured || down !== "up" || !isHeard();

const isSettled = () => waiting === 0 && dark === wantsDark;
export const theLastPressIsShown = TLA.leadsTo(() => !isSettled(), isSettled);
