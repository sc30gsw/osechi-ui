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
} from "#/packages/animated/src/internal-hold-confirm-states.ts";

type Press = "none" | "holding" | "held";
type Promised = "unasked" | "pending" | "settled";
type Call = 1 | 2;

let status: ActionStatus = "idle";
let run = 0;
let arm: Arm = "off";
let press: Press = "none";
let promises: Promised[] = ["unasked", "unasked"];
let runOf: number[] = [0, 0];

const calls = () => promises.filter((each) => each !== "unasked").length;

const take = (event: ActionEvent): ActionStatus => {
  const next = actionAfter({ run, status }, event);
  run = next.run;
  status = next.status;
  return status;
};

const confirm = () => {
  const call = calls();
  if (!takesAPress(status)) throw new Error("aRunningActionIsNotStartedAgain");
  take({ kind: "start" });
  if (runOf.some((earlier) => !(earlier < run))) throw new Error("eachRunIsLaterThanTheOnesBefore");
  if (status !== "pending") throw new Error("aConfirmedActionRuns");
  promises = promises.with(call, "pending");
  runOf = runOf.with(call, run);
  arm = "off";
};

const pressShortly = () => {
  const answer: ShortPress = shortPressOn(arm, takesAPress(status));
  if (answer === "confirms") {
    if (arm !== "ready") throw new Error("onlyAPressLongAfterAShortOneConfirms");
    confirm();
  } else if (answer === "arms") {
    if (arm !== "off") throw new Error("aDoublePressDoesNotStartTheWaitAgain");
    arm = "tooSoon";
  } else if (takesAPress(status) && arm !== "tooSoon") {
    throw new Error("aShortPressOnAWaitingButtonIsAnswered");
  }
};

export const pressDown = () => {
  if (press !== "none" || !takesAPress(status)) return;
  press = "holding";
};

export const fill = () => {
  if (press !== "holding" || calls() === 2) return;
  press = "held";
  if (takesAPress(status)) confirm();
};

export const release = () => {
  if (press === "none" || (press === "holding" && calls() === 2)) return;
  const wasShort = press === "holding";
  press = "none";
  if (wasShort) pressShortly();
};

export const cancel = () => {
  if (press === "none") return;
  press = "none";
};

export const clickWithoutAPress = () => {
  if (press !== "none" || calls() === 2) return;
  pressShortly();
};

export const waitPastADoublePress = () => {
  if (arm !== "tooSoon") return;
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
  take({ kind, run: runOf[call - 1] });
  promises = promises.with(call - 1, "settled");
  if (status !== (counts ? result : before)) throw new Error("onlyTheLatestRunChangesTheStatus");
};

export const land = (call: Call) => settle(call, "landed", "done");

export const refuse = (call: Call) => settle(call, "refused", "failed");

export const waitUntilDoneEnds = () => {
  if (status !== "done") return;
  if (take({ kind: "expire" }) !== "idle") throw new Error("doneEndsInIdle");
};

export const theAppTakesTheStatusAndGivesItBack = () => {
  if (status === "idle") return;
  const dropped = run;
  if (take({ kind: "drop" }) !== "idle") throw new Error("anActionThatIsDroppedRests");
  if (run <= dropped) throw new Error("aRunThatIsDroppedCountsNoMore");
};

export const aPressCountsWhileTheButtonRestsOrHasFailed = () =>
  takesAPress(status) === (status === "idle" || status === "failed");

export const pendingMeansThatItsPromiseIsOnItsWay = () =>
  status !== "pending" ||
  promises.some((promise, at) => promise === "pending" && runOf[at] === run);

export const anArmedButtonWaitsForAPress = () => arm === "off" || takesAPress(status);

type Before = { status: ActionStatus; press: Press; arm: Arm; promises: Promised[] };

const asked = (list: readonly Promised[]) => list.filter((each) => each !== "unasked").length;

export const eachRunNeedsAFullHoldOrASecondPress = TLA.always(
  (before: Before) =>
    asked(promises) === asked(before.promises) ||
    (asked(promises) === asked(before.promises) + 1 &&
      ((before.press === "holding" && press === "held") || before.arm === "ready")),
);

export const holdingOnStartsNothing = TLA.always(
  (before: Before) => before.press !== "held" || asked(promises) === asked(before.promises),
);

export const aFailureStaysUntilTheNextTryOrTheApp = TLA.always(
  (before: Before) => before.status !== "failed" || status !== "done",
);
