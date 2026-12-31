import { TLA } from "tla";
import {
  type FocusWithinSignal,
  insideAfter,
} from "#/packages/primitives/src/internal-focus-within-decisions.ts";

type Place = "inside" | "outside" | "nothing";

let focus!: Place;
let inside!: boolean;
let waiting = false;
let called: "none" | "onFocus" | "onBlur" = "none";

if (inside !== (focus === "inside")) process.exit();

const become = (now: boolean) => {
  if (inside === now) called = "none";
  else called = now ? "onFocus" : "onBlur";
  inside = now;
};

const take = (signal: FocusWithinSignal) => become(insideAfter(inside, signal));

const leaveUnseen = () => {
  if (focus !== "inside") return;
  focus = "nothing";
  waiting = true;
  called = "none";
};

export const enter = () => {
  if (focus === "inside") return;
  focus = "inside";
  take("entered");
};

export const moveInside = () => {
  if (focus !== "inside") return;
  take("entered");
};

export const leaveForAnElement = () => {
  if (focus !== "inside") return;
  focus = "outside";
  take("leftForAnElement");
};

export const leaveForNothing = () => leaveUnseen();

export const removedWithNoEvent = () => leaveUnseen();

export const moveElsewhere = () => {
  if (focus !== "nothing") return;
  focus = "outside";
  called = "none";
};

export const settle = () => {
  if (!waiting) return;
  waiting = false;
  take(focus === "inside" ? "foundInside" : "foundOutside");
};

export const onceSettledItIsWhatThePageSays = () => waiting || inside === (focus === "inside");

export const focusInsideIsNeverMissed = () => focus !== "inside" || inside;

type Before = { focus: Place; inside: boolean };

export const aCallTellsAChange = TLA.always(
  (before: Before) =>
    (called === "onFocus") === (!before.inside && inside) &&
    (called === "onBlur") === (before.inside && !inside),
);

export const focusThatLeavesForAnElementCallsAtOnce = TLA.always(
  (before: Before) => before.focus !== "inside" || focus !== "outside" || called === "onBlur",
);

export const focusBackBeforeTheWaitEndsCallsNothing = TLA.always(
  (before: Before) => !before.inside || focus !== "inside" || called === "none",
);
