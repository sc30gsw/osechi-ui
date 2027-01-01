import { TLA } from "tla";
import {
  actionAfter,
  type ActionEvent,
  type ActionStatus,
  takesAPress,
} from "#/packages/animated/src/internal-action-states.ts";
import {
  type Arm,
  type ShortPress,
  shortPressOn,
} from "#/packages/animated/src/internal-arm-states.ts";
import {
  pressSlopInPixels,
  type Slide,
  slideAfter,
  type SlideEvent,
} from "#/packages/animated/src/internal-slide-states.ts";

type Finger = "up" | "down";
type Place = "start" | "before the end" | "end";
type Promised = "unasked" | "pending" | "settled";
type Call = 1 | 2;

let status: ActionStatus = "idle";
let run = 0;
let arm: Arm = "off";
let slide: Slide = "resting";
let finger: Finger = "up";
let place: Place = "start";
let promises: Promised[] = ["unasked", "unasked"];
let runOf: number[] = [0, 0];

const calls = () => promises.filter((each) => each !== "unasked").length;

const takeAction = (event: ActionEvent): ActionStatus => {
  const next = actionAfter({ run, status }, event);
  run = next.run;
  status = next.status;
  return status;
};

const confirm = () => {
  arm = "off";
  if (!takesAPress(status)) return;
  const call = calls();
  const earlier = run;
  if (takeAction({ kind: "start" }) !== "pending") throw new Error("aConfirmedActionRuns");
  if (run !== earlier + 1) throw new Error("eachRunHasItsOwnNumber");
  promises = promises.with(call, "pending");
  runOf = runOf.with(call, run);
};

const pressShortly = () => {
  const answer: ShortPress = shortPressOn(arm, takesAPress(status));
  if (answer === "confirms") confirm();
  else if (answer === "arms") arm = "fresh";
};

const take = (event: SlideEvent) => {
  const step = slideAfter(slide, event);
  slide = step.slide;
  if (step.asks === "confirm") {
    if (place !== "end") throw new Error("onlyAHandleAtTheEndConfirms");
    confirm();
  }
  if (step.asks === "press") pressShortly();
};

const restsOrHasFailed = () => status === "idle" || status === "failed";

type Gesture = "let go" | "let go off the button" | "press beside the handle" | "click";

const finish = (gesture: Gesture, isASlide: boolean, isAtTheEnd: boolean) => {
  const asksAlready = arm;
  const earlier = calls();
  const counts = restsOrHasFailed();
  const isStillAwaited =
    gesture === "let go off the button"
      ? isASlide
      : gesture === "click" && slide === "ignoresAPointerClick";
  if (gesture === "let go" || gesture === "let go off the button") {
    take({ kind: "up", isAtTheEnd });
    finger = "up";
    place = "start";
  }
  if (gesture === "press beside the handle") take({ kind: "downBesideTheHandle" });
  if (gesture !== "let go off the button") {
    take({ kind: "click", isFromAPointer: gesture !== "click" });
  }
  const isShort = !isASlide && gesture !== "let go off the button";
  const confirms = counts && ((isASlide && isAtTheEnd) || (isShort && asksAlready === "ready"));
  if (calls() !== (confirms ? earlier + 1 : earlier)) {
    throw new Error("aSlideToTheEndOrASecondPressConfirms");
  }
  const arms = counts && isShort && asksAlready === "off";
  if (!confirms && arm !== (arms ? "fresh" : asksAlready)) {
    throw new Error("onlyAShortPressAsksForASecondOne");
  }
  if (slide !== (isStillAwaited ? "ignoresAPointerClick" : "resting")) {
    throw new Error("onlyAPointerClickOrANewPressEndsTheWait");
  }
};

export const pressTheHandle = () => {
  if (finger !== "up" || !takesAPress(status)) return;
  finger = "down";
  take({ kind: "down" });
  if (slide !== "pressed") throw new Error("aPressOnTheHandleHoldsIt");
};

const moveTo = (next: Place, distance: number) => {
  if (finger !== "down" || slide === "ignoresAPointerClick" || place === next) return;
  place = next;
  take({ kind: "move", distance });
  if (slide !== "sliding") throw new Error("aHandleThatIsMovedSlides");
};

export const slideOnTheWay = () => moveTo("before the end", pressSlopInPixels);
export const slideToTheEnd = () => moveTo("end", pressSlopInPixels);
export const slideBackToTheStart = () => {
  if (slide === "sliding") moveTo("start", 0);
};

export const letGo = () => {
  if (finger !== "down" || calls() === 2) return;
  finish("let go", slide !== "pressed", slide === "sliding" && place === "end");
};

export const letGoOffTheButton = () => {
  if (finger !== "down" || calls() === 2) return;
  finish("let go off the button", slide !== "pressed", slide === "sliding" && place === "end");
};

export const loseTheSlide = () => {
  if (slide !== "sliding") return;
  take({ kind: "lost" });
  place = "start";
};

export const theBrowserTakesTheFinger = () => {
  if (finger !== "down") return;
  finger = "up";
  take({ kind: "lost" });
  place = "start";
};

export const pressBesideTheHandle = () => {
  if (finger !== "up" || calls() === 2) return;
  finish("press beside the handle", false, false);
};

export const clickWithoutAPointer = () => {
  if ((finger === "down" && slide !== "ignoresAPointerClick") || calls() === 2) return;
  finish("click", false, false);
};

export const waitPastADoublePress = () => {
  if (arm !== "fresh") return;
  arm = "ready";
};

export const waitUntilTheSecondPressIsLate = () => {
  if (arm !== "ready") return;
  arm = "off";
};

const settle = (call: Call, kind: "landed" | "refused", result: ActionStatus) => {
  if (promises[call - 1] !== "pending") return;
  const counts = runOf[call - 1] === run && status === "pending";
  const before = status;
  const latest = run;
  takeAction({ kind, run: runOf[call - 1] });
  promises = promises.with(call - 1, "settled");
  if (status !== (counts ? result : before)) throw new Error("onlyTheLatestRunChangesTheStatus");
  if (run !== latest) throw new Error("aPromiseStartsNoRun");
};

export const land = (call: Call) => settle(call, "landed", "done");

export const refuse = (call: Call) => settle(call, "refused", "failed");

export const waitUntilDoneEnds = () => {
  if (status !== "done") return;
  const latest = run;
  if (takeAction({ kind: "expire" }) !== "idle") throw new Error("doneEndsInIdle");
  if (run !== latest) throw new Error("theEndOfDoneStartsNoRun");
};

export const aHandleThatSlidesIsHeld = () =>
  (slide !== "sliding" && slide !== "pressed") || finger === "down";

export const aHandleOffItsStartIsSliding = () => place === "start" || slide === "sliding";

export const noActionRunsWhileTheHandleSlides = () => slide !== "sliding" || takesAPress(status);

type Before = { slide: Slide; place: Place; arm: Arm; promises: Promised[] };

const asked = (list: readonly Promised[]) => list.filter((each) => each !== "unasked").length;

export const eachRunNeedsASlideToTheEndOrASecondPress = TLA.always(
  (before: Before) =>
    asked(promises) === asked(before.promises) ||
    (asked(promises) === asked(before.promises) + 1 &&
      ((before.slide === "sliding" && before.place === "end") || before.arm === "ready")),
);

export const aSlideThatIsLetGoEarlyAsksForNothing = TLA.always(
  (before: Before) =>
    before.slide !== "sliding" ||
    before.place === "end" ||
    (asked(promises) === asked(before.promises) && (arm === before.arm || arm !== "fresh")),
);
