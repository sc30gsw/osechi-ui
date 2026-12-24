export type LongPressInput = "mouse" | "touch";

export type LongPress =
  | { readonly phase: "idle" }
  | { readonly phase: "pressed" | "long"; readonly input: LongPressInput };

export type LongPressSignal =
  | { readonly type: "start" | "end" | "tooFar"; readonly input: LongPressInput }
  | { readonly type: "held" };

export type LongPressCall = "onStart" | "onLongPress" | "onFinish" | "onCancel" | "none";

type LongPressStep = { readonly press: LongPress; readonly call: LongPressCall };

type Point = { readonly x: number; readonly y: number };

const defaultMoveThreshold = 10;

export function longPressAfter(
  press: LongPress,
  signal: LongPressSignal,
  events: readonly LongPressInput[],
): LongPressStep {
  const unchanged: LongPressStep = { press, call: "none" };
  if (press.phase === "idle") {
    if (signal.type !== "start" || !events.includes(signal.input)) return unchanged;
    return { press: { phase: "pressed", input: signal.input }, call: "onStart" };
  }
  if (signal.type === "start") return unchanged;
  if (signal.type === "held") {
    if (press.phase === "long") return unchanged;
    return { press: { phase: "long", input: press.input }, call: "onLongPress" };
  }
  if (signal.input !== press.input && !events.includes(signal.input)) return unchanged;
  if (press.phase === "pressed") return { press: { phase: "idle" }, call: "onCancel" };
  if (signal.type === "tooFar") return unchanged;
  return { press: { phase: "idle" }, call: "onFinish" };
}

function allowedMove(cancelOnMove: boolean | number): number {
  if (cancelOnMove === false) return Number.POSITIVE_INFINITY;
  return cancelOnMove === true ? defaultMoveThreshold : cancelOnMove;
}

export function movedTooFar(from: Point, to: Point, cancelOnMove: boolean | number): boolean {
  return Math.hypot(to.x - from.x, to.y - from.y) > allowedMove(cancelOnMove);
}
