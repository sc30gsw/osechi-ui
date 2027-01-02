import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/drawer/DrawerSwipe.tla.ts";
const kernel = "packages/core/src/drawer-states.ts";
const component = "packages/core/src/create-drawer-swipe.ts";
const page = "packages/core/tests/drawer-model.browser.test.tsx";
const pageReplay = (settings: string) =>
  `every step the Drawer model takes with ${settings} moves, asks, closes and rests as the model says`;

const modelRun = (rule: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying: rule }] },
  }) as const;
const pageRun = (...settings: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: settings.map((each) => ({ file: page, test: pageReplay(each) })) },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a flick closes nothing",
      why: "A quick flick to the Drawer's side closes it however short it is.",
      edits: [
        {
          file: kernel,
          replace: "  const flicked = speed >= flickSpeed;",
          with: "  const flicked = false;",
        },
      ],
      steps: [modelRun("aFlickTowardClosingCloses")],
    },
    {
      name: "a Drawer that the app keeps open stays where the finger left it",
      why: "An app that does not close the Drawer still has it open, so it goes back to where it rests.",
      edits: [
        {
          file: component,
          replace: `          flush();
          if (untrack(opened)) setPulled(undefined);`,
          with: "          flush();",
        },
      ],
      steps: [pageRun("refuses")],
    },
    {
      name: "a prop that the app gives again ends the pull",
      why: "An app that renders while a finger pulls the Drawer must not take it from under the finger.",
      edits: [
        {
          file: component,
          replace: "  const pulls = createMemo(() => (enabled() ? content() : undefined));",
          with: "  const pulls = () => (props.snapPoints && enabled() ? content() : undefined);",
        },
      ],
      steps: [pageRun("none of its settings", "snaps")],
    },
    {
      name: "the model has a press given up leave the Drawer moved",
      why: "The model's rule that a gesture given up puts the Drawer back must fail when it stays moved.",
      edits: [
        {
          file: model,
          replace: "const giveUp = () => {\n  letGo();\n  moveTo(rest());",
          with: "const giveUp = () => {\n  letGo();",
        },
      ],
      steps: [modelRun("aGestureGivenUpAsksForNothing")],
    },
  ],
});
