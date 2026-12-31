import { TLA } from "tla";
import {
  type LongPress,
  longPressAfter,
  type LongPressCall,
  type LongPressInput,
  type LongPressSignal,
  movedTooFar,
} from "#/packages/primitives/src/internal-long-press-decisions.ts";

let listed!: { mouse: boolean; touch: boolean };
let cancelsOnMove!: boolean;
let phase: LongPress["phase"] = "idle";
let input: LongPressInput | "none" = "none";
let called: LongPressCall = "none";

const isListed = (by: LongPressInput) => (by === "mouse" ? listed.mouse : listed.touch);

const pressNow = (): LongPress =>
  phase === "idle" || input === "none" ? { phase: "idle" } : { phase, input };

const eventsNow = () => (["mouse", "touch"] as const).filter(isListed);

const take = (signal: LongPressSignal) => {
  const { press, call } = longPressAfter(pressNow(), signal, eventsNow());
  phase = press.phase;
  input = press.phase === "idle" ? "none" : press.input;
  called = call;
};

const move = (by: LongPressInput, distance: number) => {
  if (movedTooFar({ x: 0, y: 0 }, { x: distance, y: 0 }, cancelsOnMove)) {
    take({ type: "tooFar", input: by });
  } else called = "none";
};

export const start = (by: LongPressInput) => {
  const starts = phase === "idle" && isListed(by);
  const before = phase;
  take({ type: "start", input: by });
  if ((called === "onStart") !== starts || (starts && input !== by)) {
    throw new Error("aListedInputStartsAPressOfItsOwn");
  }
  if (phase !== (starts ? "pressed" : before)) throw new Error("aStartLeavesAPressAsItIs");
};

export const end = (by: LongPressInput) => {
  const ends = phase !== "idle" && (input === by || isListed(by));
  const before = phase;
  take({ type: "end", input: by });
  if (phase !== (ends ? "idle" : before)) throw new Error("theInputThatStartedAPressEndsIt");
};

export const moveFar = (by: LongPressInput) => {
  const cancels = phase === "pressed" && cancelsOnMove && (input === by || isListed(by));
  const before = phase;
  move(by, 11);
  if (phase !== (cancels ? "idle" : before)) throw new Error("onlyAMoveThatCountsCancels");
};

export const moveNear = (by: LongPressInput) => {
  const before = phase;
  move(by, 10);
  if (phase !== before) throw new Error("aShortMoveCancelsNothing");
};

export const list = (by: LongPressInput) => {
  listed =
    by === "mouse"
      ? { mouse: !listed.mouse, touch: listed.touch }
      : { mouse: listed.mouse, touch: !listed.touch };
  called = "none";
};

export const held = () => {
  if (phase !== "pressed") return;
  take({ type: "held" });
  if (called !== "onLongPress") throw new Error("aPressThatIsHeldTurnsLong");
};

export const onlyAPressHasAnInput = () => (phase === "idle") === (input === "none");

type Before = { phase: LongPress["phase"]; input: LongPressInput | "none" };

export const aLongPressIsToldOnce = TLA.always(
  (before: Before) =>
    (called === "onLongPress") === (before.phase === "pressed" && phase === "long"),
);

export const everyPressEndsWithOneCall = TLA.always(
  (before: Before) =>
    (called === "onFinish") === (before.phase === "long" && phase === "idle") &&
    (called === "onCancel") === (before.phase === "pressed" && phase === "idle"),
);

export const aPressNeverStartsInsideAnother = TLA.always(
  (before: Before) => called !== "onStart" || before.phase === "idle",
);

export const onlyAChangeOfThePressIsTold = TLA.always(
  (before: Before) => (called === "none") === (before.phase === phase),
);

export const aPressKeepsItsInput = TLA.always(
  (before: Before) => before.phase === "idle" || phase === "idle" || before.input === input,
);

export const onlyAListedInputStartsAPress = () =>
  called !== "onStart" || (input !== "none" && isListed(input));
