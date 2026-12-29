import {
  arrowTarget,
  caretLimit,
  changeBetween,
  clampedCaret,
  editedField,
  editOfChange,
  emptyField,
  type MaskEdit,
  type MaskRules,
  textBefore,
  viewOfField,
} from "#/packages/primitives/src/internal-mask-decisions.ts";

type Raw = "" | "1" | "2" | "11" | "12";
type Caret = 0 | 1 | 2 | 3 | 4;
type Char = "1" | "2";
type Cells = readonly string[];

const raws: readonly Raw[] = ["", "1", "2", "11", "12"];
const carets: readonly Caret[] = [0, 1, 2, 3, 4];
const takes: Cells = ["", "1", "", "12"];
const firstPlace = 1;

const slots = [
  { kind: "literal", char: "(", optional: false },
  { kind: "token", pattern: /1/, optional: false },
  { kind: "literal", char: "-", optional: false },
  { kind: "token", pattern: /[12]/, optional: false },
] as const;

const rules: MaskRules = {
  layoutOf: () => ({ slots, slotChar: "_" }),
  alwaysShowMask: false,
  showMaskOnFocus: true,
  autoClear: false,
};

let raw!: Raw;
let start!: Caret;
let end!: Caret;

if (start > end) process.exit();

const demand = (holds: boolean, rule: string) => {
  if (!holds) throw new Error(rule);
};

const rawOf = (text: string): Raw => {
  const known = raws.find((each) => each === text);
  if (known === undefined) throw new Error("theValueFitsTheMask");
  return known;
};

const caretOf = (at: number): Caret => {
  const known = carets.find((each) => each === at);
  if (known === undefined) throw new Error("theCaretStaysInTheField");
  return known;
};

const cellsOf = (value: Raw): Cells =>
  value === "2" ? ["", "", "", "2"] : ["", value.slice(0, 1), "", value.slice(1)];

const upTo = (cells: Cells, caret: number) => cells.slice(0, caret).join("");

const behind = (cells: Cells, caret: number) => cells.slice(caret).join("");

const tokensBefore = (caret: number) => carets.filter((at) => at < caret && takes[at] !== "");

const lastBefore = (value: Raw, caret: number) => cellsOf(value)[tokensBefore(caret).at(-1) ?? 0];

const viewNow = () => viewOfField({ ...emptyField, raw, focused: true }, rules);

const from = () => Math.min(start, caretLimit(viewNow()));

type Was = { raw: Raw; start: Caret; end: Caret };

const edit = (asked: MaskEdit): Was => {
  const was = { raw, start, end };
  const step = editedField({ ...emptyField, raw, focused: true }, asked, start, rules);
  raw = step === undefined ? raw : rawOf(step.field.raw);
  start = step === undefined ? start : caretOf(step.caret);
  end = step === undefined ? end : start;
  if (raw !== was.raw) {
    demand(end <= caretLimit(viewNow()), "aChangeLeavesOneCaretInTheValue");
  }
  return was;
};

const stays = (was: Was) => raw === was.raw && start === was.start && end === was.end;

const placed = (text: string, from: number) => {
  let next = from;
  let kept = "";
  for (const char of Array.from(text)) {
    const at = carets.find((each) => each >= next && takes[each]?.includes(char));
    if (at === undefined) continue;
    kept += char;
    next = at + 1;
  }
  return { kept, next };
};

const placeFrom = (caret: number) =>
  carets.find((at) => at >= caret && (at === takes.length || takes[at] !== ""));

const insert = (chars: string) => {
  const caret = from();
  const added = placed(chars, caret);
  const was = edit({ start, end, asks: { insert: chars } });
  if (added.kept === "") {
    demand(stays(was), "aCharacterNoSlotTakesChangesNothing");
    return;
  }
  const cells = cellsOf(was.raw);
  const put = placed(added.kept, placed(upTo(cells, caret), 0).next);
  const rest = placed(behind(cells, was.end), put.next);
  demand(
    raw === upTo(cells, caret) + added.kept + rest.kept,
    "anInsertedTextPushesTheRestBehindIt",
  );
  demand(
    start === Math.min(placeFrom(put.next) ?? takes.length, caretLimit(viewNow())),
    "theCaretGoesBehindTheInsertedText",
  );
};

