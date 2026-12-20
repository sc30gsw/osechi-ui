import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.validationTiming;
const kernel = "packages/form/src/internal-timing.ts";
const differential = "tests/formal-differential.test.ts";
const replay =
  "the validation timing model takes, from each state it reaches, the steps that the kernel in packages/form/src/internal-timing.ts gives for a start, a settle, a wait, a fire, a reset, a submit and a settled submit";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "a superseded form result is taken as current",
      why: "Only the newest form validation writes, so a settle whose ticket is not the current form ticket must leave the timing unchanged and report that it is not current.",
      edits: [
        {
          file: kernel,
          replace:
            "    return timing.form === ticket\n      ? { timing: timingWith(timing, { form: 0 }), current: true }\n      : { timing, current: false };",
          with: "    return { timing: timingWith(timing, { form: 0 }), current: true };",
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
      name: "the model lets a superseded result write its errors",
      why: "The model's rule that a stale result never writes must fail when a settle writes whatever the ticket.",
      edits: [
        {
          file: model,
          replace: "  /\\ shown' = IF IsCurrent(t) THEN [shown EXCEPT ![run.scope] = t] ELSE shown",
          with: "  /\\ shown' = [shown EXCEPT ![run.scope] = t]",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "aStaleResultNeverWrites" }] },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "a reset leaves the current form ticket in place",
      why: "A reset supersedes every validation in flight, so the form ticket must return to 0.",
      edits: [
        {
          file: kernel,
          replace:
            "        timing: timingWith(timing, { form: 0, fields: new Map(), waiting: new Set() }),",
          with: "        timing: timingWith(timing, { fields: new Map(), waiting: new Set() }),",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
  ],
});
