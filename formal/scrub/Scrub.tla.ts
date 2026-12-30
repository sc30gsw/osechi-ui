import { TLA } from "tla";
import {
  moveAfter,
  radialMoveAfter,
  type Scrub,
  type ScrubSignal,
} from "#/packages/primitives/src/internal-scrub-decisions.ts";

type Call = "start" | "change" | "changeEnd" | "end";

let hook!: "move" | "radialMove";
let phase: Scrub = "resting";
let over = false;
let calls: Call[] = [];

const isActive = () => phase === "dragging" || phase === "waiting";

const isIn = (expected: Scrub) => phase === expected;

const calledExactly = (...expected: readonly Call[]) =>
  calls.length === expected.length && calls.every((call, at) => call === expected[at]);

const take = (signal: ScrubSignal) => {
  const next = hook === "move" ? moveAfter(phase, signal) : radialMoveAfter(phase, signal);
  phase = next.scrub;
  calls = [...next.calls];
};

export const press = () => {
  if (over) return;
  const wasActive = isActive();
  const wasEnding = phase === "ending";
  take("press");
  if (!isActive()) throw new Error("aPressStartsADrag");
  if (hook === "move" && !isIn("waiting")) throw new Error("aPressOfAMoveWaitsForItsFrame");
  if (wasEnding && !calledExactly("end", "start")) {
    throw new Error("aPressEndsTheDragBeforeItFirst");
  }
  if (!wasActive && !wasEnding) {
    const tells = hook === "move" ? (["start"] as const) : (["start", "change"] as const);
    if (!calledExactly(...tells))
      throw new Error("aFirstPressStartsTheDragAndARadialOneTellsItsPosition");
  }
  if (wasActive && !calledExactly(...(hook === "move" ? [] : (["change"] as const)))) {
    throw new Error("aSecondPressIsAMove");
  }
};

export const move = () => {
  if (!isActive()) return;
  take("move");
  if (hook === "move" ? !isIn("waiting") || !calledExactly() : !calledExactly("change")) {
    throw new Error("aMoveIsToldAtOnceOrWaitsForTheFrame");
  }
  if (!isActive()) throw new Error("aMoveKeepsTheDrag");
};

export const frame = () => {
  if (phase !== "waiting") return;
  take("frame");
  if (!isIn("dragging") || !calledExactly("change")) {
    throw new Error("aFrameTellsThePositionThatWaits");
  }
};

const letGo = (signal: "release" | "cancel") => {
  if (!isActive()) return;
  const waited = phase === "waiting";
  take(signal);
  if (isActive()) throw new Error("aDragEndsAtTheReleaseOrTheCancel");
  if (hook === "move") {
    if (!isIn("ending")) throw new Error("aReleasedMoveEndsAfterItsTask");
    if (!calledExactly(...(waited ? (["change"] as const) : []))) {
      throw new Error("aReleaseLosesNoPosition");
    }
    return;
  }
  const ends = ["changeEnd", "end"] as const;
  if (!calledExactly(...(signal === "release" ? (["change", ...ends] as const) : ends))) {
    throw new Error("aRadialReleaseTellsItsPositionAndACancelDoesNot");
  }
};

export const release = () => letGo("release");

export const cancel = () => letGo("cancel");

export const settle = () => {
  if (phase !== "ending") return;
  take("settle");
  if (!calledExactly("end")) throw new Error("theTaskAfterTheReleaseEndsTheDrag");
};
TLA.fair(settle);

export const elementGone = () => {
  if (over) return;
  const wasResting = phase === "resting";
  take("gone");
  if (phase !== "resting") throw new Error("aGoneElementEndsItsDrag");
  if (wasResting && !calledExactly()) throw new Error("aGoneElementAtRestTellsNothing");
  const ends = hook === "move" ? (["end"] as const) : (["changeEnd", "end"] as const);
  if (!wasResting && !calledExactly(...ends)) {
    throw new Error("aGoneElementTellsTheEndAndNoPosition");
  }
};

export const dispose = () => {
  if (over) return;
  take("disposed");
  over = true;
};

export const onlyADragOfMoveWaits = () =>
  hook === "move" || (phase !== "waiting" && phase !== "ending");

export const nothingIsLeftOnceOver = () => !over || (phase === "resting" && calls.length === 0);

type Before = { phase: Scrub };

const wasActive = (before: Before) => before.phase === "dragging" || before.phase === "waiting";

export const everyDragStartsOnce = TLA.always(
  (before: Before) => calls.includes("start") === (!wasActive(before) && isActive()),
);

export const everyDragEndsOnce = TLA.always(
  (before: Before) =>
    calls.includes("end") ===
    (before.phase !== "resting" &&
      !over &&
      (phase === "resting" || (before.phase === "ending" && isActive()))),
);

export const aChangeComesOnlyInADrag = TLA.always(
  (before: Before) => !calls.includes("change") || wasActive(before) || isActive(),
);

export const theLastChangeComesBeforeTheEnd = () =>
  !calls.includes("end") || calls.at(-1) === "end" || calledExactly("end", "start");

const nothingIsEnding = () => phase !== "ending";

export const aReleasedDragEnds = TLA.leadsTo(() => !nothingIsEnding(), nothingIsEnding);
