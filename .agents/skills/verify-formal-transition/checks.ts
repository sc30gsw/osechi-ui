import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/transition/Transition.tla.ts";
const kernel = "packages/core/src/transition-states.ts";
const component = "packages/core/src/transition.tsx";
const page = "packages/core/tests/transition-model.browser.test.tsx";
const pageReplay =
  "a Transition takes every step of its model from every state: the child and its styles, the one wait, and the handlers it calls, and one that leaves the page there waits for nothing and calls nothing";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts", page] },
  ],
  breaks: [
    {
      name: "a flip back runs a transition",
      why: "A mounted that flips back before the child moved leaves the child as it was and calls no handler.",
      edits: [
        {
          file: kernel,
          replace: '  if (phase === settledPhase(mounted)) return { phase, stage: "rest" };\n',
          with: "",
        },
      ],
      steps: [modelRun("aFlipBackToWhatShowsRunsNothing")],
    },
    {
      name: "a side that takes no time calls only its end",
      why: "A side whose duration is 0 calls both of its handlers.",
      edits: [
        {
          file: kernel,
          replace: "calls: [starts, ends] };",
          with: "calls: [ends] };",
        },
      ],
      steps: [modelRun("aChangeAtOnceTellsItsStartAndItsEndOnce")],
    },
    {
      name: "the Transition leaves its frame waiting",
      why: "A Transition cancels its wait on the next change of mounted and when it leaves the page.",
      edits: [{ file: component, replace: "        cancelAnimationFrame(frame);\n", with: "" }],
      steps: [
        {
          run: { tool: "vitest", files: [page] },
          expect: { fail: [{ file: page, test: pageReplay }] },
        },
      ],
    },
  ],
});
