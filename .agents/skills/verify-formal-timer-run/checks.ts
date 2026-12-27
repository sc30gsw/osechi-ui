import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.timerRun;
const kernel = "packages/core/src/timer-states.ts";
const hook = "packages/core/src/create-timer.ts";
const differential = "tests/formal-timer-run-differential.test.ts";
const page = "packages/core/tests/timer-run-model.browser.test.tsx";
const replay =
  "the timer model takes, from each state it reaches, the steps that the kernel in packages/core/src/timer-states.ts gives for a mount, a tick on time or late, a start, a pause, a reset, a restart and a change of countdown, startMs, targetMs or interval";
const pageReplay =
  "every step the timer model takes gives the time, the callbacks and the next tick it says, on a clock moved by hand";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [kernelRun, pageRun],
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
      steps: [kernelRun, pageRun],
    },
    {
      name: "the model's pause drops the time since the last tick",
      why: "The model's rule that a pause loses no time must fail when a pause keeps the time of the last tick.",
      edits: [
        {
          file: model,
          replace: 'ELSE "paused", Now, Time(Now))',
          with: 'ELSE "paused", Now, at)',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "aPauseLosesNoTime" }] },
        },
        kernelRun,
      ],
    },
  ],
});