export const typeChar = (char: Char) => insert(char);

export const paste = () => {
  insert("12");
};

const erasedSelection = (was: Was) => {
  if (was.start === was.end) return;
  const cells = cellsOf(was.raw);
  demand(
    raw === upTo(cells, was.start) + behind(cells, was.end),
    "aSelectionLosesOnlyItsOwnCharacters",
  );
  demand(
    start === Math.min(Math.max(was.start, firstPlace), caretLimit(viewNow())),
    "anErasedSelectionLeavesTheCaretAtItsStart",
  );
};

const erasedBefore = (was: Was, caret: number) => {
  if (was.start !== was.end) return;
  const hasOneBefore = tokensBefore(caret).length > 0 && lastBefore(was.raw, caret) !== "";
  const taken = was.raw.length - raw.length;
  demand(taken === 0 || taken === 1, "backspaceTakesAtMostOneCharacterFromACaret");
  if (hasOneBefore) demand(taken === 1, "backspaceTakesTheCharacterBeforeTheCaret");
  if (taken === 1) {
    const emptied = tokensBefore(caret).at(-1) ?? 0;
    demand(
      start === Math.min(emptied, caretLimit(viewNow())),
      "backspaceLeavesTheCaretInThePlaceItEmptied",
    );
  }
};

export const backspace = () => {
  const caret = from();
  const was = edit({ start, end, asks: "backward" });
  erasedSelection(was);
  erasedBefore(was, caret);
};

export const deleteKey = () => {
  const was = edit({ start, end, asks: "forward" });
  erasedSelection(was);
  if (was.start !== was.end) return;
  const cells = cellsOf(was.raw);
  const ahead = carets.find((at) => at >= was.start && at < takes.length && takes[at] !== "");
  const isHeld = ahead !== undefined && cells[ahead] !== "";
  demand(
    was.raw.length - raw.length === (isHeld ? 1 : 0),
    "deleteTakesTheCharacterAheadOfTheCaret",
  );
  const kept = isHeld ? Math.min(was.start, caretLimit(viewNow())) : was.start;
  demand(start === kept, "deleteKeepsTheCaretInTheValue");
};

export const eraseToStart = () => {
  const caret = from();
  const was = edit({ start, end, asks: "toStart" });
  erasedSelection(was);
  if (was.start !== was.end) return;
  demand(raw.length === behind(cellsOf(was.raw), caret).length, "itErasesToTheStart");
  demand(start === firstPlace, "itErasesToTheFirstPlace");
};

const browserErases = (first: number, inputType: string): Was => {
  const view = viewNow();
  const text = view.display.slice(0, first) + view.display.slice(end);
  const change = changeBetween(textBefore(view, text, first, inputType), text, first);
  return edit(editOfChange(change, inputType));
};

export const cut = () => {
  if (start < end) erasedSelection(browserErases(start, "deleteByCut"));
};

export const phoneBackspace = () => {
  if (start !== end || start === 0) return;
  const caret = from();
  erasedBefore(browserErases(start - 1, "deleteContentBackward"), caret);
};

const go = (to: number) => {
  start = caretOf(to);
  end = start;
};

const arrow = (forward: boolean) => {
  const view = viewNow();
  const native = Math.min(Math.max(start + (forward ? 1 : -1), 0), view.display.length);
  go(arrowTarget(view, start, forward) ?? native);
};

const isAPlace = (caret: Caret) => caret === 1 || caret === 3 || caret === 4;

export const arrowRight = () => {
  if (start !== end) return;
  const was = start;
  arrow(true);
  demand(start > was || was === 4, "theRightArrowGoesOn");
  demand(isAPlace(start), "theRightArrowStopsAtAPlaceForACharacter");
};

export const arrowLeft = () => {
  if (start !== end) return;
  const was = start;
  arrow(false);
  const literalsPassed = was === 3 ? 2 : was - 1;
  demand(start === Math.max(literalsPassed, 0), "theLeftArrowGoesBackPastLiterals");
};

export const click = () => {
  if (start !== end) return;
  const was = start;
  const view = viewNow();
  const limit = caretLimit(view);
  go(clampedCaret(start, view));
  demand(start === (was > limit || was < firstPlace ? limit : was), "aClickPutsTheCaretInTheValue");
};

export const theCaretIsInOrder = () => start <= end;
