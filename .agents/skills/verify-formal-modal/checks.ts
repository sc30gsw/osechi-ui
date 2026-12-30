import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/modal/Modal.tla.ts";
const kernel = "packages/core/src/modal-states.ts";
const base = "packages/core/src/modal-base.ts";
const replayFiles = ["apps/playground/tests/modal.model.e2e.ts"];
const pageReplay = { tool: "e2e", files: replayFiles, timeoutMs: 600_000 } as const;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    pageReplay,
  ],
  breaks: [
    {
      name: "Escape closes the Modal with closeOnEscape off",
      why: "With closeOnEscape false, Escape calls no onClose, so the Modal stays open and the app keeps it recorded as opened.",
      edits: [
        {
          file: kernel,
          replace: '  return reason !== "escape-key" || closeOnEscape;',
          with: "  return true;",
        },
      ],
      steps: [modelRun("escapeClosesExactlyWhileOn")],
    },
    {
      name: "a kept Modal unmounts its content when it closes",
      why: "keepMounted keeps the content of a closed Modal mounted, so what the user typed is still there when it opens again.",
      edits: [{ file: kernel, replace: "  return keepMounted || shown;", with: "  return shown;" }],
      steps: [modelRun("theTextGoesOnlyWithTheContent")],
    },
    {
      name: "a press outside closes the Modal with closeOnClickOutside off",
      why: "With closeOnClickOutside false, the dialog behaviour refuses a press outside, so the Modal stays open and calls no onClose.",
      edits: [
        {
          file: base,
          replace: "closeOnOutsidePress: props.closeOnClickOutside,",
          with: "closeOnOutsidePress: true,",
        },
      ],
      steps: [
        {
          run: pageReplay,
          expect: {
            fail: [
              {
                file: replayFiles[0],
                test: "in the playground's Modal, with the Modal open, the app recording it opened, Escape closes, Keep mounted on, and the Name field empty, press outside the dialog: with the Modal open, the app recording it opened, Escape closes, Keep mounted on, and the Name field empty",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the exit transition of a Modal never ends",
      why: "The rule that a closing dialog leaves must fail when nothing is owed the end of its transition.",
      edits: [{ file: model, replace: "/** @fair */\nexport const exitEnds", with: "export const exitEnds" }],
      steps: [modelRun("aClosingDialogLeaves")],
    },
  ],
});
