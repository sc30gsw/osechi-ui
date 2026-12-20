import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.transitionStop;
const kernel = "packages/core/src/transition-stop.ts";
const differential = "tests/formal-differential.test.ts";
const page = "apps/playground/tests/transition-stop.model.e2e.ts";
const stopper = "packages/core/src/transition-stopper.ts";
const replay =
  "the transition stop model takes, from each state it reaches, the state that the kernel in packages/core/src/transition-stop.ts gives for a mount, a change, a change on the server, a settle and an unmount";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model turns the transitions off for a component that keeps them",
      why: "The model's rule that a change turns nothing off while keepTransitions is on must fail when a change does.",
      edits: [
        {
          file: model,
          replace: "  /\\ stopped' = IF alive /\\ ~keeps THEN TRUE ELSE stopped",
          with: "  /\\ stopped' = IF alive THEN TRUE ELSE stopped",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property aStopNeverStartsWhileKept is violated" }],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model has a component that left keep a stop",
      why: "The model's rule that a component that is gone holds no stop must fail when an unmount leaves one.",
      edits: [
        {
          file: model,
          replace: "  /\\ alive' = FALSE\n  /\\ stopped' = FALSE\n  /\\ UNCHANGED keeps",
          with: "  /\\ alive' = FALSE\n  /\\ UNCHANGED <<keeps, stopped>>",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant aGoneSchemeHoldsNoStop is violated" }],
          },
        },
      ],
    },
    {
      name: "the model's browser never applies a change",
      why: "The model's rule that every stop ends must fail when nothing is owed the settle.",
      edits: [
        {
          file: model,
          replace: "Spec == Init /\\ [][Next]_vars /\\ WF_vars(settle)",
          with: "Spec == Init /\\ [][Next]_vars",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Temporal property aStopAlwaysEnds was violated" }],
          },
        },
      ],
    },
  ],
});
