import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.dataGridRowSelection;
const selection = "packages/data-grid/src/internal-row-selection.ts";
const presses = "packages/data-grid/src/internal-selection-presses.ts";
const modelTest = "tests/formal-data-grid-row-selection-model.test.ts";
const page = "packages/data-grid/tests/row-selection-model.browser.test.tsx";
const boxes = "packages/data-grid/tests/row-selection.browser.test.tsx";
const pageReplay =
  "a grid takes every step of the row selection model: its rows, the ones selected, their boxes and the start of a range are the model's";

const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [modelTest] },
    { tool: "vitest", files: [page, boxes] },
  ],
  breaks: [
    {
      name: "a range moves its start",
      why: "Shift presses in a row all start at the row pressed before them.",
      edits: [
        {
          file: selection,
          replace: "shiftKey: takesRange });\n  table._lastSelectedRowId = start;",
          with: "shiftKey: takesRange });",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a range starts at a selected row only when one was pressed",
      why: "After the box of the header, a range starts at the last selected row.",
      edits: [
        {
          file: selection,
          replace: "(last ?? table.getSelectedRowModel().rows.findLast(isShown))",
          with: "last",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a click adds its row",
      why: "A click on a row lets the ones before it go.",
      edits: [
        {
          file: presses,
          replace: "else selectOnlyRow(row());",
          with: "else toggleRow(row(), event);",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model lets a range take a row that may not be selected",
      why: "The model's rule for such a row must fail when a range takes it.",
      edits: [
        {
          file: model,
          replace: "With(Between(start, row) \\cap selectable, row \\notin selected)",
          with: "With(Between(start, row), row \\notin selected)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant aRowThatCannotBeSelectedNeverIs is violated" },
            ],
          },
        },
      ],
    },
  ],
});
