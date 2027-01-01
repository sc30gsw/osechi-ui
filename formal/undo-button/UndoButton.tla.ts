import {
  holding,
  isSpent,
  letGo,
  pressed,
  rested,
  settled,
  startOfUndo,
  timeRuns,
  type UndoHold,
  type UndoState,
  type UndoStep,
} from "#/packages/animated/src/internal-undo-decisions.ts";

type OnTheButton = "stays" | "away" | "back";

let once!: boolean;
let hasAnEnd!: boolean;
let state: UndoState = startOfUndo;
let isTooSoon = false;
let isOnThePage = true;
let actsUnanswered = 0;
let pointer: OnTheButton = "away";
let focus: OnTheButton = "away";
let isPageHidden = false;

const stays = (place: OnTheButton): OnTheButton => (place === "away" ? "away" : "stays");

const take = ({ state: next, call }: UndoStep) => {
  state = next;
  if (call === undefined) return;
  pointer = stays(pointer);
  focus = stays(focus);
  actsUnanswered += call === "onAct" ? 1 : -1;
  isTooSoon = true;
};

export const press = () => {
  if (!isOnThePage || isPageHidden) return;
  const before = state;
  const isIgnored = isTooSoon || isSpent(state, once);
  take(pressed(state, { isTooSoon, once }));
  if (isIgnored) {
    if (state !== before) throw new Error("aPressTooSoonOrSpentChangesNothing");
  } else if (before.phase === "undoable") {
    if (state.phase !== "idle") throw new Error("anUndoGivesTheButtonBack");
  } else {
    if (!timeRuns(state)) throw new Error("thePressThatActsStartsTheTime");
    if (state.holds.pointer !== false || state.holds.focus !== false) {
      throw new Error("thePressThatActsForgetsThePointerAndTheFocus");
    }
  }
};

export const aMomentPasses = () => {
  isTooSoon = false;
};

export const timeIsUp = () => {
  if (!isOnThePage || !hasAnEnd || !timeRuns(state)) return;
  take(settled(state));
  if (state.phase !== "settled") throw new Error("theEndOfTheTimeSettles");
};

export const labelRests = () => {
  if (!isOnThePage || state.phase !== "settled") return;
  state = rested(state, once);
  isTooSoon = false;
  if (state.phase !== (once ? "settled" : "idle")) throw new Error("onlyOnceKeepsTheButtonSettled");
};

const hold = (name: UndoHold, isOn: boolean) => {
  state = holding(state, name, isOn);
};

export const pointerComes = () => {
  if (!isOnThePage || pointer !== "away") return;
  pointer = state.phase === "undoable" ? "back" : "stays";
  hold("pointer", true);
};

export const pointerLeaves = () => {
  if (!isOnThePage || pointer === "away") return;
  pointer = "away";
  hold("pointer", false);
};

export const focusComes = () => {
  if (!isOnThePage || focus !== "away") return;
  focus = state.phase === "undoable" ? "back" : "stays";
  hold("focus", true);
};

export const focusLeaves = () => {
  if (!isOnThePage || focus === "away") return;
  focus = "away";
  hold("focus", false);
};

export const pageHides = () => {
  if (!isOnThePage || isPageHidden) return;
  isPageHidden = true;
  hold("hiddenPage", true);
  if (!state.holds.hiddenPage) throw new Error("theButtonKnowsThatThePageIsHidden");
};

export const pageShows = () => {
  if (!isOnThePage || !isPageHidden) return;
  isPageHidden = false;
  hold("hiddenPage", false);
  if (state.holds.hiddenPage) throw new Error("theButtonKnowsThatThePageIsShown");
};

export const appDisables = () => {
  if (!isOnThePage) return;
  state = letGo(state);
  pointer = stays(pointer);
  focus = stays(focus);
};

export const leavesThePage = () => {
  if (!isOnThePage) return;
  isOnThePage = false;
  take(settled(state));
  if (actsUnanswered !== 0) throw new Error("noActIsLeftWithoutAnAnswer");
  state = startOfUndo;
  const { holds, phase } = state;
  const flags = [holds.pointer, holds.focus, holds.hiddenPage];
  if (phase !== "idle" || flags.some((isOn) => isOn !== false)) {
    throw new Error("aNewButtonIsAtRest");
  }
  isTooSoon = false;
  isPageHidden = false;
  pointer = "away";
  focus = "away";
};

export const eachActHasOneAnswer = () => actsUnanswered === (state.phase === "undoable" ? 1 : 0);

export const theTimeRunsUnlessTheUserIsBackOrThePageIsHidden = () =>
  timeRuns(state) ===
  (state.phase === "undoable" && !isPageHidden && pointer !== "back" && focus !== "back");

export const onlyAButtonOfOneUseIsSpent = () =>
  isSpent(state, once) === (once && state.phase === "settled");
