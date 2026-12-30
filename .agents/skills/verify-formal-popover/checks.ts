import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/popover/Popover.tla.ts";
const groupModel = "formal/popover-group/PopoverGroup.tla.ts";
const kernel = "packages/core/src/popover-states.ts";
const groupKernel = "packages/core/src/popover-group-states.ts";
const component = "packages/core/src/popover-base.ts";
const page = "packages/core/tests/popover-model.browser.test.tsx";
const pageReplay = (settings: string) =>
  `every step the Popover model takes with ${settings} shows, asks, dismisses and gives focus back as the model says`;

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
      name: "a press on the target moves a controlled Popover",
      why: "A controlled Popover opens and closes only when its app says so, and its target asks nothing.",
      edits: [
        {
          file: kernel,
          replace: "      return controlled ? ignored : changed(!opened);",
          with: "      return changed(!opened);",
        },
      ],
      steps: [modelRun(model, "aPressOnTheTargetTogglesOrDoesNothing")],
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
      steps: [modelRun(model, "aPressOutsideDismissesExactlyWhileOn")],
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
      steps: [pageRun(pageReplay("escapeCloses"))],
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
      steps: [pageRun(pageReplay("none of its settings"))],
    },
    {
      name: "the Popover that was open stays beside the next one of its group",
      why: "At most one Popover of a group that keeps its own state is shown.",
      edits: [
        {
          file: groupKernel,
          replace: "closes: current === opened ? undefined : current }",
          with: "closes: undefined }",
        },
      ],
      steps: [modelRun(groupModel, "theMemberThatWasOpenCloses")],
    },
    {
      name: "a Popover tells its group nothing as it opens",
      why: "The group closes the open Popover only when it hears that another one opened.",
      edits: [{ file: component, replace: "    group?.opened(member);", with: "" }],
      steps: [
        pageRun(
          "every step the Popover group model takes with two members kept by itself shows the Popovers the model says",
        ),
      ],
    },
  ],
});
