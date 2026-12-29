import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/transition-stop/TransitionStop.tla.ts";
const kernel = "packages/core/src/transition-stop.ts";
const page = "apps/playground/tests/transition-stop.model.e2e.ts";
const stopper = "packages/core/src/transition-stopper.ts";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "e2e", files: [page], timeoutMs: 600_000 },
  ],
  breaks: [
    {
      name: "the stopper ignores a change",
      why: "A change through createColorScheme turns the page's transitions off for a component on the page with keepTransitions off, which the stopper does by stepping the kernel.",
      edits: [
        {
          file: stopper,
          replace: '      apply(isServer ? "serverChange" : "change");',
          with: "      return;",
        },
      ],
      steps: [
        {
          run: { tool: "e2e", files: [page], timeoutMs: 600_000 },
          expect: {
            fail: [
              {
                file: page,
                test: "in the playground's scheme change fade, with the probe on the page and keepTransitions off, change the scheme: with the probe on the page and keepTransitions off",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a change turns the transitions off for a component that keeps them",
      why: "keepTransitions keeps the page's transitions on, so a change through a component that keeps them turns nothing off.",
      edits: [
        {
          file: kernel,
          replace:
            '    case "change":\n      return stop.alive && !stop.keeps ? { ...stop, stopped: true } : stop;',
          with: '    case "change":\n      return stop.alive ? { ...stop, stopped: true } : stop;',
        },
      ],
      steps: [modelRun("aChangeStopsNothingWhenKeptOrGone")],
    },
    {
      name: "a change after the component left turns the transitions off",
      why: "A component that left the page holds nothing, so a change through its controls turns nothing off.",
      edits: [
        {
          file: kernel,
          replace:
            '    case "change":\n      return stop.alive && !stop.keeps ? { ...stop, stopped: true } : stop;',
          with: '    case "change":\n      return !stop.keeps ? { ...stop, stopped: true } : stop;',
        },
      ],
      steps: [modelRun("aChangeStopsNothingWhenKeptOrGone")],
    },
    {
      name: "a change on the server turns the transitions off",
      why: "A change on the server turns nothing off, so the kernel leaves the stop as it was.",
      edits: [
        {
          file: kernel,
          replace: '    case "serverChange":\n      return stop;',
          with: '    case "serverChange":\n      return stop.alive && !stop.keeps ? { ...stop, stopped: true } : stop;',
        },
      ],
      steps: [modelRun("aChangeOnTheServerLeavesTheStop")],
    },
    {
      name: "a settle leaves the transitions off",
      why: "The browser applying the change turns the page's transitions on again.",
      edits: [
        {
          file: kernel,
          replace: '    case "settle":\n      return stop.stopped ? { ...stop, stopped: false } : stop;',
          with: '    case "settle":\n      return stop;',
        },
      ],
      steps: [modelRun("aSettledStopIsOver")],
    },
    {
      name: "a component that leaves keeps the transitions off",
      why: "A component that leaves the page lets go of what it holds, so the page's transitions run again.",
      edits: [
        {
          file: kernel,
          replace: '    case "unmount":\n      return { ...stop, alive: false, stopped: false };',
          with: '    case "unmount":\n      return { ...stop, alive: false };',
        },
      ],
      steps: [modelRun("aGoneSchemeHoldsNoStop")],
    },
    {
      name: "the browser never applies a change",
      why: "The rule that every stop ends must fail when nothing is owed the settle.",
      edits: [{ file: model, replace: "/** @fair */\nexport const settle", with: "export const settle" }],
      steps: [modelRun("aStopAlwaysEnds")],
    },
  ],
});
