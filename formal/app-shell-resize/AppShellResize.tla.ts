import { TLA } from "tla";
import {
  afterSignal,
  type HeldSize,
  type ResizeSignal,
  type ResizeState,
  sizeHeld,
} from "#/packages/core/src/app-shell-resize-states.ts";

type Size = 0 | 1 | 2;
type Asked = Size | 3;
type Told = Size | "none";
type Key = "less" | "more" | "home" | "end";

const configured = 1;
const min = 1;
const max = 2;

let threshold!: 0 | 1 | 2;
let initially!: 0 | 2;
let held: HeldSize = undefined;
let drag: ResizeState["drag"] = undefined;
let asked: number | "none" = "none";
let resized: Told = "none";
let ended: Told = "none";
let collapse: "none" | "shut" | "open" = "none";

const limits = () => ({
  min,
  max,
  collapseThreshold: threshold === 0 ? undefined : threshold,
});
const told = (size: number | undefined): Told => (size === undefined ? "none" : (size as Size));
const kept = () => sizeHeld(held, initially === 0 ? undefined : initially);
const shown = () => (drag?.section === "navbar" ? drag.to : undefined) ?? kept() ?? configured;
const isShut = (size: number) => threshold !== 0 && size < threshold;
const fitted = (size: number) => Math.max(min, Math.min(size, max));

const take = (signal: ResizeSignal, section: "navbar" | "aside" = "navbar") => {
  const step = afterSignal(section, { held, drag }, signal, limits());
  held = step.state.held;
  drag = step.state.drag;
  resized = told(step.resize);
  ended = told(step.end);
  collapse = "none";
  if (step.collapse !== undefined) collapse = step.collapse ? "shut" : "open";
};

const isQuiet = () => resized === "none" && ended === "none" && collapse === "none";

const crossed = (before: number, after: number) => {
  if (isShut(before) === isShut(after)) return "none";
  return isShut(after) ? "shut" : "open";
};

export const press = () => {
  if (drag !== undefined) return;
  asked = shown();
  take({ name: "press", from: asked });
  if (drag === undefined) throw new Error("aPressStartsADrag");
  if (!isQuiet()) throw new Error("aPressTellsNothing");
};

export const dragTo = (to: Asked) => {
  if (drag === undefined || asked === "none") return;
  const before = asked;
  asked = to;
  take({ name: "drag", to });
  if (resized !== fitted(to) || shown() !== fitted(to)) throw new Error("aDragStaysInTheLimits");
  if (collapse !== crossed(before, to)) throw new Error("aDragTellsEachCrossing");
  if (ended !== "none") throw new Error("aDragEndsNothing");
};

export const release = () => {
  if (drag === undefined) return;
  const { to } = drag;
  asked = "none";
  take({ name: "release" });
  if (ended !== told(to)) throw new Error("aReleaseEndsWithTheLastSize");
  if (to !== undefined && kept() !== to) throw new Error("aReleaseKeepsTheLastSize");
  if (collapse !== "none") throw new Error("aReleaseCrossesNothing");
};
TLA.fair(release);

export const cancel = () => {
  if (drag === undefined || asked === "none") return;
  const { from } = drag;
  const before = asked;
  asked = "none";
  take({ name: "cancel" });
  if (ended !== "none" || resized !== "none") throw new Error("aCancelEndsNothing");
  if (collapse !== crossed(before, from)) throw new Error("aCancelTakesBackACollapse");
};

export const drop = () => {
  if (drag === undefined) return;
  const before = kept();
  asked = "none";
  take({ name: "drop" });
  if (!isQuiet() || kept() !== before) throw new Error("aDropTellsAndKeepsNothing");
};

export const asideIsDraggedMeanwhile = () => {
  if (drag === undefined) return;
  const before = { from: drag.from, to: drag.to };
  take({ name: "press", from: 1 }, "aside");
  take({ name: "drag", to: 2 }, "aside");
  take({ name: "release" }, "aside");
  if (drag === undefined || drag.section !== "navbar" || !isQuiet()) {
    throw new Error("oneDragAtATime");
  }
  if (drag.from !== before.from || drag.to !== before.to) throw new Error("oneDragAtATime");
};

export const key = (pressed: Key) => {
  const from = shown();
  const isDragged = drag !== undefined;
  let to: number = from;
  if (pressed === "less") to = from - 1;
  if (pressed === "more") to = from + 1;
  if (pressed === "home") to = min;
  if (pressed === "end") to = max;
  take({ name: "key", from, to });
  if (isDragged && !isQuiet()) throw new Error("aKeyDoesNotDisturbADrag");
  if (isDragged) return;
  if (ended !== fitted(to) || shown() !== fitted(to)) throw new Error("aKeyEndsAtOnceInTheLimits");
  if (collapse !== crossed(from, to)) throw new Error("aKeyTellsACrossing");
};

export const set = (to: Size) => {
  take({ name: "set", to });
  if (!isQuiet() || kept() !== to) throw new Error("aCommandSetsAndTellsNothing");
};

export const reset = () => {
  take({ name: "reset" });
  const forgotten = kept();
  if (!isQuiet() || forgotten !== undefined) throw new Error("aResetForgetsTheInitialSize");
};

export const onlyADragMovesWithoutKeeping = () => resized === "none" || drag !== undefined;

export const nothingEndsDuringADrag = () => ended === "none" || drag === undefined;

const rests = () => drag === undefined;

export const aDragEnds = TLA.leadsTo(() => !rests(), rests);
