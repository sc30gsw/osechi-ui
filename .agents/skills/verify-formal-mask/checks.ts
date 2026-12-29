import { skillChecks } from "#/scripts/skill-checks.ts";

const maskEdit = "formal/mask/MaskEdit.tla.ts";
const maskHistory = "formal/mask/MaskHistory.tla.ts";
const kernel = "packages/primitives/src/internal-mask-decisions.ts";
const primitive = "packages/primitives/src/create-mask.ts";
const seed = 1223001;
const page = "packages/primitives/tests/create-mask.browser.test.ts";
const editPage =
  "every step the mask edit model takes, from each value, caret and selection, leaves a real field with the model's value and caret, and calls onChangeRaw where the value changes";
const historyPage =
  "every step the mask history model takes with autoClear true leaves a real field with the model's value, focus and history and makes the model's calls";

const modelRun = (model: typeof maskEdit | typeof maskHistory, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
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
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun(maskEdit, "anErasedSelectionLeavesTheCaretAtItsStart")],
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
      steps: [modelRun(maskHistory, "aNewEditForgetsWhatWasUndone")],
    },
    {
      name: "a redo key undoes",
      why: "Ctrl or Cmd with Y brings back what was undone.",
      edits: [
        {
          file: primitive,
          replace: "!event.shiftKey ? redoneField : undefined;",
          with: "!event.shiftKey ? undoneField : undefined;",
        },
      ],
      steps: [pageRun(historyPage)],
    },
    {
      name: "the model's edit leaves the end of the selection where it was",
      why: "The model's rule that the caret's start is never past its end must fail when the end stays.",
      edits: [
        {
          file: maskEdit,
          replace: "  end = step === undefined ? end : start;\n",
          with: "",
        },
      ],
      steps: [modelRun(maskEdit, "theCaretIsInOrder")],
    },
  ],
});
