import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.combobox;
const kernel = "packages/core/src/combobox-states.ts";
const differential = "tests/formal-combobox-differential.test.ts";
const page = "packages/core/tests/combobox-model.browser.test.tsx";
const replay =
  "the Combobox model takes, from each state it reaches, the steps that the kernel in packages/core/src/combobox-states.ts gives for a key, the app and an update of the index";
const pageReplay = (target: string, loop: string) =>
  `a Combobox on a target of type ${target}, ${loop} a loop, takes every step of its model from every state: whether it is open, the option its store counts from, the one with the mark, the one the target names and the one Enter clicks`;

const field = pageReplay("input", "with");
const button = pageReplay("button", "without");
const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (...tests: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: tests.map((test) => ({ file: page, test })) },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [kernelRun, pageRun(field, button)],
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
      steps: [kernelRun, pageRun(button)],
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
      steps: [kernelRun, pageRun(field)],
    },
    {
      name: "End goes to the first option",
      why: "End on an open button selects the last option that can be chosen.",
      edits: [
        {
          file: kernel,
          replace: '    if (key === "End") return "select-last";',
          with: '    if (key === "End") return "select-first";',
        },
      ],
      steps: [kernelRun, pageRun(button)],
    },
    {
      name: "the model selects a disabled option",
      why: "The model's rule that the selected option is enabled must fail when a disabled one gets the mark.",
      edits: [
        {
          file: model,
          replace: "Marks(place) == Wrapped(place) \\in On",
          with: "Marks(place) == Wrapped(place) \\in Listed",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant theSelectedOptionIsEnabled is violated" }],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model has Enter click a closed list",
      why: "The model's rule that only an open list is clicked must fail when a closed one is.",
      edits: [
        {
          file: model,
          replace: "  \\/ /\\ opened /\\ index # None",
          with: "  \\/ /\\ index # None",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Action property onlyEnterOnAnOpenListClicks is violated" },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
