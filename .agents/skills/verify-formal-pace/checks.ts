import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.pace;
const kernel = "packages/primitives/src/internal-pace-decisions.ts";
const pace = "packages/primitives/src/internal-pace.ts";
const page = "packages/primitives/tests/internal-pace.browser.test.ts";
const pageReplay = (pacing: string) =>
  `every step the pace model takes for ${pacing}: the hook runs the last call when the model runs one, and holds the timers the model holds`;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (pacing: string) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern: "model takes" },
    expect: { fail: [{ file: page, test: pageReplay(pacing) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("quietEnds throws: onlyAQueuedCallRunsWhenItIsQuiet")],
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
      steps: [modelRun("Invariant theWaitIsCountedFromItsStart is violated")],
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
  ],
});
