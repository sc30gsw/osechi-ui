import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/combobox/Combobox.tla.ts";
const kernel = "packages/core/src/combobox-states.ts";
const hook = "packages/core/src/create-combobox.ts";
const page = "packages/core/tests/combobox-model.browser.test.tsx";
const pageReplay = (target: string, loop: string) =>
  `a Combobox on a target of type ${target}, ${loop} a loop, takes every step of its model from every state: whether it is open, the option its store counts from, the one with the mark, the one the target names and the one Enter clicks`;

const field = pageReplay("input", "with");
const button = pageReplay("button", "without");
const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (...tests: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: tests.map((test) => ({ file: page, test })) },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "an arrow down stops at a disabled option",
      why: "An arrow down passes over an option that cannot be chosen.",
      edits: [
        {
          file: kernel,
          replace: "    if (!isDisabled(index)) return index;",
          with: "    if (!isDisabled(index) || by === 1) return index;",
        },
      ],
      steps: [modelRun("theFirstIsTheFirstEnabledOption")],
    },
    {
      name: "a list without a loop goes round",
      why: "Without a loop, an arrow down on the last option stays there.",
      edits: [
        {
          file: kernel,
          replace: "  const around = loop ? firstIndex(options) : noOption;",
          with: "  const around = firstIndex(options);",
        },
      ],
      steps: [modelRun("downGoesToTheNextOption")],
    },
    {
      name: "Enter opens the list of a field",
      why: "A closed field keeps its Enter, which sends its form.",
      edits: [
        {
          file: kernel,
          replace: '      return targetType === "button" ? "open" : undefined;',
          with: '      return "open";',
        },
      ],
      steps: [modelRun("enterClicksTheSelectedOptionOrOpensAButton")],
    },
    {
      name: "End goes to the first option",
      why: "End on an open button selects the last option that can be chosen.",
      edits: [
        {
          file: kernel,
          replace: '  if (key === "End") return "select-last";',
          with: '  if (key === "End") return "select-first";',
        },
      ],
      steps: [modelRun("homeAndEndSelectTheEndsOfAnOpenButton")],
    },
    {
      name: "a selected option gets no mark",
      why: "The option that the keys reach is the one with the mark, which the target names.",
      edits: [{ file: hook, replace: "    moveMark(listed, option);\n", with: "" }],
      steps: [pageRun(field, button)],
    },
    {
      name: "the hook ignores that its list has no loop",
      why: "The hook must hand the app's loop to the kernel.",
      edits: [
        {
          file: hook,
          replace: "untrack(() => access(options.loop)) ?? true;",
          with: "options.loop !== undefined || true;",
        },
      ],
      steps: [pageRun(button)],
    },
    {
      name: "the model selects a disabled option",
      why: "The model's rule that the selected option is enabled must fail when a disabled one gets the mark.",
      edits: [{ file: model, replace: "  if (!isOn(place)) return;\n", with: "" }],
      steps: [modelRun("theSelectedOptionIsEnabled")],
    },
    {
      name: "the model has Enter click a disabled option",
      why: "The model's rule on Enter must fail when it clicks an option that cannot be chosen.",
      edits: [
        {
          file: model,
          replace: 'action === "click-selected" && isOn(index)',
          with: 'action === "click-selected"',
        },
      ],
      steps: [modelRun("enterClicksTheSelectedOptionOrOpensAButton")],
    },
    {
      name: "the model keeps the first option selected",
      why: "The model's rule on the option an arrow, Home or End reaches must fail when the mark stays behind.",
      edits: [
        {
          file: model,
          replace: "  mark = place as Place;\n",
          with: "  if (mark === noOption) mark = place as Place;\n",
        },
      ],
      steps: [modelRun("anEnabledOptionReachedIsSelected")],
    },
  ],
});
