export type UndoPhase = "idle" | "undoable" | "settled";

export type UndoHold = "pointer" | "focus" | "hiddenPage";

export type UndoState = {
  readonly phase: UndoPhase;
  readonly holds: Readonly<Record<UndoHold, boolean>>;
};

export type UndoCall = "onAct" | "onUndo" | "onSettle";

export type UndoStep = { readonly state: UndoState; readonly call?: UndoCall };

export const startOfUndo = {
  phase: "idle",
  holds: { pointer: false, focus: false, hiddenPage: false },
} as const satisfies UndoState;

export function isSpent(state: UndoState, once: boolean): boolean {
  return once && state.phase === "settled";
}

export function pressed(
  state: UndoState,
  given: { readonly isTooSoon: boolean; readonly once: boolean },
): UndoStep {
  if (given.isTooSoon || isSpent(state, given.once)) return { state };
  if (state.phase === "undoable") return { state: movedTo("idle", state), call: "onUndo" };
  return { state: movedTo("undoable", state), call: "onAct" };
}

export function settled(state: UndoState): UndoStep {
  return state.phase === "undoable"
    ? { state: movedTo("settled", state), call: "onSettle" }
    : { state };
}

export function rested(state: UndoState, once: boolean): UndoState {
  return state.phase === "settled" && !once ? { phase: "idle", holds: state.holds } : state;
}

export function holding(state: UndoState, hold: UndoHold, isOn: boolean): UndoState {
  if (state.holds[hold] === isOn) return state;
  if (hold !== "hiddenPage" && state.phase !== "undoable") return state;
  const next = (name: UndoHold) => (name === hold ? isOn : state.holds[name]);
  return {
    phase: state.phase,
    holds: { pointer: next("pointer"), focus: next("focus"), hiddenPage: next("hiddenPage") },
  };
}

export function letGo(state: UndoState): UndoState {
  return movedTo(state.phase, state);
}

function movedTo(phase: UndoPhase, state: UndoState): UndoState {
  return { phase, holds: { pointer: false, focus: false, hiddenPage: state.holds.hiddenPage } };
}

export function timeRuns(state: UndoState): boolean {
  return state.phase === "undoable" && !Object.values(state.holds).includes(true);
}
