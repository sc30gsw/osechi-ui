import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/toolbar/Toolbar.tla.ts";
const root = "packages/core/src/Toolbar.tsx";
const toggle = "packages/core/src/toolbar-toggle.ts";
const page = "packages/core/tests/toolbar-model.browser.test.tsx";
const keys = "packages/core/tests/toolbar.browser.test.tsx";
const pageReplay =
  "a toolbar takes every step of its model: its toggles, the one with focus and its one tab stop are the model's";

const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page, keys] },
  ],
  breaks: [
    {
      name: "the toolbar always goes round",
      why: "Without loop an arrow key stops at the ends.",
      edits: [{ file: root, replace: "loop: props.loop,", with: "loop: true," }],
      steps: [pageRun],
    },
    {
      name: "UI SDK is not told that a toggle is disabled",
      why: "No key reaches a disabled toggle.",
      edits: [
        {
          file: toggle,
          replace: "disabled: disabled(), focusableWhenDisabled",
          with: "disabled: false, focusableWhenDisabled",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a disabled link that is given focus takes the tab stop",
      why: "The toolbar keeps a tab stop when focus lands on a disabled link.",
      edits: [
        {
          file: toggle,
          replace: "if (refuses()) event.stopImmediatePropagation();",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [keys] },
          expect: {
            fail: [
              {
                file: keys,
                test: "a focus that lands on a disabled link leaves the tab stop where it was",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model keeps the tab stop on a toggle that is disabled",
      why: "The model's rule that a toolbar has a tab stop must fail when the stop stays on a disabled toggle.",
      edits: [{ file: model, replace: "takesFocus(last) ? last", with: "last !== none ? last" }],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Invariant aToolbarHasATabStopWhileAToggleTakesAPress is violated",
              },
            ],
          },
        },
      ],
    },
  ],
});
