import { TLA } from "tla";
import {
  completes,
  isFilled,
  keyStep,
  pasteStep,
  pinCells,
  pinText,
  typedStep,
} from "#/packages/core/src/pin-input-states.ts";
import type { PinCells, PinRules, PinStep } from "#/packages/core/src/pin-input-states.ts";

type Place = 1 | 2 | 3;
type Row = [string, string, string];
type Character = "a" | "b";
type Answer = "taken" | "refused";

const codes = { nothing: "", two: "ab", whole: "aba", gap: " ba" } as const;

const wrongCharacter = "-";

const rules: PinRules = {
  type: "alphanumeric",
  manageFocus: true,
  readOnly: false,
  digitKeysOnly: false,
};

let page: "live" | "left" = "live";
let app!: "free" | "holds";
let cells!: ["none", "none", "none"] | ["a", "b", "a"];
let shows!: ["none", "none", "none"] | ["a", "b", "a"];
let focus: 0 | Place = 0;
let announced = false;
let completed = false;

const isSame = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((cell, at) => cell === other[at]);

if (!isSame(cells, shows)) process.exit();

const isSettled = () => isSame(cells, shows);

const isHere = () => page === "live" && focus !== 0;

const cellsNow = (): PinCells => cells.map((cell: string) => (cell === "none" ? "" : cell));

const rowOf = (row: PinCells) => row.map((cell) => (cell === "" ? "none" : cell)) as Row;

const holdCells = (row: PinCells) => {
  cells = rowOf(row) as typeof cells;
};

const showCells = (row: PinCells) => {
  shows = rowOf(row) as typeof shows;
};

const cellNow = () => cellsNow()[focus - 1] ?? "";

const beyond = (place: number) => (place >= 1 && place <= 3 ? place : focus) as typeof focus;

const turn = (place: typeof focus, shown: PinCells) => {
  focus = place;
  showCells(shown);
  completed = false;
};

const focusAfter = (step: PinStep) => {
  if (step.focus !== undefined) focus = (step.focus + 1) as typeof focus;
};

const answer = (step: PinStep | undefined, written: PinCells, given: Answer, wanted: PinCells) => {
  if (step?.cells === undefined) throw new Error("aChangeOfACellIsAsked");
  if (!isSame(step.cells, wanted)) throw new Error("aChangeIsOfItsOwnCellAlone");
  const before = cellsNow();
  completed = completes(announced, before, step.cells);
  if (completed !== (wanted.every(Boolean) && !(announced && before.every(Boolean)))) {
    throw new Error("aCodeCompletesOnceUntilACellIsEmpty");
  }
  announced = isFilled(step.cells);
  if (announced !== wanted.every(Boolean)) throw new Error("onlyAFullCodeIsAnnounced");
  if (given === "taken") {
    holdCells(app === "holds" ? pinCells(3, pinText(step.cells)) : step.cells);
  }
  if (given === "taken" && !isSame(cellsNow(), wanted)) {
    throw new Error("aTakenChangeIsHeldAsItWasAsked");
  }
  if (given === "refused" && !isSame(cellsNow(), before)) {
    throw new Error("aRefusedChangeKeepsTheCells");
  }
  showCells(app === "free" || !isSame(cellsNow(), before) ? cellsNow() : written);
  focusAfter(step);
};

const canAnswer = (given: Answer) => isHere() && (given === "taken" || app === "holds");

const withCell = (text: string) => cellsNow().with(focus - 1, text);

const put = (text: string, character: Character, given: Answer) => {
  const wanted = beyond(focus + 1);
  const step = typedStep(cellsNow(), focus - 1, text, rules, false);
  answer(step, withCell(text), given, withCell(character));
  if (focus !== wanted) throw new Error("aTypedCharacterMovesTheFocusOn");
};

export const type = (character: Character, given: Answer) => {
  if (!canAnswer(given) || cellNow() === character) return;
  put(character, character, given);
};

export const add = (character: Character, given: Answer) => {
  if (!canAnswer(given) || cellNow() === "" || cellNow() === character) return;
  put(`${cellNow()}${character}`, character, given);
};

const staysAt = (place: number) => {
  if (focus !== place) throw new Error("theFocusStaysWhereNothingMovesIt");
};

export const mistype = (given: Answer) => {
  if (!canAnswer(given)) return;
  const place = focus;
  const step = typedStep(cellsNow(), focus - 1, wrongCharacter, rules, false);
  answer(step, withCell(wrongCharacter), given, withCell(""));
  staysAt(place);
};

