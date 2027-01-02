import { TLA } from "tla";
import { afterResizeSignal } from "#/packages/core/src/floating-window-resize-states.ts";
import {
  type FloatingWindowDimensions,
  initialSize,
  limitsOf,
  resizableSides,
  sizeAllowed,
  sizeByKey,
  withinLimits,
} from "#/packages/core/src/floating-window-size.ts";

type Limits = "wide" | "narrow" | "none";
type Width = 110 | 120 | 130;
type Key = "ArrowLeft" | "ArrowRight" | "Home" | "End";

let limits: Limits = "wide";
let asked: Width | "own" = "own";
let grabbed: Width | "resting" = "resting";
let isOnThePage = true;
let hasStarted = false;
let sized: Width | "none" = "none";
let hasEnded = false;

const ownWidth = 120;
const height = 50;
const noEdge = { width: Infinity, height: Infinity };

const dimensionsUnder = (given: Limits): FloatingWindowDimensions | undefined => {
  if (given === "none") return undefined;
  return { initialWidth: ownWidth, minWidth: least, maxWidth: given === "wide" ? 130 : 120 };
};

const shownWidth = (): Width => {
  const given = limitsOf(dimensionsUnder(limits), "width");
  return (asked === "own" ? (initialSize(given) ?? ownWidth) : withinLimits(asked, given)) as Width;
};

const isResizable = () => resizableSides(dimensionsUnder(limits)).length > 0;

const canResize = () => limits !== "none";

const least = 110;

const greatest = () => (limits === "wide" ? 130 : 120);

const isResizing = () => grabbed !== "resting";

const quiet = () => {
  hasStarted = false;
  sized = "none";
  hasEnded = false;
};

const resizeTo = (width: number) => {
  const allowed = sizeAllowed({ width, height }, dimensionsUnder(limits), noEdge);
  if (allowed.width !== undefined) asked = allowed.width as Width;
  sized = shownWidth();
};

const take = (signal: Parameters<typeof afterResizeSignal>[1]) => {
  const before = grabbed === "resting" ? "resting" : { from: { width: grabbed, height } };
  const step = afterResizeSignal(before, signal, isResizable());
  grabbed = step.resize === "resting" ? "resting" : (step.resize.from.width as Width);
  hasStarted = step.starts === true;
  hasEnded = step.ends === true;
  if (step.asked) resizeTo(step.asked.width);
};

export const press = () => {
  if (isResizing() || !isOnThePage) return;
  quiet();
  take({ name: "press", size: { width: shownWidth(), height } });
  if (hasStarted !== canResize()) throw new Error("aPressStartsWhatCanResize");
};

export const dragTo = (to: 110 | 120 | 130 | 140) => {
  const from = grabbed;
  quiet();
  take({ name: "move", by: [to - ownWidth, 0] });
  if (from === "resting") {
    if (sized !== "none") throw new Error("aMoveWithNoResizeTellsNothing");
    return;
  }
  const wanted = Math.min(Math.max(from + to - ownWidth, least), greatest());
  if (sized !== wanted) throw new Error("aMoveGivesTheWidthOfThePointer");
};

export const release = () => {
  if (!isResizing()) return;
  quiet();
  take({ name: "stop" });
};
TLA.fair(release);

export const key = (pressed: Key) => {
  if (!isOnThePage) return;
  quiet();
  const width = shownWidth();
  const event = { key: pressed, altKey: false, ctrlKey: false, metaKey: false };
  const wanted = sizeByKey({ width, height }, event, dimensionsUnder(limits));
  if (wanted?.width !== undefined) resizeTo(wanted.width);
  const widthOf: { readonly [Pressed in Key]: number } = {
    ArrowLeft: Math.max(width - 10, least),
    ArrowRight: Math.min(width + 10, greatest()),
    Home: least,
    End: greatest(),
  };
  if (sized !== (canResize() ? widthOf[pressed] : "none")) throw new Error("aKeyGivesItsWidth");
};

export const limit = (given: Limits) => {
  if (given === limits) return;
  quiet();
  limits = given;
  if (!isResizable()) take({ name: "stop" });
};

export const leave = () => {
  if (!isOnThePage) return;
  quiet();
  isOnThePage = false;
  take({ name: "stop" });
};

export const comeBack = () => {
  if (isOnThePage) return;
  quiet();
  isOnThePage = true;
};

export const onlyAHandleOnThePageOfAWindowThatCanResizeResizes = () =>
  !isResizing() || (isOnThePage && canResize());

export const aToldWidthIsWithinTheLimits = () =>
  sized === "none" || (sized >= least && sized <= greatest());

export const aToldWidthIsTheOneShown = () => sized === "none" || sized === shownWidth();

export const eachResizeIsToldOnceAtItsStartAndOnceAtItsEnd = TLA.always(
  (before: { grabbed: Width | "resting" }) => {
    const wasResizing = before.grabbed !== "resting";
    return (
      hasStarted === (!wasResizing && isResizing()) && hasEnded === (wasResizing && !isResizing())
    );
  },
);

export const aResizeGoesOnFromWhereItWasGrabbed = TLA.always(
  (before: { grabbed: Width | "resting" }) =>
    before.grabbed === "resting" || !isResizing() || before.grabbed === grabbed,
);

export const aResizeEnds = TLA.leadsTo(isResizing, () => !isResizing());
