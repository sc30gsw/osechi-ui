import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.popover;
const kernel = "packages/core/src/popover-states.ts";
const component = "packages/core/src/popover-base.ts";
const differential = "tests/formal-popover-differential.test.ts";
const page = "packages/core/tests/popover-model.browser.test.tsx";
const replay =
  "the Popover model takes, from each state it reaches, the steps that the kernel in packages/core/src/popover-states.ts gives for a press, an Escape, a back gesture, an agent and the app";
const pageReplay = (settings: string) =>
  `every step the Popover model takes with ${settings} shows, asks, dismisses and gives focus back as the model says`;

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (settings: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: pageReplay(settings) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a press on the target moves a controlled Popover",
      why: "A controlled Popover opens and closes only when its app says so, and its target asks nothing.",
      edits: [
        {
          file: kernel,
          replace: "      return controlled ? ignored : changed(!opened);",
          with: "      return changed(!opened);",
        },
      ],
      steps: [kernelRun, pageRun("controlled")],
    },
    {
      name: "a press outside dismisses with closeOnClickOutside off",
      why: "closeOnClickOutside false leaves the Popover open under a press outside.",
      edits: [
        {
          file: kernel,
          replace: "      return opened && closeOnClickOutside ? dismissed(false) : ignored;",
          with: "      return opened ? dismissed(false) : ignored;",
        },
      ],
      steps: [kernelRun, pageRun("none of its settings")],
    },
    {
      name: "Escape gives no focus back",
      why: "Escape closes the dropdown that held focus, so focus goes back to where it was.",
      edits: [
        {
          file: component,
          replace: "      returnsFocus ? giveFocusBack : undefined,",
          with: "      undefined,",
        },
      ],
      steps: [pageRun("escapeCloses")],
    },
    {
      name: "a disabled Popover shows its dropdown",
      why: "A disabled Popover shows nothing, also while it is held open.",
      edits: [
        {
          file: component,
          replace: "  const shown = closesAtOnce(() => isShown(openedOnceLoaded(), props.disabled));",
          with: "  const shown = closesAtOnce(() => isShown(openedOnceLoaded(), false));",
        },
        {
          file: component,
          replace:
            '    mountsDropdown: createMemo(() => !props.disabled && behaviour.present("content", contentProps)),',
          with: '    mountsDropdown: createMemo(() => behaviour.present("content", contentProps)),',
        },
      ],
      steps: [pageRun("none of its settings")],
    },
    {
      name: "the model has Escape close it from anywhere",
      why: "The model's rule that Escape elsewhere leaves it open must fail when it dismisses.",
      edits: [
        {
          file: model,
          replace: "escapeElsewhere == Shown /\\ Ignored",
          with: "escapeElsewhere == Shown /\\ EscapeWhereItCloses",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property escapeElsewhereLeavesItOpen is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model has a dismissal that keeps a controlled app unasked",
      why: "The model's rule that a dismissal asks to close must fail when nothing is asked.",
      edits: [
        {
          file: model,
          replace: '       THEN /\\ asked\' = IF value THEN "open" ELSE "close"',
          with: '       THEN /\\ asked\' = IF value THEN "open" ELSE "nothing"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property aDismissalAsksToClose is violated" }],
          },
        },
        kernelRun,
      ],
    },
  ],
});
