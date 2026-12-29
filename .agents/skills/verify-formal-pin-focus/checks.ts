import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/pin-focus/PinFocus.tla.ts";
const kernel = "packages/core/src/pin-focus-states.ts";
const board = "packages/core/src/create-pin-board.ts";
const page = "packages/core/tests/pin-focus-model.browser.test.tsx";
const pageReplay =
  "every step the pin focus model takes focuses the cell it says, and focusedIndex tells it";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "leaving the cells forgets the last one",
      why: "A button that takes the focus must still move from the cell the user left.",
      edits: [
        {
          file: kernel,
          replace: "last: to === nowhere ? focus.last : to",
          with: "last: to",
        },
      ],
      steps: [modelRun("theLastCellIsNeverForgotten")],
    },
    {
      name: "the way back starts at a cell that is gone",
      why: "After the code gets shorter, the previous cell is the last one that is left.",
      edits: [{ file: kernel, replace: "Math.min(last, length)", with: "last" }],
      steps: [modelRun("previousIsTheNearestCellBefore")],
    },
    {
      name: "a controller given to a focused PinInput does not see the focus",
      why: "focusedIndex must tell the cell that has the focus on the page.",
      edits: [
        {
          file: board,
          replace: "shown.findIndex((input) => input === document.activeElement)",
          with: "-1",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [page] },
          expect: { fail: [{ file: page, test: pageReplay }] },
        },
      ],
    },
  ],
});
