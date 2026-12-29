import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/scrub/Scrub.tla.ts";
const kernel = "packages/primitives/src/internal-scrub-decisions.ts";
const primitive = "packages/primitives/src/internal-scrub.ts";
const page = "packages/primitives/tests/internal-scrub.browser.test.ts";
const pageReplay = (hook: string, pointer: string) =>
  `every step the scrub model takes for ${hook}, by ${pointer}, calls what the model says, in its order, and leaves waiting what it holds`;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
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
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
            '    release: { scrub: "ending", calls: ["change"] },',
          with: '    release: { scrub: "ending", calls: [] },',
        },
      ],
      steps: [modelRun("aReleaseLosesNoPosition")],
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
          replace: "        (id) => view?.cancelAnimationFrame(id),",
          with: "        () => view?.cancelAnimationFrame(0),",
        },
      ],
      steps: [pageRun(["move"])],
    },
    {
      name: "a released drag never ends",
      why: "The rule that every released drag ends must fail when nothing is owed the settle.",
      edits: [{ file: model, replace: "/** @fair */\nexport const settle", with: "export const settle" }],
      steps: [modelRun("aReleasedDragEnds")],
    },
  ],
});
