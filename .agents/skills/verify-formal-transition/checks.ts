import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.transition;
const kernel = "packages/core/src/transition-states.ts";
const component = "packages/core/src/transition.tsx";
const differential = "tests/formal-transition-differential.test.ts";
const page = "packages/core/tests/transition-model.browser.test.tsx";
const replay =
  "the transition model takes, from each state it reaches, the steps that the kernel in packages/core/src/transition-states.ts gives for a toggle, the end of a delay, an update, a frame and the end of the duration";
const pageReplay =
  "a Transition takes every step of its model from every state: the child and its styles, the one wait, and the handlers it calls, and one that leaves the page there waits for nothing and calls nothing";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", page] },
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
    {
      name: "the model runs a transition on a flip back",
      why: "The model's rule that a flip back to what shows runs nothing must fail when one runs.",
      edits: [
        {
          file: model,
          replace:
            '  /\\ stage\' = IF phase = Settled(~mounted) THEN "rest"\n              ELSE IF delayed',
          with: "  /\\ stage' = IF delayed",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property aFlipBackToWhatShowsRunsNothing is violated",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model's waits never end",
      why: "The model's rule that a Transition left shown enters must fail when nothing is owed the end of a wait.",
      edits: [
        {
          file: model,
          replace: "Spec == Init /\\ [][Next]_vars /\\ WF_vars(Advance)",
          with: "Spec == Init /\\ [][Next]_vars",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Temporal property aTransitionLeftShownEnters was violated",
              },
            ],
          },
        },
      ],
    },
  ],
});
