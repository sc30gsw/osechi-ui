import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/validation-timing/ValidationTiming.tla.ts";
const kernel = "packages/form/src/internal-timing.ts";
const movesModel = "formal/validation-moves/ValidationMoves.tla.ts";
const lists = "packages/form/src/internal-lists.ts";
const waitsForAnotherRun = {
  run: { tool: "tlc", model },
  expect: {
    fail: [
      { file: model, saying: "Invariant theKernelWaitsExactlyForTheCurrentRuns is violated" },
    ],
  },
} as const;
const movesRun = (saying: string) =>
  ({
    run: { tool: "tlc", model: movesModel },
    expect: { fail: [{ file: movesModel, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "tlc", model: movesModel },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
  ],
  breaks: [
    {
      name: "a superseded form result is taken as current",
      why: "Only the newest form validation writes, so a settle whose ticket is not the current form ticket must leave the timing unchanged and report that it is not current.",
      edits: [
        {
          file: kernel,
          replace:
            "    return timing.form === ticket\n      ? { changes: { form: 0 }, current: true }\n      : { changes: {}, current: false };",
          with: "    return { changes: { form: 0 }, current: true };",
        },
      ],
      steps: [waitsForAnotherRun],
    },
    {
      name: "a reset leaves the current form ticket in place",
      why: "A reset supersedes every validation in flight, so the form ticket must return to 0.",
      edits: [
        {
          file: kernel,
          replace: "          form: 0,\n          fields: new Map(),\n",
          with: "          fields: new Map(),\n",
        },
      ],
      steps: [waitsForAnotherRun],
    },
    {
      name: "a list change leaves a validation in flight at its old path",
      why: "A validation in flight moves with its row, so its path in the timing must follow a list change.",
      edits: [
        {
          file: kernel,
          replace: "        return ticket === undefined ? [] : [[at, ticket]];",
          with: "        return ticket === undefined ? [] : [[path, ticket]];",
        },
      ],
      steps: [movesRun("aListChangeEndsOnlyTheRunOfARowThatLeft")],
    },
    {
      name: "a list change drops every debounce",
      why: "A debounce in flight moves with its row, so only the row that left may lose its own.",
      edits: [
        {
          file: kernel,
          replace: "    waiting: new Set(waitingPlaces.values()),",
          with: "    waiting: new Set(),",
        },
      ],
      steps: [movesRun("aListChangeDropsOnlyTheDebounceOfARowThatLeft")],
    },
    {
      name: "a form result erases the errors of a row inserted while it ran",
      why: "A form validation never judged a row inserted after it started, so its result must leave that row's errors.",
      edits: [
        {
          file: lists,
          replace: "  return Object.fromEntries([...kept, ...landed]);",
          with: "  return Object.fromEntries(landed);",
        },
      ],
      steps: [movesRun("aResultKeepsTheErrorsOfTheRowsItDidNotJudge")],
    },
    {
      name: "the moves model writes a result where its rows were read",
      why: "The model's rule that a result stands on every row it judged must fail when a result ignores the list changes since it started.",
      edits: [
        {
          file: movesModel,
          replace: "      spot === 0 ? [] : [[pathOf(at + 1), pathOf(spot)]],",
          with: "      spot === 0 ? [] : [[pathOf(at + 1), pathOf(at + 1)]],",
        },
      ],
      steps: [movesRun("aResultStandsOnEveryRowItJudged")],
    },
  ],
});
