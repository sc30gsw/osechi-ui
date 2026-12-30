import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/pin-input/PinInput.tla.ts";
const kernel = "packages/core/src/pin-input-states.ts";
const asking = "packages/core/src/create-pin-cells.ts";
const fields = "packages/core/src/create-pin-fields.ts";
const page = "packages/core/tests/pin-input-model.browser.test.tsx";
const pageReplay =
  "a PinInput whose app holds the code takes every step of its model from every state: what the cells show, the one with the focus and whether the code was told complete, and it writes nothing after it left";

const modelBreak = (
  name: string,
  why: string,
  replace: string,
  by: string,
  rule: string,
  file = model,
) => ({
  name,
  why,
  edits: [{ file, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

const pageBreak = (
  name: string,
  why: string,
  replace: string,
  by: string,
  file = fields,
) => ({
  name,
  why,
  edits: [{ file, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page] },
      expect: { fail: [{ file: page, test: pageReplay }] },
    },
  ],
});

const kernelBreak = (name: string, why: string, replace: string, by: string, rule: string) =>
  modelBreak(name, why, replace, by, rule, kernel);

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    kernelBreak(
      "Backspace in the last cell moves the focus",
      "The first Backspace in the last cell empties it and keeps the focus.",
      "...(index === cells.length - 1 ? {} : movedTo(cells, index - 1, rules)),",
      "...movedTo(cells, index - 1, rules),",
      "backspaceMovesTheFocusBackButFromTheLastCell",
    ),
    kernelBreak(
      "a paste gives the last filled cell the focus",
      "A short code pasted leaves the focus in the first empty cell.",
      'const free = cells.indexOf("");',
      'const free = cells.indexOf("") - 1;',
      "aPasteMovesTheFocusToTheFirstFreeCell",
    ),
    kernelBreak(
      "a held code closes up its gap",
      "A cell emptied between two others stays empty once the app gives the code back.",
      '.map((cell) => cell || " ")',
      ".map((cell) => cell)",
      "aTakenChangeIsHeldAsItWasAsked",
    ),
    pageBreak(
      "a refused character stays",
      "The cells show the code again after a change the app refuses.",
      "owed = setTimeout(show);",
      "",
    ),
    pageBreak(
      "a PinInput that left still writes",
      "A PinInput that left the page writes nothing, though it owed a look at its cells.",
      "if (left) return;\n    const cells",
      "const cells",
    ),
    kernelBreak(
      "a character typed after the one a cell shows is not taken",
      "The character a cell does not show yet is the one typed, on whichever side of the other it is.",
      "text[1] === shown ? text[0] : text[1]",
      "text[0]",
      "aChangeIsOfItsOwnCellAlone",
    ),
    pageBreak(
      "a fast key meets the text of the last one",
      "The cells show the code again before a key reads its cell, so three characters never stand in one cell.",
      "        fields.catchUp();\n",
      "",
      asking,
    ),
    pageBreak(
      "a form reset empties the cells",
      "The cells keep the code as their default value, so a form reset leaves it.",
      "if (element.defaultValue !== cell) element.defaultValue = cell;",
      "",
    ),
    kernelBreak(
      "a code completes at each change of a full code",
      "A code is told complete once, until a cell was empty.",
      "return isFilled(next) && !(announced && isFilled(shown));",
      "return isFilled(next);",
      "aCodeCompletesOnceUntilACellIsEmpty",
    ),
    kernelBreak(
      "Backspace in the first cell gives the focus away",
      "A key keeps the focus in the cells.",
      "manageFocus && index >= 0 && index < cells.length",
      "manageFocus && index < cells.length",
      "backspaceMovesTheFocusBackButFromTheLastCell",
    ),
    kernelBreak(
      "Delete empties the next cell",
      "A deletion empties only its own cell.",
      'return rules.readOnly ? {} : { cells: putIn(cells, index, "") };',
      'return rules.readOnly ? {} : { cells: putIn(cells, index + 1, "") };',
      "aChangeIsOfItsOwnCellAlone",
    ),
    modelBreak(
      "the model's free PinInput keeps a refused character",
      "The model's rule that a free PinInput shows its cells must fail when it shows a character that emptied its cell.",
      '  showCells(app === "free" || !isSame',
      "  showCells(!isSame",
      "aFreePinInputShowsItsCellsButForARefusedCharacterBeside",
    ),
    modelBreak(
      "the model takes a refused change",
      "The model's rule that a refused change keeps the cells must fail when the cells take it.",
      '  if (given === "taken") {\n',
      "  {\n",
      "aRefusedChangeKeepsTheCells",
    ),
    modelBreak(
      "the model's form reset empties the cells",
      "The model's rule that a form reset keeps the code must fail when the cells show nothing.",
      "  turn(focus, before);",
      "  turn(focus, pinCells(3));",
      "aFormResetKeepsTheCode",
    ),
    modelBreak(
      "the model writes after it left",
      "The model's rule that a PinInput that left is not written must fail when it still settles.",
      'if (page !== "live" || isSettled()) return;',
      "if (isSettled()) return;",
      "aPinInputThatLeftIsNotWritten",
    ),
    modelBreak(
      "the model never settles",
      "The model's rule that the cells show the code in the end must fail when nothing makes them.",
      "TLA.fair(settle);\n",
      "",
      "theCellsShowInTheEnd",
    ),
  ],
});
