import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/roving-index/RovingIndex.tla.ts";
const kernel = "packages/primitives/src/internal-roving-decisions.ts";
const primitive = "packages/primitives/src/create-roving-index.ts";
const controllable = "packages/primitives/src/internal-controllable.ts";
const page = "packages/primitives/tests/create-roving-index-model.browser.test.tsx";
const pageReplay = (group: string) =>
  `every step the roving index model takes in the group that ${group} moves the tab stop and the focus, and calls onFocusChange, as the model says`;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (group: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: pageReplay(group) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a step forward does not go round",
      why: "The arrow key past the last item of a list that loops goes to the first enabled one.",
      edits: [
        {
          file: kernel,
          replace: "walk(from + 1, 1, after) ?? (loop ? walk(0, 1, from) : undefined);",
          with: "walk(from + 1, 1, after);",
        },
      ],
      steps: [modelRun("nextAndPreviousUndoEachOtherInALoop")],
    },
    {
      name: "a grid's row runs on into the next row",
      why: "The arrow keys of a grid keep the row, so the last item of a row has no next one.",
      edits: [
        {
          file: kernel,
          replace: "    nextInRow: [from + 1, 1, length - 1 - column],",
          with: "    nextInRow: [from + 1, 1, items.total - 1 - from],",
        },
      ],
      steps: [modelRun("aKeyGoesToTheNearestItemOfItsMove")],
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
      steps: [modelRun("theTabStopSettlesOnAnItemThatServes")],
    },
    {
      name: "a correction is not told",
      why: "A consumer that holds the index hears of the tab stop's move when its item goes.",
      edits: [
        {
          file: controllable,
          replace: "      untrack(() => options.onChange(shown));\n",
          with: "",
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
      name: "Home with Ctrl stays in the row",
      why: "In a grid, Home alone goes to the start of the row and Ctrl+Home to the start of the group.",
      edits: [
        {
          file: kernel,
          replace: "  return isGrid(columns) && !press.ctrlKey;",
          with: "  return isGrid(columns);",
        },
      ],
      steps: [modelRun("eachKeyAsksForItsMove")],
    },
  ],
});
