import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.scrub;
const kernel = "packages/primitives/src/internal-scrub-decisions.ts";
const primitive = "packages/primitives/src/internal-scrub.ts";
const differential = "tests/formal-scrub-differential.test.ts";
const page = "packages/primitives/tests/internal-scrub.browser.test.ts";
const replay =
  "the scrub model takes, from each state it reaches, the steps and the callbacks that moveAfter and radialMoveAfter in packages/primitives/src/internal-scrub-decisions.ts give";
const pageReplay = (hook: string, pointer: string) =>
  `every step the scrub model takes for ${hook}, by ${pointer}, calls what the model says, in its order, and leaves waiting what it holds`;

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (hooks: readonly string[]) =>
  ({
    run: { tool: "vitest", files: [page], testNamePattern: "scrub model takes" },
    expect: {
      fail: hooks.flatMap((hook) =>
        ["mouse", "touch"].map((pointer) => ({ file: page, test: pageReplay(hook, pointer) })),
      ),
    },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "scrub model takes" },
  ],
  breaks: [
    {
      name: "a release drops the position that waits for its frame",
      why: "A quick press and release must still give the position before onScrubEnd runs.",
      edits: [
        {
          file: kernel,
          replace:
            "    return { scrub: { active: false, waiting: false, ending: true }, calls: waited };",
          with: "    return { scrub: { active: false, waiting: false, ending: true }, calls: [] };",
        },
      ],
      steps: [kernelRun, pageRun(["move"])],
    },
    {
      name: "a cancelled touch is not heard",
      why: "A drag that the browser cancels gets no touchend, so it would stay on for ever.",
      edits: [
        {
          file: primitive,
          replace: '          watchEvents(page, ["touchcancel"], () => take("cancel")),',
          with: '          watchEvents(page, ["touchcancel"], () => {}),',
        },
      ],
      steps: [pageRun(["move", "radialMove"])],
    },
    {
      name: "a frame outlives the owner that asked for it",
      why: "Once the owner is disposed nothing may be left waiting on the page.",
      edits: [
        {
          file: primitive,
          replace: "          view?.cancelAnimationFrame(state.frame);",
          with: "          view?.cancelAnimationFrame(0);",
        },
      ],
      steps: [pageRun(["move"])],
    },
    {
      name: "the model drops the position that waits at a release",
      why: "The model's rule that a release loses no position must fail when a release gives nothing.",
      edits: [
        {
          file: model,
          replace:
            '     ELSE Become(FALSE, FALSE, TRUE, IF waiting THEN <<"change">> ELSE <<>>)\n\ncancel ==',
          with: "     ELSE Become(FALSE, FALSE, TRUE, <<>>)\n\ncancel ==",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property aReleaseLosesNoPosition is violated" }],
          },
        },
      ],
    },
  ],
});
