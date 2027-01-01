import {
  type History,
  historyFrom,
  type HistoryStep,
  onceCaughtUp,
  onceRemembered,
  stepIn,
} from "#/packages/core/src/mentions-states.ts";

type Text = "a" | "b" | "c";
type Few = "" | Text;
type Kept = `${Text}${Few}${Few}${Few}`;

const mostKept = 4;
const lastTyped = 1000;

let kept: Kept = "a";
let at = 0;
let isTyping = false;
let held: Text = "a";
let hasBegun = false;

const historyOf = (texts: string): History => ({
  entries: texts.split("").map((value) => ({ value, caret: 1, caretBefore: 1 })),
  at,
  typedAt: isTyping ? lastTyped : undefined,
});

const keep = ({ entries, at: now, typedAt }: History) => {
  kept = entries.map(({ value }) => value).join("") as Kept;
  at = now;
  isTyping = typedAt !== undefined;
};

const caughtUp = () => onceCaughtUp(historyOf(kept), held, 1);

const isFull = () => at + (held === kept.charAt(at) ? 1 : 2) >= mostKept;

const edit = (text: Text, typedAt: number | undefined) => {
  if (isFull() || text === held) return;
  const isOneRun = isTyping && typedAt !== undefined && held === kept.charAt(at);
  const before = kept.slice(0, at + 1) + (held === kept.charAt(at) ? "" : held);
  keep(onceRemembered(caughtUp(), { value: text, caret: 1, caretBefore: 1 }, typedAt));
  held = text;
  hasBegun = true;
  const shownBefore = isOneRun ? before.slice(0, -1) : before;
  if (kept !== shownBefore + (shownBefore.endsWith(text) ? "" : text)) {
    throw new Error("anEditIsKeptAfterWhatWasShownAndTheTextsAheadAreDropped");
  }
  const isTakenBack = isOneRun && shownBefore.endsWith(text);
  if (isTyping !== (typedAt !== undefined && !isTakenBack)) {
    throw new Error("aTypedTextIsOneThatMoreTypingGoesOnWith");
  }
};

export const type = (text: Text) => edit(text, lastTyped + 1);

export const choose = (text: Text) => edit(text, undefined);

export const pause = () => {
  if (!isTyping) return;
  isTyping = false;
};

export const write = (text: Text) => {
  if (text === held || at + 1 >= mostKept) return;
  held = text;
  if (!hasBegun) keep(historyFrom(text, 1));
};

const stepped = (way: "undo" | "redo"): (HistoryStep & { history: History }) | undefined =>
  stepIn(caughtUp(), way);

export const undo = () => {
  const step = stepped("undo");
  hasBegun = true;
  const before = kept.slice(0, held === kept.charAt(at) ? at : at + 1);
  if ((step?.value ?? "") !== before.slice(-1)) {
    throw new Error("anUndoShowsTheTextBeforeWhileThereIsOne");
  }
  if (step === undefined) return;
  const from = held;
  if (stepIn(step.history, "redo")?.value !== from) {
    throw new Error("aRedoAfterAnUndoShowsTheTextAgain");
  }
  keep(step.history);
  held = step.value as Text;
};

export const redo = () => {
  const step = stepped("redo");
  hasBegun = true;
  if (step === undefined) return;
  const from = held;
  if (stepIn(step.history, "undo")?.value !== from) {
    throw new Error("anUndoAfterARedoShowsTheTextAgain");
  }
  keep(step.history);
  held = step.value as Text;
};

export const thePlaceIsInWhatIsKept = () => at >= 0 && at < kept.length;

export const noTextIsKeptTwiceInARow = () =>
  kept.split("").every((text, place) => text !== kept.charAt(place + 1));

export const typingEndsWhereTheUserIs = () => !isTyping || at === kept.length - 1;
