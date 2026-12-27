import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.drawerSwipe;
const kernel = "packages/core/src/drawer-states.ts";
const component = "packages/core/src/create-drawer-swipe.ts";
const differential = "tests/formal-drawer-swipe-differential.test.ts";
const page = "packages/core/tests/drawer-model.browser.test.tsx";
const replay =
  "the drawer swipe model takes, from each state it reaches, the steps that the kernel in packages/core/src/drawer-states.ts gives for a press, a move, a release, a pointer the browser takes and a snap point the app asks for";
const pageReplay = (settings: string) =>
  `every step the Drawer model takes with ${settings} moves, asks, closes and rests as the model says`;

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
      name: "a flick closes nothing",
      why: "A quick flick to the Drawer's side closes it however short it is.",
      edits: [
        {
          file: kernel,
          replace: "  const flicked = speed >= flickSpeed;",
          with: "  const flicked = false;",
        },
      ],
      steps: [kernelRun, pageRun("none of its settings")],
    },
    {
      name: "a Drawer that the app keeps open stays where the finger left it",
      why: "An app that does not close the Drawer still has it open, so it goes back to where it rests.",
      edits: [
        {
          file: component,
          replace: `        flush();
        if (untrack(opened)) setPulled(undefined);`,
          with: "        flush();",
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
      steps: [pageRun("snaps")],
    },
    {
      name: "the model has a press given up leave the Drawer moved",
      why: "The model's rule that a Drawer at rest is at its snap point must fail when it stays moved.",
      edits: [
        {
          file: model,
          replace: `  /\\ offset' = Rest
  /\\ said' = "nothing"
  /\\ UNCHANGED <<setup, opened, snap>>

browserTakesThePointer`,
          with: `  /\\ UNCHANGED offset
  /\\ said' = "nothing"
  /\\ UNCHANGED <<setup, opened, snap>>

browserTakesThePointer`,
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              { file: model, saying: "Invariant aDrawerAtRestIsAtItsSnapPoint is violated" },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