export const addWrong = () => {
  if (!isHere() || cellNow() === "") return;
  const text = `${cellNow()}${wrongCharacter}`;
  const place = focus;
  const step = typedStep(cellsNow(), focus - 1, text, rules, false);
  if (step === undefined || step.cells !== undefined) {
    throw new Error("aWrongCharacterBesideOneChangesNothing");
  }
  focusAfter(step);
  turn(focus, withCell(text));
  staysAt(place);
};

const pressKey = (key: string) =>
  keyStep(cellsNow(), focus - 1, { key, ctrlKey: false, metaKey: false }, rules);

export const erase = (given: Answer) => {
  if (!canAnswer(given)) return;
  const place = focus;
  answer(pressKey("Delete"), cellsNow(), given, withCell(""));
  staysAt(place);
};

export const backspace = (given: Answer) => {
  if (!canAnswer(given) || cellNow() === "") return;
  const wanted = focus === 3 ? focus : beyond(focus - 1);
  answer(pressKey("Backspace"), cellsNow(), given, withCell(""));
  if (focus !== wanted) throw new Error("backspaceMovesTheFocusBackButFromTheLastCell");
};

const paste = (text: string, given: Answer, wanted: PinCells, place: Place) => {
  if (!canAnswer(given) || !isSettled()) return;
  answer(pasteStep(cellsNow(), text, rules), cellsNow(), given, wanted);
  if (focus !== place) throw new Error("aPasteMovesTheFocusToTheFirstFreeCell");
};

export const pasteTwo = (given: Answer) => paste("a b", given, ["a", "b", ""], 3);

export const pasteAll = (given: Answer) => paste("abab", given, ["a", "b", "a"], 3);

const moveBy = (key: string, wanted: number) => {
  const step = pressKey(key);
  if (step === undefined || step.cells !== undefined) throw new Error("aMoveKeepsTheCells");
  focusAfter(step);
  turn(focus, cellsNow());
  if (focus !== wanted) throw new Error("aKeyMovesTheFocusToTheCellBeside");
};

export const typeAgain = () => {
  if (!isHere() || cellNow() === "") return;
  moveBy(cellNow(), beyond(focus + 1));
};

export const right = () => {
  if (!isHere()) return;
  moveBy("ArrowRight", beyond(focus + 1));
};

export const left = () => {
  if (!isHere()) return;
  moveBy("ArrowLeft", beyond(focus - 1));
};

export const backOver = () => {
  if (!isHere() || cellNow() !== "") return;
  moveBy("Backspace", beyond(focus - 1));
};

export const blur = () => {
  if (!isHere() || !isSettled()) return;
  turn(0, cellsNow());
};

export const press = (place: Place) => {
  if (page !== "live" || !isSettled() || focus === place) return;
  turn(place, cellsNow());
};

export const write = (code: "nothing" | "two" | "whole" | "gap") => {
  const next = pinCells(3, codes[code]);
  if (page !== "live" || app !== "holds" || isSame(cellsNow(), next)) return;
  holdCells(next);
  showCells(next);
  completed = false;
};

export const resetTheForm = () => {
  if (page !== "live" || !isSettled()) return;
  const before = cellsNow();
  turn(focus, before);
  if (!isSame(cellsNow(), before) || !isSettled()) throw new Error("aFormResetKeepsTheCode");
};

export const settle = () => {
  if (page !== "live" || isSettled()) return;
  showCells(cellsNow());
  completed = false;
};

TLA.fair(settle);

export const leave = () => {
  if (page !== "live") return;
  page = "left";
  focus = 0;
  completed = false;
};

export const aCodeHasThreeCells = () => cells.length === 3 && shows.length === 3;

export const aFreePinInputShowsItsCellsButForARefusedCharacterBeside = () =>
  app === "holds" ||
  shows.every(
    (shown: string, at) =>
      shown === cells[at] || (cells[at] !== "none" && shown === `${cells[at]}${wrongCharacter}`),
  );

export const onlyAFullCodeCompletes = () =>
  !completed || app === "holds" || cellsNow().every(Boolean);

type Before = { page: "live" | "left"; shows: Row };

export const aPinInputThatLeftIsNotWritten = TLA.always(
  (before: Before) => before.page === "live" || isSame(shows, before.shows),
);

const theCellsShowOrItLeft = () => isSettled() || page === "left";

export const theCellsShowInTheEnd = TLA.leadsTo(
  () => !theCellsShowOrItLeft(),
  theCellsShowOrItLeft,
);
