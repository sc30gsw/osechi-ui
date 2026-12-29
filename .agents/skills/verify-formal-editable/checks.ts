import { skillChecks } from "#/scripts/skill-checks.ts";

const editableValue = "formal/editable/EditableValue.tla.ts";
const editableFocus = "formal/editable/EditableFocus.tla.ts";
const kernel = "packages/core/src/editable-states.ts";
const focusKernel = "packages/core/src/editable-focus-states.ts";
const focus = "packages/core/src/create-editable-focus.ts";
const hook = "packages/core/src/create-editable.ts";
const page = "packages/core/tests/editable-model.browser.test.tsx";
const valuePageReplay =
  "every step the editable value model takes gives the value, the editing state and the callbacks it says";
const focusPageReplay =
  "every step the editable focus model takes leaves the focus where it says, in the edit it says";

const failing = (file: string, test: string) =>
  ({
    run: { tool: "vitest", files: [file] },
    expect: { fail: [{ file, test }] },
  }) as const;

const modelRun = (model: typeof editableValue | typeof editableFocus, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: editableValue },
    { tool: "tlc", model: editableFocus },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a cancel keeps what was typed",
      why: "A cancel gives back the text the edit started with.",
      edits: [
        {
          file: kernel,
          replace: "  const reverts = startOf(now);",
          with: "  const reverts = now.editing ? now.value : undefined;",
        },
      ],
      steps: [modelRun(editableValue, "aCancelAsksForTheValueAtTheStart")],
    },
    {
      name: "leaving submits in every mode",
      why: "Leaving the component submits only when submitMode is both or blur.",
      edits: [
        {
          file: focusKernel,
          replace: "  mode === \"both\" || mode === how;",
          with: "  how === \"blur\" || mode === \"both\" || mode === how;",
        },
      ],
      steps: [modelRun(editableFocus, "itSubmitsOnlyInItsModes")],
    },
    {
      name: "a cancel leaves the text as it is",
      why: "The hook must ask for the text that the kernel says a cancel gives back.",
      edits: [{ file: hook, replace: "        heldValue.ask(ask.reverts);\n", with: "" }],
      steps: [failing(page, valuePageReplay)],
    },
    {
      name: "the field that goes away after Escape counts as left",
      why: "An edit that ended by a key gives the focus back, and the field that then leaves the page is not the user leaving it.",
      edits: [
        {
          file: focus,
          replace: 'if (!untrack(() => editing() && submitsOn("blur", submitMode()))) return;',
          with: 'if (editing === undefined || !untrack(() => submitsOn("blur", submitMode()))) return;',
        },
      ],
      steps: [failing(page, focusPageReplay)],
    },
    {
      name: "the model's cancel keeps what was typed",
      why: "The model's rule that a cancel gives the start back must fail when it does not.",
      edits: [
        {
          file: editableValue,
          replace: "    ask(numberOf(asked.reverts) as Value);\n",
          with: "",
        },
      ],
      steps: [modelRun(editableValue, "aCancelGivesTheStartBackUnlessTheAppRefuses")],
    },
    {
      name: "the model starts an edit and leaves the focus on the preview",
      why: "The model's rule that an edit starts in the field must fail when the focus stays.",
      edits: [{ file: editableFocus, replace: '  focus = "field";\n', with: "" }],
      steps: [modelRun(editableFocus, "anEditStartsInTheField")],
    },
  ],
});
