import { TLA } from "tla";
import {
  type CropperGesture,
  type CropperGrip,
  type CropperMotion,
  holds,
  isTap,
  lifted,
  motionOf,
  movedFar,
  noGesture,
  pressed,
} from "#/packages/core/src/image-cropper-states.ts";

type Pointer = 1 | 2 | 3;
type Moves = "image" | "window";

const mouse = 1;
const free = 0;

let resizable!: boolean;
let kind: CropperGesture["kind"] = "none";
let first: 0 | Pointer = free;
let second: 0 | Pointer = free;
let firstMoves: "none" | Moves = "none";
let secondMoves: "none" | Moves = "none";
let still = false;
let does: "nothing" | "tap" | CropperMotion = "nothing";

const heldBy = (pointer: number, moves: "none" | Moves) => ({
  pointer,
  touch: pointer !== mouse,
  moves: moves === "window" ? moves : ("image" as const),
});

const gestureNow = (): CropperGesture => {
  if (kind === "none") return noGesture;
  if (kind === "resize") return { kind, pointer: first };
  const one = heldBy(first, firstMoves);
  if (kind === "drag") return { kind, held: one, still };
  return { kind, held: [one, heldBy(second, secondMoves)] };
};

const hold = (gesture: CropperGesture) => {
  const [one, other] =
    gesture.kind === "pinch"
      ? gesture.held
      : [gesture.kind === "drag" ? gesture.held : undefined, undefined];
  kind = gesture.kind;
  first = (gesture.kind === "resize" ? gesture.pointer : (one?.pointer ?? free)) as typeof first;
  second = (other?.pointer ?? free) as typeof second;
  firstMoves = one?.moves ?? "none";
  secondMoves = other?.moves ?? "none";
  still = gesture.kind === "drag" && gesture.still;
};

const isHeld = (pointer: Pointer) => pointer === first || pointer === second;

const heldNow = () => `${kind} ${first} ${second} ${firstMoves} ${secondMoves} ${still}`;

const holdsNow = (expected: string, rule: string) => {
  if (heldNow() !== expected) throw new Error(rule);
};

const gripped = (grip: CropperGrip): Moves => (grip === "image" ? "image" : "window");

const afterAPress = (pointer: Pointer, grip: CropperGrip) => {
  if (kind === "none") {
    return grip === "corner"
      ? `resize ${pointer} 0 none none false`
      : `drag ${pointer} 0 ${gripped(grip)} none true`;
  }
  const joins = kind === "drag" && first !== mouse && pointer !== mouse && pointer !== first;
  return joins ? `pinch ${first} ${pointer} ${firstMoves} ${gripped(grip)} false` : heldNow();
};

export const press = (pointer: Pointer, grip: CropperGrip) => {
  if (!resizable && grip !== "image") return;
  const expected = afterAPress(pointer, grip);
  hold(pressed(gestureNow(), { pointer, touch: pointer !== mouse, on: grip }));
  does = "nothing";
  holdsNow(expected, "aPressStartsAGestureOrJoinsTheOtherFinger");
};

const moved = () => {
  if (kind === "resize") return "corner";
  return kind === "pinch" ? "zoom" : firstMoves;
};

const travel = (pointer: Pointer) => {
  const gesture = gestureNow();
  const motion = motionOf(gesture, pointer);
  does = motion ?? "nothing";
  if (does !== (isHeld(pointer) ? moved() : "nothing")) {
    throw new Error("aHeldPointerMovesWhatItGrips");
  }
  return gesture;
};

export const nudge = (pointer: Pointer) => {
  travel(pointer);
};

export const pull = (pointer: Pointer) => {
  const isStill = still && !isHeld(pointer);
  const expected = `${kind} ${first} ${second} ${firstMoves} ${secondMoves} ${isStill}`;
  hold(movedFar(travel(pointer), pointer));
  holdsNow(expected, "onlyAHeldPointerThatTravelsEndsATap");
};

const afterALift = (pointer: Pointer) => {
  if (!isHeld(pointer)) return heldNow();
  if (kind !== "pinch") return "none 0 0 none none false";
  return pointer === first
    ? `drag ${second} 0 ${secondMoves} none false`
    : `drag ${first} 0 ${firstMoves} none false`;
};

const lift = (gesture: CropperGesture, pointer: Pointer) => {
  const expected = afterALift(pointer);
  if (holds(gesture, pointer) !== isHeld(pointer)) {
    throw new Error("aGestureHoldsThePointersThatPressed");
  }
  hold(lifted(gesture, pointer));
  holdsNow(expected, "aLiftLeavesTheOtherFinger");
};

export const release = (pointer: Pointer) => {
  const gesture = gestureNow();
  const taps = still && isHeld(pointer);
  does = isTap(gesture, pointer) ? "tap" : "nothing";
  lift(gesture, pointer);
  if ((does === "tap") !== taps) throw new Error("aPressThatStayedTaps");
};

export const cancel = (pointer: Pointer) => {
  does = "nothing";
  lift(gestureNow(), pointer);
};

export const drop = () => {
  hold(noGesture);
  does = "nothing";
};

export const aPinchIsTwoFingers = () => (kind === "pinch") === (second !== free);

export const aPinchHoldsBothFingers = () =>
  kind !== "pinch" || (first !== mouse && second !== mouse && first !== second);

export const aPinchIsNoTap = () => kind !== "pinch" || !still;

export const aFixedWindowStays = () =>
  resizable ||
  (does !== "window" &&
    does !== "corner" &&
    kind !== "resize" &&
    firstMoves !== "window" &&
    secondMoves !== "window");

type Before = { kind: CropperGesture["kind"]; still: boolean };

export const aResizeIsItsPointersAlone = TLA.always(
  (before: Before) => before.kind !== "resize" || kind === "resize" || kind === "none",
);

export const aTapIsAPressThatStayed = TLA.always(
  (before: Before) => does !== "tap" || (before.kind === "drag" && before.still && kind === "none"),
);

export const aPressThatTravelledIsNeverStillAgain = TLA.always(
  (before: Before) => before.kind === "none" || before.still || !still,
);
