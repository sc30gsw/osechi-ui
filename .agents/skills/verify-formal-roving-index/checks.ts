import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.rovingIndex;
const kernel = "packages/primitives/src/internal-roving-decisions.ts";
const primitive = "packages/primitives/src/create-roving-index.ts";
const differential = "tests/formal-roving-index-differential.test.ts";
const page = "packages/primitives/tests/create-roving-index-model.browser.test.tsx";
const replay =
  "the roving index model starts at the item, and takes from each state it reaches the steps, that the kernel in packages/primitives/src/internal-roving-decisions.ts gives for a key, a click, a script that moves focus, a new total and an item disabled or enabled";
const pageReplay = (group: string) =>
  `every step the roving index model takes in the group that ${group} moves the tab stop and the focus, and calls onFocusChange, as the model says`;

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (group: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: pageReplay(group) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a step forward does not go round",
      why: "The arrow key past the last item of a list that loops goes to the first enabled one.",
      edits: [
        {
          file: kernel,
          replace: "    next: () => walk(from + 1, 1, after) ?? wrapped(0, 1, from),",
          with: "    next: () => walk(from + 1, 1, after),",
        },
      ],
      steps: [kernelRun, pageRun("loops")],
    },
    {
      name: "a grid's row runs on into the next row",
      why: "The arrow keys of a grid keep the row, so the last item of a row has no next one.",
      edits: [
        {
          file: kernel,
          replace: "    nextInRow: () => walk(from + 1, 1, row.length - 1 - row.column),",
          with: "    nextInRow: () => walk(from + 1, 1, after),",
        },
      ],
      steps: [kernelRun, pageRun("grid")],
    },
    {
      name: "a disabled item keeps the tab stop",
      why: "Tab must reach an enabled item while the group has one.",
      edits: [
        {
          file: kernel,
          replace: "  return items.isDisabled(index) ? firstEnabled(items) : index;",
          with: "  return index;",
        },
      ],
      steps: [kernelRun, pageRun("ends")],
    },
    {
      name: "a correction is not told",
      why: "A consumer that holds the index hears of the tab stop's move when its item goes.",
      edits: [
        {
          file: primitive,
          replace: "    if (!Object.is(given, shown)) untrack(() => options.onFocusChange?.(shown));",
          with: "    void [given, shown, untrack];",
        },
      ],
      steps: [pageRun("loops")],
    },
    {
      name: "a key moves the tab stop and leaves focus",
      why: "The key that moves the tab stop moves focus to the same item.",
      edits: [
        {
          file: primitive,
          replace: "    moveFocus(element);\n",
          with: "    void moveFocus;\n",
        },
      ],
      steps: [pageRun("loops")],
    },
    {
      name: "the model leaves the tab stop on a disabled item",
      why: "The model's rule that Tab reaches an enabled item must fail when a disabled item keeps the tab stop.",
      edits: [
        {
          file: model,
          replace: "  ELSE IF index \\in off THEN SmallestOr(EnabledOf(count, off), 0)\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant tabReachesAnEnabledItem is violated" }],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model's grid key leaves the row",
      why: "The model's rule that a grid key keeps its row or its column must fail when the next item is any later one.",
      edits: [
        {
          file: model,
          replace: "NextInRow(from) == SmallestOr(After(from) \\cap Row(from), from)",
          with: "NextInRow(from) == SmallestOr(After(from), from)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant aGridKeyKeepsItsRowOrItsColumn is violated" },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
