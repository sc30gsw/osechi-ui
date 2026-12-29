import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/tooltip/Tooltip.tla.ts";
const groupModel = "formal/tooltip-group/TooltipGroup.tla.ts";
const kernel = "packages/core/src/tooltip-states.ts";
const groupKernel = "packages/core/src/tooltip-group-states.ts";
const component = "packages/core/src/tooltip-base.ts";
const page = "packages/core/tests/tooltip-model.browser.test.tsx";
const pageReplay = (settings: string) =>
  `every step the Tooltip model takes with ${settings} shows and hides the tooltip as the model says`;

const modelRun = (refused: typeof model | typeof groupModel, saying: string) =>
  ({
    run: { tool: "tlc", model: refused },
    expect: { fail: [{ file: refused, saying }] },
  }) as const;
const pageRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "tlc", model: groupModel },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "the pointer moves a controlled Tooltip",
      why: "A controlled Tooltip is shown and hidden only when its app says so.",
      edits: [
        {
          file: kernel,
          replace: "  if (settings.controlled || settings.disabled) return state;",
          with: "  if (settings.disabled) return state;",
        },
      ],
      steps: [modelRun(model, "aControlledOrDisabledTooltipAnswersNothing")],
    },
    {
      name: "a tooltip that was shown when it was disabled shows again once it is enabled",
      why: "Enabling a Tooltip shows nothing that nobody asked for.",
      edits: [
        {
          file: component,
          replace: "      return !rests && before;",
          with: "      return before;",
        },
      ],
      steps: [pageRun(pageReplay("events none"))],
    },
    {
      name: "the tooltip that was shown stays beside the next one of its group",
      why: "At most one tooltip of a group is shown.",
      edits: [
        {
          file: groupKernel,
          replace: "    closes: afterItsDelay ? replaced : [...replaced, ...others],",
          with: "    closes: afterItsDelay ? [] : others,",
        },
      ],
      steps: [modelRun(groupModel, "theFocusShowsItsMemberAtOnce")],
    },
    {
      name: "a tooltip that waits goes on waiting as another of its group opens",
      why: "While one tooltip of a group is shown, no other waits to open.",
      edits: [
        {
          file: groupKernel,
          replace: "    closes: afterItsDelay ? replaced : [...replaced, ...others],",
          with: "    closes: replaced,",
        },
      ],
      steps: [modelRun(groupModel, "theFocusShowsItsMemberAtOnce")],
    },
    {
      name: "a delay never ends",
      why: "The rule that what waits ends must fail when nothing is owed the end of a delay.",
      edits: [{ file: model, replace: "/** @fair */\nexport const delayEnds", with: "export const delayEnds" }],
      steps: [modelRun(model, "whatWaitsEnds")],
    },
  ],
});
