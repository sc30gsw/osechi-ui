import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.validationTiming;
const kernel = "packages/form/src/internal-timing.ts";
const differential = "tests/formal-differential.test.ts";
const movesModel = formalModels.validationMoves;
const lists = "packages/form/src/internal-lists.ts";
const movesDifferential = "tests/formal-moves-differential.test.ts";
const movesReplay =
  "the validation moves model takes, from each state it reaches, the steps that the kernels in packages/form/src/internal-timing.ts and internal-lists.ts give for a start, a settle, a wait, a fire and each list change";
const replay =
  "the validation timing model takes, from each state it reaches, the steps that the kernel in packages/form/src/internal-timing.ts gives for a start, a settle, a wait, a fire, a reset, a submit and a settled submit";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "tlc", model: movesModel },
    { tool: "vitest", files: [differential, movesDifferential, "tests/formal-kernels.test.ts"] },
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
    {
      name: "a list change leaves what is in flight at its old path",
      why: "A validation and a debounce in flight move with their rows, so their paths in the timing must follow a list change.",
      edits: [
        {
          file: kernel,
          replace: "      return { timing: moved(timing, event.follow), current: true };",
          with: "      return { timing, current: true };",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [movesDifferential] },
          expect: { fail: [{ file: movesDifferential, test: movesReplay }] },
        },
      ],
    },
    {
      name: "a form result erases the errors of a row inserted while it ran",
      why: "A form validation never judged a row inserted after it started, so its result must leave that row's errors.",
      edits: [
        {
          file: lists,
          replace: "  return { ...unjudged, ...followedKeys(judged, follow) };",
          with: "  return followedKeys(judged, follow);",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [movesDifferential] },
          expect: { fail: [{ file: movesDifferential, test: movesReplay }] },
        },
      ],
    },
    {
      name: "the moves model writes a result where its rows were read",
      why: "The model's rule that every error stands on the row it judged must fail when a result ignores the list changes since it started.",
      edits: [
        {
          file: movesModel,
          replace: "      judged == {<<run.spots[k], run.judged[k]>> : k \\in kept}",
          with: "      judged == {<<k, run.judged[k]>> : k \\in kept}",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: movesModel },
          expect: { fail: [{ file: movesModel, saying: "everyErrorStandsOnTheRowItJudged" }] },
        },
      ],
    },
  ],
});
