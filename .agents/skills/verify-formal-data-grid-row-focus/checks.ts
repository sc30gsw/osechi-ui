import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.dataGridRowFocus;
const kernel = "packages/data-grid/src/internal-row-focus-states.ts";
const feature = "packages/data-grid/src/internal-row-focus.ts";
const attributes = "packages/data-grid/src/internal-attributes.ts";
const differential = "tests/formal-data-grid-row-focus-differential.test.ts";
const page = "packages/data-grid/tests/row-focus-model.browser.test.tsx";
const keys = "packages/data-grid/tests/row-focus.browser.test.tsx";
const replay =
  "the row focus model starts at the tab stop, and takes from each state it reaches the steps, that the kernel in packages/data-grid/src/internal-row-focus-states.ts gives for a key, a click, a row that comes or goes and another page";
const pageReplay =
  "a grid takes every step of the row focus model once a row has had focus: its rows, the one with focus and its one tab stop are the model's";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page, keys] },
  ],
  breaks: [
    {
      name: "a row that has gone keeps the tab stop",
      why: "Tab must reach a row while the grid has one.",
      edits: [
        {
          file: kernel,
          replace: "held !== undefined && rows.includes(held) ? held : rows[0]",
          with: "held ?? rows[0]",
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "a key at an end goes nowhere",
      why: "At an end the key keeps focus on its row and the page does not scroll.",
      edits: [
        {
          file: kernel,
          replace: "rows[index + 1] ?? from",
          with: "rows[index + 1]",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the tab stop does not follow focus",
      why: "Tab goes back to the row that had focus last.",
      edits: [{ file: feature, replace: "setHeld(row().id)", with: "setHeld(undefined)" }],
      steps: [pageRun],
    },
    {
      name: "a row takes the keys of a control inside it",
      why: "The arrow keys of an input in a cell are the input's own.",
      edits: [
        {
          file: attributes,
          replace: 'event.type !== "keydown" || event.target === event.currentTarget',
          with: "event.isTrusted || !event.isTrusted",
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
        kernelRun,
      ],
    },
  ],
});
