import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.dataGridRowFocus;
const feature = "packages/data-grid/src/internal-row-focus.ts";
const roving = "packages/core/src/roving-items.ts";
const attributes = "packages/data-grid/src/internal-attributes.ts";
const modelTest = "tests/formal-data-grid-row-focus-model.test.ts";
const page = "packages/data-grid/tests/row-focus-model.browser.test.tsx";
const keys = "packages/data-grid/tests/row-focus.browser.test.tsx";
const pageReplay =
  "a grid takes every step of the row focus model once a row has had focus: its rows, the one with focus and its one tab stop are the model's";

const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [modelTest] },
    { tool: "vitest", files: [page, keys] },
  ],
  breaks: [
    {
      name: "the keys do not reach the list",
      why: "The arrow keys, Home and End move focus over the rows.",
      edits: [
        {
          file: feature,
          replace: "else callHandler(roving.onKeyDown, event)",
          with: "else if (event.shiftKey) callHandler(roving.onKeyDown, event)",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "Escape does nothing",
      why: "Escape takes focus away from the rows.",
      edits: [{ file: feature, replace: 'event.key === "Escape"', with: 'event.key === "Esc"' }],
      steps: [pageRun],
    },
    {
      name: "a row takes the keys of a control inside it",
      why: "The arrow keys of an input in a cell are the input's own.",
      edits: [
        {
          file: attributes,
          replace: "event.target !== event.currentTarget",
          with: "false",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [keys] },
          expect: {
            fail: [{ file: keys, test: "a key pressed in a control of a cell is the control's own" }],
          },
        },
      ],
    },
    {
      name: "the tab stop does not hear of a sort",
      why: "Tab goes to the first row, also after a sort, until a row had focus.",
      edits: [{ file: roving, replace: "list.api.roving.check();", with: "" }],
      steps: [
        {
          run: { tool: "vitest", files: [keys] },
          expect: {
            fail: [
              {
                file: keys,
                test: "the first row is the tab stop after a reorder, until a row had focus",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model keeps the tab stop on a row that has gone",
      why: "The model's rule that a grid with rows has a tab stop must fail when the stop goes with its row.",
      edits: [
        {
          file: model,
          replace: "IF last \\in rows THEN last",
          with: "IF last # None THEN last",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant aGridWithRowsHasATabStop is violated" }],
          },
        },
      ],
    },
  ],
});
