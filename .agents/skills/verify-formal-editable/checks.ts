import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { editableValue, editableFocus } = formalModels;
const kernel = "packages/core/src/editable-states.ts";
const focusKernel = "packages/core/src/editable-focus-states.ts";
const focus = "packages/core/src/create-editable-focus.ts";
const differential = "tests/formal-editable-differential.test.ts";
const page = "packages/core/tests/editable-model.browser.test.tsx";
const valueReplay =
  "the editable value model takes, from each state it reaches, the steps that the kernel in packages/core/src/editable-states.ts gives for an edit, a submit, a cancel, a write, a write submitted at once, a lock and each change by the app";
const focusReplay =
  "the editable focus model takes, from each state it reaches, the steps that the kernel in packages/core/src/editable-focus-states.ts gives for a tab, a click, a double click and a key on the preview, a press of each button, a key in the field and leaving it";
const valuePageReplay =
  "every step the editable value model takes gives the value, the editing state and the callbacks it says";
const focusPageReplay =
  "every step the editable focus model takes leaves the focus where it says, in the edit it says";

const failing = (file: string, test: string) =>
  ({
    run: { tool: "vitest", files: [file] },
    expect: { fail: [{ file, test }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: editableValue },
    { tool: "tlc", model: editableFocus },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [failing(differential, valueReplay), failing(page, valuePageReplay)],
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
      steps: [failing(differential, focusReplay), failing(page, focusPageReplay)],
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
          replace: "Kept(shown, start) ELSE shown",
          with: "shown ELSE shown",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: editableValue },
          expect: {
            fail: [{ file: editableValue, saying: "aCancelGivesTheStartBackUnlessTheAppRefuses" }],
          },
        },
        failing(differential, valueReplay),
      ],
    },
  ],
});
