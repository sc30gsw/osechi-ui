import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { maskEdit, maskHistory } = formalModels;
const kernel = "packages/primitives/src/internal-mask-decisions.ts";
const primitive = "packages/primitives/src/create-mask.ts";
const differential = "tests/formal-mask-differential.test.ts";
const seed = 1223001;
const page = "packages/primitives/tests/create-mask.browser.test.ts";
const editReplay =
  "the mask edit model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-mask-decisions.ts gives for a key, a paste, a cut, an erasing, an arrow and a click";
const historyReplay =
  "the mask history model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-mask-decisions.ts gives for an edit, an undo, a redo, a focus, a blur and a reset";
const editPage =
  "every step the mask edit model takes, from each value, caret and selection, leaves a real field with the model's value and caret, and calls onChangeRaw where the value changes";
const historyPage =
  "every step the mask history model takes with autoClear true leaves a real field with the model's value, focus and history and makes the model's calls";

const kernelRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [differential] },
    expect: { fail: [{ file: differential, test }] },
  }) as const;
const pageRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern: "model takes", seed },
    expect: { fail: [{ file: page, test }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: maskEdit },
    { tool: "tlc", model: maskHistory },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "model takes", seed },
  ],
  breaks: [
    {
      name: "an erasing without a key stops at a literal",
      why: "A phone's keyboard erases the literal itself, so the character before it must go.",
      edits: [
        {
          file: kernel,
          replace: '  if (erasesOne && inputType === "deleteContentBackward") {',
          with: '  if (erasesOne && inputType === "deleteByCut") {',
        },
      ],
      steps: [kernelRun(editReplay), pageRun(editPage)],
    },
    {
      name: "the caret is not put back after an edit",
      why: "Writing the text moves the caret to the end of the value, whatever was edited.",
      edits: [
        {
          file: primitive,
          replace: "    putCaret(input, step.caret);\n",
          with: "",
        },
      ],
      steps: [pageRun(editPage)],
    },
    {
      name: "an edit keeps what was undone",
      why: "A redo after a new edit would bring back a value that never followed it.",
      edits: [
        {
          file: kernel,
          replace: "movedTo(next, { undo, redo: [] }, field.focused, rules)",
          with: "movedTo(next, { undo, redo: field.redo }, field.focused, rules)",
        },
      ],
      steps: [kernelRun(historyReplay), pageRun(historyPage)],
    },
    {
      name: "the model's Backspace stops at a literal",
      why: "The model's rule that Backspace never sticks must fail when it only looks at one place.",
      edits: [
        {
          file: maskEdit,
          replace: "  IF TokensTo(From) = {}\n",
          with: "  IF TokensTo(From) = {} \\/ ~IsToken(From)\n",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: maskEdit },
          expect: { fail: [{ file: maskEdit, saying: "backspaceNeverSticksOnALiteral" }] },
        },
        kernelRun(editReplay),
      ],
    },
  ],
});
