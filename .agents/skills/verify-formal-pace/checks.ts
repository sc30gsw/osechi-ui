import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.pace;
const kernel = "packages/primitives/src/internal-pace-decisions.ts";
const pace = "packages/primitives/src/internal-pace.ts";
const differential = "tests/formal-pace-differential.test.ts";
const page = "packages/primitives/tests/internal-pace.browser.test.ts";
const replay =
  "the pace model takes, from each state it reaches, the steps that the kernel in packages/primitives/src/internal-pace-decisions.ts gives for a call, the end of each timer, a flush, a cancel and an owner that goes away";
const pageReplay = (pacing: string) =>
  `every step the pace model takes for ${pacing}: the hook runs the last call when the model runs one, and holds the timers the model holds`;

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (pacing: string) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern: "model takes" },
    expect: { fail: [{ file: page, test: pageReplay(pacing) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "model takes" },
  ],
  breaks: [
    {
      name: "a call that leading drops runs once it is quiet",
      why: "With leading, the calls that follow the first are dropped, not run late.",
      edits: [
        {
          file: kernel,
          replace: '      const runs = pace.phase === "queued";',
          with: "      const runs = waits(pace);",
        },
      ],
      steps: [kernelRun, pageRun("debouncedCall")],
    },
    {
      name: "each call starts a throttle's wait again",
      why: "A throttle whose wait starts again at each call never runs while calls keep coming.",
      edits: [
        {
          file: kernel,
          replace: '        startsQuiet: pace.phase === "idle" || pacing !== "throttle",',
          with: "        startsQuiet: true,",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the owner's end leaves the timers running",
      why: "A timer that outlives its owner runs the callback after the owner is gone.",
      edits: [
        {
          file: pace,
          replace: '    if (held.pace.phase !== "idle") leave();',
          with: '    if (held.pace.phase === "idle") leave();',
        },
      ],
      steps: [pageRun("throttle")],
    },
    {
      name: "a throw keeps the wait it opened",
      why: "The callback did not do its work, so the next call must run at once.",
      edits: [
        {
          file: pace,
          replace: "      if (pace.phase !== \"idle\" && !outcome.returned) take({ kind: \"cancelled\" });",
          with: "      if (pace.phase === \"idle\" && !outcome.returned) take({ kind: \"cancelled\" });",
        },
      ],
      steps: [pageRun("throttle")],
    },
    {
      name: "the model runs a call that leading drops once it is quiet",
      why: "The model's rule that a dropped call never runs because it is quiet must fail when it does.",
      edits: [
        {
          file: model,
          replace: "  /\\ ran' = (phase = \"queued\")",
          with: "  /\\ ran' = Waits",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property aSurplusCallNeverRunsWhenItIsQuiet is violated" }],
          },
        },
        kernelRun,
      ],
    },
  ],
});
