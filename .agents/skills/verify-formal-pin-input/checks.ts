import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.pinInput;
const kernel = "packages/core/src/pin-input-states.ts";
const asking = "packages/core/src/create-pin-cells.ts";
const fields = "packages/core/src/create-pin-fields.ts";
const differential = "tests/formal-pin-input-differential.test.ts";
const page = "packages/core/tests/pin-input-model.browser.test.tsx";
const replay =
  "the pin input model takes, from each state it reaches, the steps that the kernel in packages/core/src/pin-input-states.ts gives for typing, keys, pastes, writes, a reset, a restore and leaving";
const pageReplay =
  "a PinInput whose app holds the code takes every step of its model from every state: what the cells show, the one with the focus and whether the code was told complete, and it writes nothing after it left";

const modelBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: model, replace, with: by }],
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

const kernelBreak = (name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file: kernel, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [differential] },
      expect: { fail: [{ file: differential, test: replay }] },
    },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    kernelBreak(
      "Backspace in the last cell moves the focus",
      "The first Backspace in the last cell empties it and keeps the focus.",
      "...(index === cells.length - 1 ? {} : movedTo(cells, index - 1, rules)),",
      "...movedTo(cells, index - 1, rules),",
    ),
    kernelBreak(
      "a paste gives the last filled cell the focus",
      "A short code pasted leaves the focus in the first empty cell.",
      'const free = cells.indexOf("");',
      'const free = cells.indexOf("") - 1;',
    ),
    kernelBreak(
      "a held code closes up its gap",
      "A cell emptied between two others stays empty once the app gives the code back.",
      '.map((cell) => cell || " ")',
      ".map((cell) => cell)",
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
    modelBreak(
      "the model's Delete closes the gap",
      "The model's rule that a deletion empties only its own cell must fail when the next character takes its place.",
      '  /\\ Ask([cells EXCEPT ![focus] = "none"], cells, focus, taken)',
      "  /\\ Ask([cells EXCEPT ![focus] = cells[Beyond(focus + 1)]], cells, focus, taken)",
      "Action property aTakenDeletionEmptiesOnlyItsOwnCell is violated",
    ),
    modelBreak(
      "the model's free PinInput keeps a refused character",
      "The model's rule that a free PinInput shows its cells must fail when it shows a character that emptied its cell.",
      'IF app = "free" \\/ cells\' # cells THEN',
      "IF cells' # cells THEN",
      "Invariant aFreePinInputShowsItsCellsButForARefusedCharacterBeside is violated",
    ),
    modelBreak(
      "the model completes a code with an empty cell",
      "The model's rule that only a full code completes must fail when two characters complete.",
      "completed' = (Full(next) /\\ ~(announced /\\ Full(cells)))",
      "completed' = (Count(next) = 2)",
      "Invariant onlyAFullCodeCompletes is violated",
    ),
    modelBreak(
      "the model's fast characters replace the code",
      "The model's rule that a typed character changes only its own cell must fail when it empties the others.",
      "  Ask([cells EXCEPT ![focus] = character], [",
      "  Ask([Code(0) EXCEPT ![focus] = character], [",
      "Action property aTypedCharacterChangesOnlyItsOwnCell is violated",
    ),
    modelBreak(
      "the model takes a refused change",
      "The model's rule that a refused change keeps the cells must fail when the cells take it.",
      "IF ~taken THEN cells ELSE",
      "IF ~taken THEN next ELSE",
      "Action property aRefusedChangeKeepsTheCells is violated",
    ),
    modelBreak(
      "the model's form reset empties the cells",
      "The model's rule that a form reset keeps the code must fail when the cells show nothing.",
      "Settled /\\ Turn(focus, cells)",
      "Settled /\\ cells' = Code(0) /\\ shows' = Code(0) /\\ completed' = FALSE /\\ UNCHANGED <<page, app, focus, announced>>",
      "Action property aFormResetKeepsTheCode is violated",
    ),
    modelBreak(
      "the model's focus leaves by the first cell",
      "The model's rule that a key keeps the focus in the cells must fail when ArrowLeft in the first cell gives it away.",
      "left == Here /\\ Turn(Beyond(focus - 1), cells)",
      "left == Here /\\ Turn(focus - 1, cells)",
      "Action property aKeyKeepsTheFocusInThePinInput is violated",
    ),
    modelBreak(
      "the model writes after it left",
      "The model's rule that a PinInput that left is not written must fail when it still settles.",
      '  /\\ page = "live" /\\ ~Settled',
      "  /\\ ~Settled",
      "Action property aPinInputThatLeftIsNotWritten is violated",
    ),
    modelBreak(
      "the model never settles",
      "The model's rule that the cells show the code in the end must fail when nothing makes them.",
      "Spec == Init /\\ [][Next]_vars /\\ WF_vars(settle)",
      "Spec == Init /\\ [][Next]_vars",
      "Temporal property theCellsShowInTheEnd was violated",
    ),
  ],
});
