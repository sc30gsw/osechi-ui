import { TLA } from "tla";
import {
  type Grip,
  gripAfter,
  type GripSignal,
} from "#/packages/primitives/src/internal-splitter-decisions.ts";

type Pointer = 1 | 2;
type Place = 0 | 1;

const free = 0;

let holder: 0 | Pointer = free;
let from: Place = 0;
let resizing = false;
let waits = false;
let at: [Place, Place] = [0, 0];
let last: Place = 0;
let shown: Place = 0;
let starts = false;
let ends = false;

const gripNow = (): Grip | undefined =>
  holder === free ? undefined : { pointer: holder, resizing, waits };

const placeOf = (pointer: Pointer): Place => (pointer === 1 ? at[0] : at[1]);

const heldNow = () => [holder, from, resizing, waits, last, shown].join();

const isYesOrNo = (told: unknown) => told === true || told === false;

const step = (signal: Omit<GripSignal, "isAway">, place: Place) => {
  const next = gripAfter(gripNow(), { ...signal, isAway: place !== from });
  holder = next.grip === undefined ? free : (next.grip.pointer as Pointer);
  resizing = next.grip === undefined ? false : next.grip.resizing;
  waits = next.grip === undefined ? false : next.grip.waits;
  if (next.resizes) shown = place;
  if (![resizing, waits, next.starts, next.resizes, next.ends].every(isYesOrNo)) {
    throw new Error("aStepTellsWhatHappens");
  }
  starts = next.starts;
  ends = next.ends;
  if (holder !== free) return;
  from = 0;
  last = 0;
};

const isStray = (pointer: Pointer) => holder !== free && holder !== pointer;

const strayChangesNothing = (before: string) => {
  if (heldNow() !== before || starts || ends) throw new Error("aStrayPointerChangesNothing");
};

export const press = (pointer: Pointer) => {
  const before = heldNow();
  const stray = isStray(pointer);
  const wasResizing = resizing;
  step({ kind: "press", pointer }, placeOf(pointer));
  if (stray) {
    strayChangesNothing(before);
    return;
  }
  if (holder !== pointer || resizing || waits || starts || ends !== wasResizing) {
    throw new Error("aPressTakesTheHandleAndEndsTheResizeBeforeIt");
  }
  from = placeOf(pointer);
  last = placeOf(pointer);
};

export const move = (pointer: Pointer) => {
  const before = heldNow();
  const isHeld = holder === pointer;
  const wasResizing = resizing;
  at = pointer === 1 ? [at[0] === 0 ? 1 : 0, at[1]] : [at[0], at[1] === 0 ? 1 : 0];
  step({ kind: "move", pointer }, placeOf(pointer));
  if (!isHeld) {
    strayChangesNothing(before);
    return;
  }
  last = placeOf(pointer);
  if (holder !== pointer || !waits || resizing !== wasResizing || starts || ends) {
    throw new Error("aMoveWaitsForItsFrame");
  }
};

export const frame = () => {
  if (!waits) return;
  const held = holder;
  const resizes = resizing || last !== from;
  step({ kind: "frame", pointer: holder }, last);
  if (holder !== held || waits || resizing !== resizes || ends) {
    throw new Error("aFrameResizesToTheLastPlace");
  }
  if (resizes && shown !== last) throw new Error("aFrameShowsTheLastPlace");
};

export const release = (pointer: Pointer) => {
  const before = heldNow();
  const isHeld = holder === pointer;
  const place = placeOf(pointer);
  const resizes = resizing || place !== from;
  const wasShown = shown;
  step({ kind: "release", pointer }, place);
  if (!isHeld) {
    strayChangesNothing(before);
    return;
  }
  if (holder !== free || ends !== resizes || shown !== (resizes ? place : wasShown)) {
    throw new Error("aReleaseEndsTheResizeWhereThePointerIs");
  }
};

const endWhereItIs = (signal: Omit<GripSignal, "isAway">) => {
  const wasResizing = resizing;
  const wasShown = shown;
  step(signal, from);
  if (holder !== free || starts || ends !== wasResizing || shown !== wasShown) {
    throw new Error("aCancelEndsTheResizeWhereThePanesAre");
  }
};

export const cancel = (pointer: Pointer) => {
  if (holder === pointer) {
    endWhereItIs({ kind: "cancel", pointer });
    return;
  }
  const before = heldNow();
  step({ kind: "cancel", pointer }, placeOf(pointer));
  strayChangesNothing(before);
};

export const letGo = () => {
  if (holder !== free) {
    endWhereItIs({ kind: "letGo", pointer: free });
    return;
  }
  const before = heldNow();
  step({ kind: "letGo", pointer: free }, from);
  strayChangesNothing(before);
};

export const nothingGoesOnWithNoHolder = () => holder !== free || (!waits && !resizing);

type Before = { resizing: boolean; shown: Place };

export const aResizeStartsOnce = TLA.always((before: Before) => !starts || !before.resizing);

export const everyResizeThatStartsIsTold = TLA.always(
  (before: Before) => before.resizing || !resizing || starts,
);

export const everyResizeThatStopsIsTold = TLA.always(
  (before: Before) => !(before.resizing || starts) || resizing || ends,
);

export const onlyAResizeEnds = TLA.always((before: Before) => !ends || before.resizing || starts);

export const thePanesMoveOnlyInAResize = TLA.always(
  (before: Before) => shown === before.shown || before.resizing || starts,
);
