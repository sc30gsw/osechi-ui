import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/hold-confirm/HoldConfirm.tla.ts";
const action = "packages/animated/src/internal-action-states.ts";
const presses = "packages/animated/src/internal-arm-states.ts";
const component = "packages/animated/src/HoldConfirm.tsx";
const armed = "packages/animated/src/internal-arm.ts";
const runner = "packages/animated/src/internal-action.ts";
const page = "packages/core/tests/hold-confirm-model.browser.test.tsx";
const onThePage =
  "a HoldConfirm takes every step of its model from every state: what it shows, whether it fills, whether it asks for a second press, and how often its action ran";

const pageBreak =
  (file: string) => (name: string, why: string, replace: string, by: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      {
        run: { tool: "vitest" as const, files: [page] },
        expect: { fail: [{ file: page, test: onThePage }] },
      },
    ],
  });
const componentBreak = pageBreak(component);
const runnerBreak = pageBreak(runner);
const armedBreak = pageBreak(armed);

const ruleBreak =
  (file: string) => (name: string, why: string, replace: string, by: string, rule: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
    ],
  });
const actionBreak = ruleBreak(action);
const pressBreak = ruleBreak(presses);

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    actionBreak(
      "a running action starts again",
      "A press while the action runs must not run it twice.",
      'status === "idle" || status === "failed"',
      'status !== "done"',
      "aPressCountsWhileTheButtonRestsOrHasFailed",
    ),
    actionBreak(
      "the promise of an earlier run ends the latest one",
      "A promise that settles late belongs to a run that no longer counts.",
      'event.run !== state.run || state.status !== "pending"',
      'state.status !== "pending"',
      "onlyTheLatestRunChangesTheStatus",
    ),
    actionBreak(
      "a dropped run still counts",
      "When the app takes the status, the promise of the run before must move nothing.",
      'return { run: state.run + 1, status: "idle" };',
      'return { run: state.run, status: "idle" };',
      "aRunThatIsDroppedCountsNoMore",
    ),
    pressBreak(
      "a double press confirms",
      "The second half of a double press is no second thought.",
      '!takesAPress || arm === "tooSoon"',
      "!takesAPress",
      "aDoublePressDoesNotStartTheWaitAgain",
    ),
    pressBreak(
      "one short press confirms",
      "A short press may be a slip, so it only asks for a second one.",
      'arm === "ready" ? "confirms" : "arms"',
      '"confirms"',
      "onlyAPressLongAfterAShortOneConfirms",
    ),
    componentBreak(
      "a hold confirms nothing",
      "A full hold runs the action.",
      "onHold: arm.confirm,",
      "onHold: () => undefined,",
    ),
    armedBreak(
      "a short press asks for no second one",
      "A person who cannot hold has to learn that a second press confirms.",
      'else if (press === "arms") arm(now);',
      "",
    ),
    runnerBreak(
      "a done button never rests",
      "A done button can be used again after resetAfter.",
      'take({ kind: "expire" })',
      "undefined",
    ),
    runnerBreak(
      "an app that takes the status leaves the run on",
      "While the app holds the status the button forgets the run it had.",
      'if (isHeld) take({ kind: "drop" });',
      "void isHeld;",
    ),
  ],
});
