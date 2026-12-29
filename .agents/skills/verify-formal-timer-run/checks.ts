import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/timer-run/TimerRun.tla.ts";
const kernel = "packages/core/src/timer-states.ts";
const hook = "packages/core/src/create-timer.ts";
const page = "packages/core/tests/timer-run-model.browser.test.tsx";
const pageReplay =
  "every step the timer model takes gives the time, the callbacks and the next tick it says, on a clock moved by hand";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a late tick counts one interval",
      why: "A tick counts all the time since the last one, so a tab the browser slowed down is right again at the next tick.",
      edits: [
        {
          file: kernel,
          replace: "  const gone = Math.max(0, now - run.since);",
          with: "  const gone = Math.min(settings.interval, Math.max(0, now - run.since));",
        },
      ],
      steps: [modelRun("aTickLosesNoTime"), pageRun],
    },
    {
      name: "a start with nothing to count completes each time",
      why: "onComplete runs once until the timer has run or was put back.",
      edits: [
        {
          file: hook,
          replace: '    if (owner.live && after.phase === "completed" && before.phase !== "completed") {',
          with: '    if (owner.live && after.phase === "completed") {',
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a new target keeps the tick that was planned",
      why: "A running timer plans its next tick again when its target or interval changes, so it never runs past its end.",
      edits: [
        {
          file: kernel,
          replace: "    return { ...timer, at, since: now, due: dueAfter(at, now, settings) };",
          with: "    return { ...timer, at, since: now };",
        },
      ],
      steps: [modelRun("aNewTargetOrIntervalPlansTheTickAgain"), pageRun],
    },
    {
      name: "a pause drops the time since the last tick",
      why: "A pause keeps the exact time, so a start goes on from it.",
      edits: [
        {
          file: kernel,
          replace: '  return restedAt(leftAt(time, settings) <= 0 ? "completed" : "paused", time, settings);',
          with: '  return restedAt(leftAt(time, settings) <= 0 ? "completed" : "paused", timer.at, settings);',
        },
      ],
      steps: [modelRun("aPauseLosesNoTime")],
    },
    {
      name: "the model keeps the tick of a timer that stopped",
      why: "The model's rule that only a run has a tick to come must fail when a stopped timer keeps one.",
      edits: [
        {
          file: model,
          replace: '  due = timer.phase === "running" ? timer.due : 0;',
          with: '  if (timer.phase === "running") due = timer.due;',
        },
      ],
      steps: [modelRun("onlyARunHasATickToCome")],
    },
  ],
});
