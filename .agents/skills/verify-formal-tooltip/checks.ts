import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.tooltip;
const groupModel = formalModels.tooltipGroup;
const kernel = "packages/core/src/tooltip-states.ts";
const groupKernel = "packages/core/src/tooltip-group-states.ts";
const component = "packages/core/src/tooltip-base.ts";
const differential = "tests/formal-tooltip-differential.test.ts";
const page = "packages/core/tests/tooltip-model.browser.test.tsx";
const replay =
  "the Tooltip model takes, from each state it reaches, the steps that the kernel in packages/core/src/tooltip-states.ts gives for the pointer, the focus, a press, an Escape, a delay, an agent and the app";
const groupReplay =
  "the TooltipGroup model takes, from each state it reaches, the steps that the kernels in packages/core/src/tooltip-group-states.ts and packages/core/src/tooltip-states.ts give together";
const groupPageReplay =
  "every step the Tooltip group model takes shows at most the one tooltip the model says";
const pageReplay = (settings: string) =>
  `every step the Tooltip model takes with ${settings} shows and hides the tooltip as the model says`;

const kernelRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [differential] },
    expect: { fail: [{ file: differential, test }] },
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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [kernelRun(replay)],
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
      steps: [kernelRun(groupReplay), pageRun(groupPageReplay)],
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
      steps: [kernelRun(groupReplay), pageRun(groupPageReplay)],
    },
    {
      name: "the model has Escape leave the tooltip shown",
      why: "The model's rule that Escape hides the tooltip without a move must fail when it does not.",
      edits: [
        {
          file: model,
          replace: "       THEN Becomes(FALSE) /\\ dismissed' = TRUE",
          with: "       THEN Ignored /\\ dismissed' = TRUE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Action property escapeHidesItWithoutAMove is violated" },
            ],
          },
        },
        kernelRun(replay),
      ],
    },
    {
      name: "the group model waits though the group is warm",
      why: "The group model's rule that a warm group opens at once must fail when it waits.",
      edits: [
        {
          file: groupModel,
          replace:
            '  /\\ IF ~opened[m] /\\ openDelays /\\ ~warm THEN WaitsFor(m, "open") ELSE Shows(m)',
          with: '  /\\ IF ~opened[m] /\\ openDelays /\\ (~warm \\/ current = None) THEN WaitsFor(m, "open") ELSE Shows(m)',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: groupModel },
          expect: {
            fail: [
              { file: groupModel, saying: "Action property aWarmGroupOpensAtOnce is violated" },
            ],
          },
        },
        kernelRun(groupReplay),
      ],
    },
  ],
});
