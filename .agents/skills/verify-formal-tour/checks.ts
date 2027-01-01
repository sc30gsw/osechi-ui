import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/tour/Tour.tla.ts";
const kernel = "packages/core/src/tour-states.ts";
const page = "packages/core/tests/tour-model.browser.test.tsx";
const base = "packages/core/src/tour-base.ts";
const guided =
  "a guided tour takes every step of its model, its step held by tour, keepsActive false";
const beacons =
  "a beacon tour takes every step of its model, its step held by tour, keepsActive false";

const componentBreak = (
  name: string,
  why: string,
  replace: string,
  by: string,
  test: string = guided,
) => ({
  name,
  why,
  edits: [{ file: base, replace, with: by }],
  steps: [
    { run: { tool: "vitest" as const, files: [page] }, expect: { fail: [{ file: page, test }] } },
  ],
});

const ruleBreak =
  (file: string) => (name: string, why: string, replace: string, by: string, rule: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
    ],
  });
const kernelBreak = ruleBreak(kernel);
const modelBreak = ruleBreak(model);

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    kernelBreak(
      "a step past the last one opens",
      "A step that is not one of the steps shows nothing.",
      "index < count ?",
      "index <= count ?",
      "aShownStepIsOneOfTheSteps",
    ),
    kernelBreak(
      "a tour that is off shows its step",
      "Nothing shows while the tour is not active.",
      "active && index !== undefined",
      "index !== undefined",
      "nothingShowsWhileTheTourIsNotActive",
    ),
    kernelBreak(
      "Next ends the tour one step early",
      "Going on leads to the step after until the last one.",
      "step < count - 1",
      "step < count - 2",
      "goingOnLeadsToTheStepAfterOrEndsTheLastOne",
    ),
    kernelBreak(
      "Back goes on before the first step",
      "Going back stops at the first step.",
      "step > 0 ? step - 1 : step",
      "step - 1",
      "goingBackStopsAtTheFirstStep",
    ),
    kernelBreak(
      "the beacons stay beside an open step",
      "The beacons show until one is pressed.",
      'active && mode === "beacon" && beacon === undefined',
      'active && mode === "beacon"',
      "theBeaconsShowUntilOneIsPressed",
    ),
    componentBreak(
      "the tour asks for the step it is on",
      "onStepChange tells a change.",
      "if (next === askedStep.now()) return;",
      "",
      "a guided tour takes every step of its model, its step held by app, keepsActive false",
    ),
    componentBreak(
      "a tour that ends keeps its step",
      "A tour that holds its own step starts again at defaultStep.",
      "if (active || isControlled()",
      "if (!active || isControlled()",
    ),
    componentBreak(
      "a close tells onClose first",
      "onStepClose comes before onClose.",
      "callEach([() => report(undefined), () => props.onClose?.()]);",
      "callEach([() => props.onClose?.(), () => report(undefined)]);",
    ),
    componentBreak(
      "a tour that ends keeps its beacon pressed",
      "A close brings the beacons back.",
      "    setBeacon(undefined);\n",
      "",
      "a beacon tour takes every step of its model, its step held by tour, keepsActive true",
    ),
    componentBreak(
      "a pressed beacon does not move the step",
      "A beacon asks for its own step.",
      "      setBeacon(index);\n      ask(index);",
      "      setBeacon(index);",
      beacons,
    ),
    modelBreak(
      "the model tells a target that comes",
      "The model's rule on a target must fail when one that comes is told.",
      "      found = true;",
      '      found = true;\n      tell("found");',
      "aTargetThatComesOrLeavesTellsNothing",
    ),
    modelBreak(
      "the model keeps its step as the tour stops",
      "The model's rule on the start must fail when a stop leaves the step.",
      'if (holder === "tour") ask(0);',
      "",
      "aTourThatKeepsItsStepStartsAgainAtTheFirst",
    ),
    modelBreak(
      "the model reports a close twice",
      "The model's rule on a close must fail when a close is told again.",
      'if (reported !== "none") tell(`close${reported}`);',
      'if (reported !== "none") tell(`close${reported} close${reported}`);',
      "aStepReportedOpenIsReportedClosedOnce",
    ),
  ],
});
